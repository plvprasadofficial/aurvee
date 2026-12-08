package main

import (
	"bufio"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID                       int64          `json:"id"`
	Name                     string         `json:"name"`
	Email                    string         `json:"email"`
	Role                     string         `json:"role"`
	Profile                  map[string]any `json:"profile"`
	Categories               []string       `json:"categories"`
	Location                 string         `json:"location"`
	Image                    string         `json:"image"`
	Gallery                  []string       `json:"gallery"`
	ManagerPermissions       []string       `json:"managerPermissions"`
	MustChangePassword       bool           `json:"mustChangePassword"`
	Active                   bool           `json:"active"`
	NotificationSent         bool           `json:"notificationSent,omitempty"`
	EmailNotificationSent    bool           `json:"emailNotificationSent,omitempty"`
	WhatsAppNotificationSent bool           `json:"whatsappNotificationSent,omitempty"`
}
type ContactRequest struct {
	ID        int64  `json:"id"`
	Type      string `json:"type"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	WhatsApp  string `json:"whatsapp"`
	Talent    string `json:"talent"`
	Message   string `json:"message"`
	Status    string `json:"status"`
	CreatedAt string `json:"createdAt"`
}
type Claims struct {
	UserID             int64  `json:"uid"`
	Role               string `json:"role"`
	MustChangePassword bool   `json:"mustChangePassword"`
	Expires            int64  `json:"exp"`
}
type contextKey string

const claimsKey contextKey = "claims"

var db *sql.DB
var jwtSecret []byte
var uploadDir string
var registrationPhotoDir string

func main() {
	loadDotEnv(".env")
	dsn := os.Getenv("MYSQL_DSN")
	if dsn == "" {
		log.Fatal("MYSQL_DSN is required")
	}
	if len(os.Getenv("JWT_SECRET")) < 32 {
		log.Fatal("JWT_SECRET must contain at least 32 characters")
	}
	jwtSecret = []byte(os.Getenv("JWT_SECRET"))
	uploadDir = env("UPLOAD_DIR", "./uploads")
	registrationPhotoDir = env("REGISTRATION_PHOTO_DIR", defaultRegistrationPhotoDir(uploadDir))
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		log.Fatal(err)
	}
	if err := os.MkdirAll(registrationPhotoDir, 0755); err != nil {
		log.Fatal(err)
	}
	var err error
	db, err = sql.Open("mysql", dsn)
	if err != nil {
		log.Fatal(err)
	}
	db.SetMaxOpenConns(20)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(5 * time.Minute)
	ctx, cancel := timeLimit(10 * time.Second)
	defer cancel()
	if err = db.PingContext(ctx); err != nil {
		log.Fatal("MySQL connection failed: ", err)
	}
	if err = migrate(ctx); err != nil {
		log.Fatal("database migration failed: ", err)
	}
	if err = bootstrapAdmin(ctx); err != nil {
		log.Fatal("initial admin setup failed: ", err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, _ *http.Request) { writeJSON(w, 200, map[string]string{"status": "ok"}) })
	mux.HandleFunc("POST /api/auth/login", loginHandler)
	mux.Handle("GET /api/auth/me", requireAuth(http.HandlerFunc(meHandler)))
	mux.Handle("PATCH /api/auth/me", requireAuth(http.HandlerFunc(updateMeHandler)))
	mux.Handle("POST /api/auth/password", requireAuth(http.HandlerFunc(changePasswordHandler)))
	mux.HandleFunc("GET /api/public/content/{key}", publicContentHandler)
	mux.HandleFunc("GET /api/public/talent", publicTalentHandler)
	mux.Handle("POST /api/public/talent-registration/photo", http.HandlerFunc(registrationPhotoUploadHandler))
	mux.HandleFunc("POST /api/public/requests", publicRequestHandler)
	mux.HandleFunc("POST /api/public/talent-registration", talentRegistrationHandler)
	mux.Handle("GET /api/admin/requests", requireTabs("requests")(http.HandlerFunc(requestsHandler)))
	mux.Handle("PATCH /api/admin/requests/{id}", requireTabs("requests")(http.HandlerFunc(updateRequestHandler)))
	mux.Handle("POST /api/uploads", requireRoles("admin", "manager", "talent")(requireManagerUploadPermission(http.HandlerFunc(uploadHandler))))
	mux.Handle("GET /api/admin/users", requireTabs("talent", "applications")(http.HandlerFunc(usersHandler)))
	mux.Handle("POST /api/admin/users", requireTabs("talent")(http.HandlerFunc(createUserHandler)))
	mux.Handle("PATCH /api/admin/users/{id}", requireRoles("admin", "manager")(http.HandlerFunc(updateUserHandler)))
	mux.Handle("DELETE /api/admin/users/{id}", requireRoles("admin", "manager")(http.HandlerFunc(deleteUserHandler)))
	mux.Handle("PUT /api/admin/content/{key}", requireContentTab(http.HandlerFunc(saveContentHandler)))
	mux.Handle("GET /uploads/", http.StripPrefix("/uploads/", http.FileServer(http.Dir(uploadDir))))
	mux.Handle("GET /assets/talent-registrations/", http.StripPrefix("/assets/talent-registrations/", http.FileServer(http.Dir(registrationPhotoDir))))

	addr := env("API_ADDR", ":8080")
	log.Printf("Aurvee API listening on %s", addr)
	log.Fatal(http.ListenAndServe(addr, cors(mux)))
}

func timeLimit(d time.Duration) (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.Background(), d)
}

func migrate(ctx context.Context) error {
	statements := []string{
		`CREATE TABLE IF NOT EXISTS users (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, name VARCHAR(160) NOT NULL, email VARCHAR(254) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL, role ENUM('admin','manager','talent') NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, must_change_password BOOLEAN NOT NULL DEFAULT FALSE, public_profile JSON NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
		`CREATE TABLE IF NOT EXISTS site_content (content_key VARCHAR(80) NOT NULL PRIMARY KEY, payload JSON NOT NULL, updated_by BIGINT UNSIGNED NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, CONSTRAINT fk_content_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL)`,
		`CREATE TABLE IF NOT EXISTS contact_requests (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, request_type ENUM('inquiry','booking','project') NOT NULL, name VARCHAR(160) NOT NULL, email VARCHAR(254) NOT NULL, whatsapp VARCHAR(40) NOT NULL, talent VARCHAR(160) NOT NULL DEFAULT '', message TEXT NOT NULL, status ENUM('new','contacted','closed') NOT NULL DEFAULT 'new', created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_request_status_created (status, created_at))`,
	}
	for _, statement := range statements {
		if _, err := db.ExecContext(ctx, statement); err != nil {
			return err
		}
	}
	var permissionColumnCount int
	if err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='manager_permissions'`).Scan(&permissionColumnCount); err != nil {
		return err
	}
	if permissionColumnCount == 0 {
		if _, err := db.ExecContext(ctx, `ALTER TABLE users ADD COLUMN manager_permissions JSON NULL`); err != nil {
			return err
		}
	}
	var columnCount int
	if err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='must_change_password'`).Scan(&columnCount); err != nil {
		return err
	}
	if columnCount == 0 {
		if _, err := db.ExecContext(ctx, `ALTER TABLE users ADD COLUMN must_change_password BOOLEAN NOT NULL DEFAULT FALSE`); err != nil {
			return err
		}
	}
	return nil
}

func bootstrapAdmin(ctx context.Context) error {
	email, password := strings.TrimSpace(os.Getenv("ADMIN_EMAIL")), os.Getenv("ADMIN_PASSWORD")
	if email == "" && password == "" {
		return nil
	}
	if email == "" || len(password) < 12 {
		return errors.New("set both ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters)")
	}
	var exists int
	err := db.QueryRowContext(ctx, `SELECT id FROM users WHERE email=?`, email).Scan(&exists)
	if err == nil {
		return nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return err
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	_, err = db.ExecContext(ctx, `INSERT INTO users(name,email,password_hash,role,public_profile) VALUES(?,?,?,'admin',JSON_OBJECT())`, "Administrator", email, string(hash))
	return err
}

func loginHandler(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if decodeJSON(w, r, &input) != nil {
		return
	}
	var u User
	var hash string
	err := db.QueryRowContext(r.Context(), `SELECT id,name,email,role,password_hash,must_change_password,active FROM users WHERE email=?`, strings.TrimSpace(input.Email)).Scan(&u.ID, &u.Name, &u.Email, &u.Role, &hash, &u.MustChangePassword, &u.Active)
	if err != nil || bcrypt.CompareHashAndPassword([]byte(hash), []byte(input.Password)) != nil {
		writeError(w, http.StatusUnauthorized, "Invalid email or password")
		return
	}
	if !u.Active {
		writeError(w, http.StatusForbidden, "Your talent application is still under review")
		return
	}
	token, err := signToken(Claims{UserID: u.ID, Role: u.Role, MustChangePassword: u.MustChangePassword, Expires: time.Now().Add(12 * time.Hour).Unix()})
	if err != nil {
		writeError(w, 500, "Could not create session")
		return
	}
	u, err = getUser(r.Context(), u.ID)
	if err != nil {
		writeError(w, 500, "Could not load account")
		return
	}
	writeJSON(w, 200, map[string]any{"token": token, "user": u})
}

func signToken(c Claims) (string, error) {
	data, err := json.Marshal(c)
	if err != nil {
		return "", err
	}
	body := base64.RawURLEncoding.EncodeToString(data)
	mac := hmac.New(sha256.New, jwtSecret)
	_, _ = mac.Write([]byte(body))
	return body + "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil)), nil
}
func parseToken(token string) (*Claims, error) {
	parts := strings.Split(token, ".")
	if len(parts) != 2 {
		return nil, errors.New("invalid token")
	}
	mac := hmac.New(sha256.New, jwtSecret)
	_, _ = mac.Write([]byte(parts[0]))
	sig, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil || !hmac.Equal(sig, mac.Sum(nil)) {
		return nil, errors.New("invalid signature")
	}
	body, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return nil, err
	}
	var c Claims
	if err = json.Unmarshal(body, &c); err != nil || c.Expires < time.Now().Unix() {
		return nil, errors.New("expired token")
	}
	return &c, nil
}
func requireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		c, err := parseToken(raw)
		if err != nil {
			writeError(w, 401, "Sign in required")
			return
		}
		var active bool
		var role string
		var mustChange bool
		if err = db.QueryRowContext(r.Context(), `SELECT active,role,must_change_password FROM users WHERE id=?`, c.UserID).Scan(&active, &role, &mustChange); err != nil || !active {
			writeError(w, 401, "Account is unavailable")
			return
		}
		c.Role, c.MustChangePassword = role, mustChange
		if mustChange && !(r.URL.Path == "/api/auth/me" && r.Method == http.MethodGet) && !(r.URL.Path == "/api/auth/password" && r.Method == http.MethodPost) {
			writeError(w, 403, "Change your temporary password before continuing")
			return
		}
		ctx := context.WithValue(r.Context(), claimsKey, c)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}
func requireRoles(roles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return requireAuth(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			c := r.Context().Value(claimsKey).(*Claims)
			allowed := false
			for _, role := range roles {
				if c.Role == role {
					allowed = true
				}
			}
			if !allowed {
				writeError(w, 403, "Insufficient permissions")
				return
			}
			next.ServeHTTP(w, r)
		}))
	}
}

var managerPermissionIDs = []string{"talent", "applications", "site", "services", "portfolio", "divisions", "blog", "requests"}
var validManagerPermission = func() map[string]bool {
	result := map[string]bool{}
	for _, permission := range managerPermissionIDs {
		result[permission] = true
	}
	return result
}()

func validateManagerPermissions(permissions []string) bool {
	seen := map[string]bool{}
	for _, permission := range permissions {
		if !validManagerPermission[permission] || seen[permission] {
			return false
		}
		seen[permission] = true
	}
	return true
}

func managerHasAnyTab(ctx context.Context, userID int64, required ...string) (bool, error) {
	var raw []byte
	if err := db.QueryRowContext(ctx, `SELECT manager_permissions FROM users WHERE id=? AND role='manager'`, userID).Scan(&raw); err != nil {
		return false, err
	}
	// NULL means this manager predates tab permissions; preserve their former access.
	if raw == nil {
		return true, nil
	}
	var permissions []string
	if err := json.Unmarshal(raw, &permissions); err != nil {
		return false, err
	}
	granted := map[string]bool{}
	for _, permission := range permissions {
		granted[permission] = true
	}
	for _, permission := range required {
		if granted[permission] {
			return true, nil
		}
	}
	return false, nil
}

func requireTabs(tabs ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return requireRoles("admin", "manager")(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			claims := r.Context().Value(claimsKey).(*Claims)
			if claims.Role == "admin" {
				next.ServeHTTP(w, r)
				return
			}
			allowed, err := managerHasAnyTab(r.Context(), claims.UserID, tabs...)
			if err != nil {
				writeError(w, 500, "Could not check manager permissions")
				return
			}
			if !allowed {
				writeError(w, 403, "This manager account does not have access to that section")
				return
			}
			next.ServeHTTP(w, r)
		}))
	}
}

func requireManagerUploadPermission(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		claims := r.Context().Value(claimsKey).(*Claims)
		if claims.Role == "manager" {
			allowed, err := managerHasAnyTab(r.Context(), claims.UserID, "talent", "site", "services", "portfolio", "divisions", "blog")
			if err != nil {
				writeError(w, 500, "Could not check manager permissions")
				return
			}
			if !allowed {
				writeError(w, 403, "This manager account does not have access to uploads")
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func requireContentTab(next http.Handler) http.Handler {
	return requireRoles("admin", "manager")(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		claims := r.Context().Value(claimsKey).(*Claims)
		if claims.Role == "admin" {
			next.ServeHTTP(w, r)
			return
		}
		permission := map[string]string{"site": "site", "manifesto": "site", "services": "services", "portfolio": "portfolio", "divisions": "divisions", "talent-categories": "talent", "blog": "blog"}[r.PathValue("key")]
		allowed, err := managerHasAnyTab(r.Context(), claims.UserID, permission)
		if err != nil {
			writeError(w, 500, "Could not check manager permissions")
			return
		}
		if permission == "" || !allowed {
			writeError(w, 403, "This manager account does not have access to that section")
			return
		}
		next.ServeHTTP(w, r)
	}))
}

func meHandler(w http.ResponseWriter, r *http.Request) {
	c := r.Context().Value(claimsKey).(*Claims)
	u, err := getUser(r.Context(), c.UserID)
	if err != nil {
		writeError(w, 401, "User is unavailable")
		return
	}
	writeJSON(w, 200, u)
}
func updateMeHandler(w http.ResponseWriter, r *http.Request) {
	c := r.Context().Value(claimsKey).(*Claims)
	var in map[string]any
	if decodeJSON(w, r, &in) != nil {
		return
	}
	u, err := getUser(r.Context(), c.UserID)
	if err != nil {
		writeError(w, 404, "User not found")
		return
	}
	if name, ok := in["name"].(string); ok {
		u.Name = strings.TrimSpace(name)
	}
	if profile, ok := in["profile"].(map[string]any); ok {
		u.Profile = profile
	}
	if location, ok := in["location"].(string); ok {
		u.Location = location
	}
	if image, ok := in["image"].(string); ok {
		u.Image = image
	}
	if gallery, ok := in["gallery"].([]any); ok {
		u.Gallery = toStrings(gallery)
	}
	if hasFourPhotoSet(u.Categories) && len(u.Gallery) > 3 {
		writeError(w, 400, "Model, actor, and creator profiles can have no more than four photos including the headshot")
		return
	}
	raw, _ := json.Marshal(map[string]any{"profile": u.Profile, "categories": u.Categories, "location": u.Location, "image": u.Image, "gallery": u.Gallery})
	_, err = db.ExecContext(r.Context(), `UPDATE users SET name=?,public_profile=? WHERE id=?`, u.Name, raw, c.UserID)
	if err != nil {
		writeError(w, 400, "Could not update profile")
		return
	}
	writeJSON(w, 200, u)
}

func changePasswordHandler(w http.ResponseWriter, r *http.Request) {
	c := r.Context().Value(claimsKey).(*Claims)
	if !c.MustChangePassword {
		writeError(w, 409, "A password change is not pending")
		return
	}
	var in struct {
		Password string `json:"password"`
	}
	if decodeJSON(w, r, &in) != nil {
		return
	}
	if len(in.Password) < 12 {
		writeError(w, 400, "Choose a password with at least 12 characters")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		writeError(w, 500, "Could not secure password")
		return
	}
	if _, err = db.ExecContext(r.Context(), `UPDATE users SET password_hash=?,must_change_password=FALSE WHERE id=? AND active=TRUE`, string(hash), c.UserID); err != nil {
		writeError(w, 500, "Could not save your password")
		return
	}
	token, err := signToken(Claims{UserID: c.UserID, Role: c.Role, Expires: time.Now().Add(12 * time.Hour).Unix()})
	if err != nil {
		writeError(w, 500, "Could not refresh your session")
		return
	}
	u, err := getUser(r.Context(), c.UserID)
	if err != nil {
		writeError(w, 500, "Could not load your account")
		return
	}
	writeJSON(w, 200, map[string]any{"token": token, "user": u})
}

func usersHandler(w http.ResponseWriter, r *http.Request) {
	claims := r.Context().Value(claimsKey).(*Claims)
	query := `SELECT id,name,email,role,public_profile,manager_permissions,must_change_password,active FROM users ORDER BY created_at DESC`
	if claims.Role == "manager" {
		canViewTalent, err := managerHasAnyTab(r.Context(), claims.UserID, "talent")
		if err != nil {
			writeError(w, 500, "Could not check manager permissions")
			return
		}
		canViewApplications, err := managerHasAnyTab(r.Context(), claims.UserID, "applications")
		if err != nil {
			writeError(w, 500, "Could not check manager permissions")
			return
		}
		query = `SELECT id,name,email,role,public_profile,manager_permissions,must_change_password,active FROM users WHERE role='talent'`
		if canViewTalent && !canViewApplications {
			query += ` AND active=TRUE`
		} else if canViewApplications && !canViewTalent {
			query += ` AND active=FALSE`
		}
		query += ` ORDER BY created_at DESC`
	}
	rows, err := db.QueryContext(r.Context(), query)
	if err != nil {
		writeError(w, 500, "Could not load users")
		return
	}
	defer rows.Close()
	out := []User{}
	for rows.Next() {
		var u User
		var raw, permissions []byte
		if err = rows.Scan(&u.ID, &u.Name, &u.Email, &u.Role, &raw, &permissions, &u.MustChangePassword, &u.Active); err != nil {
			writeError(w, 500, "Could not read users")
			return
		}
		decodeProfile(&u, raw)
		decodeManagerPermissions(&u, permissions)
		out = append(out, u)
	}
	writeJSON(w, 200, out)
}
func createUserHandler(w http.ResponseWriter, r *http.Request) {
	c := r.Context().Value(claimsKey).(*Claims)
	var in struct {
		Name               string         `json:"name"`
		Email              string         `json:"email"`
		Password           string         `json:"password"`
		Role               string         `json:"role"`
		Profile            map[string]any `json:"profile"`
		Categories         []string       `json:"categories"`
		Location           string         `json:"location"`
		Image              string         `json:"image"`
		Gallery            []string       `json:"gallery"`
		ManagerPermissions []string       `json:"managerPermissions"`
	}
	if decodeJSON(w, r, &in) != nil {
		return
	}
	if in.Role != "talent" && !(c.Role == "admin" && in.Role == "manager") {
		writeError(w, 403, "Managers may create talent accounts only")
		return
	}
	if in.Role == "manager" && (len(in.ManagerPermissions) == 0 || !validateManagerPermissions(in.ManagerPermissions)) {
		writeError(w, 400, "Select valid dashboard sections for this manager")
		return
	}
	if strings.TrimSpace(in.Name) == "" || !strings.Contains(in.Email, "@") || len(in.Password) < 8 {
		writeError(w, 400, "Provide a name, valid email, and password of at least 8 characters")
		return
	}
	if in.Profile == nil {
		in.Profile = map[string]any{}
	}
	if hasFourPhotoSet(in.Categories) && len(in.Gallery) > 3 {
		writeError(w, 400, "Model, actor, and creator profiles can have no more than four photos including the headshot")
		return
	}
	payload := map[string]any{"profile": in.Profile, "categories": in.Categories, "location": in.Location, "image": in.Image, "gallery": in.Gallery}
	raw, _ := json.Marshal(payload)
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		writeError(w, 500, "Could not secure password")
		return
	}
	var permissionPayload any
	if in.Role == "manager" {
		permissionJSON, _ := json.Marshal(in.ManagerPermissions)
		permissionPayload = permissionJSON
	}
	res, err := db.ExecContext(r.Context(), `INSERT INTO users(name,email,password_hash,role,must_change_password,public_profile,manager_permissions) VALUES(?,?,?,?,TRUE,?,?)`, in.Name, strings.ToLower(in.Email), string(hash), in.Role, raw, permissionPayload)
	if err != nil {
		writeError(w, 409, "Email is already in use")
		return
	}
	id, _ := res.LastInsertId()
	u, _ := getUser(r.Context(), id)
	writeJSON(w, 201, u)
}
func updateUserHandler(w http.ResponseWriter, r *http.Request) {
	c := r.Context().Value(claimsKey).(*Claims)
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, 400, "Invalid user id")
		return
	}
	var in map[string]any
	if decodeJSON(w, r, &in) != nil {
		return
	}
	target, err := getUser(r.Context(), id)
	if err != nil {
		writeError(w, 404, "User not found")
		return
	}
	if c.Role == "manager" && target.Role != "talent" {
		writeError(w, 403, "Managers can edit talent accounts only")
		return
	}
	if c.Role == "manager" {
		requiredTab := "talent"
		if !target.Active {
			requiredTab = "applications"
		}
		if _, changingActive := in["active"]; changingActive {
			requiredTab = "applications"
		}
		allowed, permissionErr := managerHasAnyTab(r.Context(), c.UserID, requiredTab)
		if permissionErr != nil || !allowed {
			writeError(w, 403, "This manager account does not have access to that talent operation")
			return
		}
	}
	if _, includesPermissions := in["managerPermissions"]; includesPermissions {
		if c.Role != "admin" || target.Role != "manager" {
			writeError(w, 403, "Only administrators can set manager dashboard permissions")
			return
		}
		values, ok := in["managerPermissions"].([]any)
		if !ok {
			writeError(w, 400, "Manager permissions must be a list of dashboard sections")
			return
		}
		permissions := toStrings(values)
		if len(permissions) != len(values) || !validateManagerPermissions(permissions) {
			writeError(w, 400, "Manager permissions contain an invalid dashboard section")
			return
		}
		target.ManagerPermissions = permissions
	}
	if _, ok := in["password"].(string); ok && c.Role == "admin" && target.Role != "manager" && target.Role != "talent" {
		writeError(w, 403, "Admins can reset manager and talent passwords only")
		return
	} else if ok && c.Role == "manager" && target.Role != "talent" {
		writeError(w, 403, "Managers can reset talent passwords only")
		return
	}
	if name, ok := in["name"].(string); ok {
		target.Name = name
	}
	if email, ok := in["email"].(string); ok {
		target.Email = email
	}
	if role, ok := in["role"].(string); ok && c.Role == "admin" && (role == "manager" || role == "talent") {
		target.Role = role
	}
	wasActive := target.Active
	if active, ok := in["active"].(bool); ok {
		if target.Role != "talent" {
			writeError(w, 403, "Only talent applications can be approved here")
			return
		}
		target.Active = active
	}
	if p, ok := in["profile"].(map[string]any); ok {
		target.Profile = p
	}
	if a, ok := in["categories"].([]any); ok {
		target.Categories = toStrings(a)
	}
	if x, ok := in["location"].(string); ok {
		target.Location = x
	}
	if x, ok := in["image"].(string); ok {
		target.Image = x
	}
	if a, ok := in["gallery"].([]any); ok {
		target.Gallery = toStrings(a)
	}
	if hasFourPhotoSet(target.Categories) && len(target.Gallery) > 3 {
		writeError(w, 400, "Model, actor, and creator profiles can have no more than four photos including the headshot")
		return
	}
	password, hasPassword := in["password"].(string)
	var passwordHash string
	if hasPassword {
		if len(password) < 8 {
			writeError(w, 400, "Temporary password must contain at least 8 characters")
			return
		}
		hash, hashErr := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
		if hashErr != nil {
			writeError(w, 500, "Could not secure temporary password")
			return
		}
		passwordHash = string(hash)
		target.MustChangePassword = true
	}
	raw, _ := json.Marshal(map[string]any{"profile": target.Profile, "categories": target.Categories, "location": target.Location, "image": target.Image, "gallery": target.Gallery})
	var permissionPayload any
	if target.Role == "manager" {
		permissionJSON, _ := json.Marshal(target.ManagerPermissions)
		permissionPayload = permissionJSON
	}
	if hasPassword {
		_, err = db.ExecContext(r.Context(), `UPDATE users SET name=?,email=?,role=?,public_profile=?,manager_permissions=?,password_hash=?,must_change_password=TRUE,active=? WHERE id=?`, target.Name, target.Email, target.Role, raw, permissionPayload, passwordHash, target.Active, id)
	} else {
		_, err = db.ExecContext(r.Context(), `UPDATE users SET name=?,email=?,role=?,public_profile=?,manager_permissions=?,active=? WHERE id=?`, target.Name, target.Email, target.Role, raw, permissionPayload, target.Active, id)
	}
	if err != nil {
		if hasPassword {
			writeError(w, 400, "Could not reset password")
		} else {
			writeError(w, 400, "Could not update user")
		}
		return
	}
	if !wasActive && target.Active {
		if mailErr := sendEmail(target.Email, "Your Aurvee talent account is approved", fmt.Sprintf("Hello %s,\n\nYour Aurvee talent account has been approved and is ready to use. You can now sign in with this email address and the password you created.\n\nWelcome,\nAurvee Group", target.Name)); mailErr != nil {
			log.Printf("could not send approval email to %s: %v", target.Email, mailErr)
		} else {
			target.EmailNotificationSent = true
		}
		wantsWhatsApp, _ := target.Profile["whatsappNotifications"].(bool)
		if wantsWhatsApp {
			target.WhatsAppNotificationSent = sendWhatsAppTemplate(fmt.Sprint(target.Profile["phone"]), env("WHATSAPP_APPROVAL_TEMPLATE", "talent_account_approved"), target.Name)
		}
		target.NotificationSent = target.EmailNotificationSent || target.WhatsAppNotificationSent
	}
	writeJSON(w, 200, target)
}
func deleteUserHandler(w http.ResponseWriter, r *http.Request) {
	c := r.Context().Value(claimsKey).(*Claims)
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, 400, "Invalid user id")
		return
	}
	if id == c.UserID {
		writeError(w, 400, "You cannot remove your own account")
		return
	}
	target, err := getUser(r.Context(), id)
	if err != nil {
		writeError(w, 404, "User not found")
		return
	}
	if c.Role == "manager" && target.Role != "talent" {
		writeError(w, 403, "Managers can remove talent accounts only")
		return
	}
	if c.Role == "manager" {
		requiredTab := "talent"
		if !target.Active {
			requiredTab = "applications"
		}
		allowed, permissionErr := managerHasAnyTab(r.Context(), c.UserID, requiredTab)
		if permissionErr != nil || !allowed {
			writeError(w, 403, "This manager account does not have access to that talent operation")
			return
		}
	}
	_, err = db.ExecContext(r.Context(), `DELETE FROM users WHERE id=?`, id)
	if err != nil {
		writeError(w, 500, "Could not remove user")
		return
	}
	w.WriteHeader(204)
}
func getUser(ctx context.Context, id int64) (User, error) {
	var u User
	var raw, permissions []byte
	err := db.QueryRowContext(ctx, `SELECT id,name,email,role,public_profile,manager_permissions,must_change_password,active FROM users WHERE id=?`, id).Scan(&u.ID, &u.Name, &u.Email, &u.Role, &raw, &permissions, &u.MustChangePassword, &u.Active)
	decodeProfile(&u, raw)
	decodeManagerPermissions(&u, permissions)
	return u, err
}

func decodeManagerPermissions(u *User, raw []byte) {
	if len(raw) == 0 {
		return
	}
	_ = json.Unmarshal(raw, &u.ManagerPermissions)
}
func decodeProfile(u *User, raw []byte) {
	var payload map[string]any
	if len(raw) > 0 && json.Unmarshal(raw, &payload) == nil {
		u.Profile, _ = payload["profile"].(map[string]any)
		if values, ok := payload["categories"].([]any); ok {
			u.Categories = toStrings(values)
		}
		u.Location, _ = payload["location"].(string)
		u.Image, _ = payload["image"].(string)
		if values, ok := payload["gallery"].([]any); ok {
			u.Gallery = toStrings(values)
		}
	}
	if u.Profile == nil {
		u.Profile = map[string]any{}
	}
	if u.Categories == nil {
		u.Categories = []string{}
	}
	if u.Gallery == nil {
		u.Gallery = []string{}
	}
}
func toStrings(v []any) []string {
	out := []string{}
	for _, x := range v {
		if s, ok := x.(string); ok {
			out = append(out, s)
		}
	}
	return out
}

var publicContentKeys = map[string]bool{"site": true, "divisions": true, "services": true, "portfolio": true, "manifesto": true, "talent-categories": true, "blog": true}
var protectedDivisionSlugs = map[string]bool{"media": true, "talent": true, "production": true, "shove": true}
var protectedDivisionDetails = map[string]map[string]string{
	"media":      {"id": "aurvee-media", "name": "AURVEE MEDIA"},
	"talent":     {"id": "aurvee-talent", "name": "AURVEE TALENT"},
	"production": {"id": "aurvee-production", "name": "AURVEE PRODUCTION"},
	"shove":      {"id": "shove-studio", "name": "SHOVE"},
}

func publicContentHandler(w http.ResponseWriter, r *http.Request) {
	key := r.PathValue("key")
	if !publicContentKeys[key] {
		writeError(w, 404, "Content not found")
		return
	}
	var raw []byte
	err := db.QueryRowContext(r.Context(), `SELECT payload FROM site_content WHERE content_key=?`, key).Scan(&raw)
	if errors.Is(err, sql.ErrNoRows) {
		writeJSON(w, 200, map[string]any{})
		return
	}
	if err != nil {
		writeError(w, 500, "Could not load content")
		return
	}
	w.Header().Set("Content-Type", "application/json")
	_, _ = w.Write(raw)
}
func saveContentHandler(w http.ResponseWriter, r *http.Request) {
	key := r.PathValue("key")
	if !publicContentKeys[key] {
		writeError(w, 404, "Content key not allowed")
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 4<<20))
	if err != nil {
		writeError(w, 413, "Content is too large")
		return
	}
	var value any
	if json.Unmarshal(body, &value) != nil {
		writeError(w, 400, "Invalid JSON")
		return
	}
	if key == "divisions" {
		items, ok := value.([]any)
		if !ok {
			writeError(w, 400, "Divisions must be an array")
			return
		}
		found := map[string]bool{}
		for _, item := range items {
			division, ok := item.(map[string]any)
			if !ok {
				continue
			}
			if slug, ok := division["slug"].(string); ok {
				found[slug] = true
				if core, protected := protectedDivisionDetails[slug]; protected && (division["id"] != core["id"] || division["name"] != core["name"]) {
					writeError(w, 400, "Core division names and identifiers cannot be changed")
					return
				}
			}
		}
		for slug := range protectedDivisionSlugs {
			if !found[slug] {
				writeError(w, 400, "Core divisions cannot be removed")
				return
			}
		}
	}
	if key == "talent-categories" {
		items, ok := value.([]any)
		if !ok || len(items) == 0 || len(items) > 100 {
			writeError(w, 400, "Provide between 1 and 100 talent categories")
			return
		}
		for _, item := range items {
			name, ok := item.(string)
			if !ok || strings.TrimSpace(name) == "" || len(name) > 80 {
				writeError(w, 400, "Each talent category must be a name up to 80 characters")
				return
			}
		}
	}
	c := r.Context().Value(claimsKey).(*Claims)
	_, err = db.ExecContext(r.Context(), `INSERT INTO site_content(content_key,payload,updated_by) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),updated_by=VALUES(updated_by)`, key, body, c.UserID)
	if err != nil {
		writeError(w, 500, "Could not save content")
		return
	}
	writeJSON(w, 200, value)
}

func publicTalentHandler(w http.ResponseWriter, r *http.Request) {
	rows, err := db.QueryContext(r.Context(), `SELECT id,name,public_profile FROM users WHERE role='talent' AND active=1 ORDER BY name`)
	if err != nil {
		writeError(w, 500, "Could not load talent")
		return
	}
	defer rows.Close()
	out := []map[string]any{}
	for rows.Next() {
		var u User
		var raw []byte
		if rows.Scan(&u.ID, &u.Name, &raw) != nil {
			continue
		}
		decodeProfile(&u, raw)
		publicName := u.Name
		if stageName, ok := u.Profile["stageName"].(string); ok && strings.TrimSpace(stageName) != "" {
			publicName = strings.TrimSpace(stageName)
		}
		publicProfile := map[string]any{}
		for _, key := range []string{
			"bio", "age", "playingAge", "genderPronouns", "skinTone", "height", "weight", "bodyMeasurements", "clothingShoeSize", "eyeColor", "hair",
			"heightFeet", "heightInches", "heightCm", "weightKg", "bust", "waist", "hips", "chest", "inseam", "neck", "clothingSize", "shirtSize", "pantSize", "shoeSize", "landingPageFeatured",
			"experience", "yearsExperience", "languages", "workLocations", "travelAvailability", "primaryRole", "expertise", "interestedShootCategories", "portfolioLinks", "showreelLinks",
			"cameraGear", "lightingEquipment", "postProduction", "credits", "pastClients", "cameraSystems", "movementAudioGear", "lightingCrew", "shootingFormats",
			"skinHairVersatility", "kitHygiene", "touchUpSpeed", "digitalHeadshot", "digitalSideProfile", "digitalMidLength", "digitalFullBody",
		} {
			if value, ok := u.Profile[key]; ok {
				publicProfile[key] = value
			}
		}
		// Contact details stay private; only profile and measurement fields are public.
		out = append(out, map[string]any{"id": u.ID, "name": publicName, "categories": u.Categories, "image": u.Image, "gallery": u.Gallery, "location": u.Location, "profile": publicProfile})
	}
	writeJSON(w, 200, out)
}

func publicRequestHandler(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Type     string `json:"type"`
		Name     string `json:"name"`
		Email    string `json:"email"`
		WhatsApp string `json:"whatsapp"`
		Talent   string `json:"talent"`
		Message  string `json:"message"`
	}
	if decodeJSON(w, r, &in) != nil {
		return
	}
	in.Type = strings.TrimSpace(strings.ToLower(in.Type))
	in.Name, in.Email, in.WhatsApp = strings.TrimSpace(in.Name), strings.TrimSpace(in.Email), strings.TrimSpace(in.WhatsApp)
	in.Talent, in.Message = strings.TrimSpace(in.Talent), strings.TrimSpace(in.Message)
	if in.Type != "inquiry" && in.Type != "booking" && in.Type != "project" {
		writeError(w, 400, "Choose a valid request type")
		return
	}
	if in.Name == "" || !strings.Contains(in.Email, "@") || in.WhatsApp == "" || in.Message == "" {
		writeError(w, 400, "Name, valid email, WhatsApp number, and message are required")
		return
	}
	result, err := db.ExecContext(r.Context(), `INSERT INTO contact_requests(request_type,name,email,whatsapp,talent,message) VALUES(?,?,?,?,?,?)`, in.Type, in.Name, in.Email, in.WhatsApp, in.Talent, in.Message)
	if err != nil {
		writeError(w, 500, "Could not save your request")
		return
	}
	id, _ := result.LastInsertId()
	writeJSON(w, 201, map[string]any{"id": id, "message": "Your request has been received."})
}

func talentRegistrationHandler(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Name            string         `json:"name"`
		Email           string         `json:"email"`
		Password        string         `json:"password"`
		WhatsApp        string         `json:"whatsapp"`
		WhatsAppUpdates bool           `json:"whatsappUpdates"`
		Location        string         `json:"location"`
		Categories      []string       `json:"categories"`
		Profile         map[string]any `json:"profile"`
		Image           string         `json:"image"`
		Gallery         []string       `json:"gallery"`
	}
	if decodeJSON(w, r, &in) != nil {
		return
	}
	in.Name, in.Email, in.WhatsApp = strings.TrimSpace(in.Name), strings.TrimSpace(strings.ToLower(in.Email)), strings.TrimSpace(in.WhatsApp)
	whatsappDigits := strings.Map(func(char rune) rune {
		if char >= '0' && char <= '9' {
			return char
		}
		return -1
	}, in.WhatsApp)
	in.Location = strings.TrimSpace(in.Location)
	for index := range in.Categories {
		in.Categories[index] = strings.TrimSpace(in.Categories[index])
	}
	if in.Name == "" || !strings.Contains(in.Email, "@") || strings.ContainsAny(in.Email, "\r\n") || len(whatsappDigits) < 7 || len(whatsappDigits) > 15 || in.Location == "" || len(in.Password) < 12 || len(in.Categories) != 1 || in.Categories[0] == "" {
		writeError(w, 400, "Provide your name, email, WhatsApp number, city, one talent category, and a password with at least 12 characters")
		return
	}
	if in.Profile == nil {
		in.Profile = map[string]any{}
	}
	languages, _ := in.Profile["languages"].(string)
	if strings.TrimSpace(languages) == "" {
		writeError(w, 400, "Provide the languages you speak")
		return
	}
	category := strings.ToLower(in.Categories[0])
	needsDigitals := hasFourPhotoSet(in.Categories)
	if needsDigitals && len(in.Gallery) != 3 {
		writeError(w, 400, "Upload a headshot, side profile, mid-length photo, and full-body photo")
		return
	}
	for _, imageURL := range append([]string{in.Image}, in.Gallery...) {
		if needsDigitals && strings.TrimSpace(imageURL) == "" {
			writeError(w, 400, "Upload a headshot, side profile, mid-length photo, and full-body photo")
			return
		}
		if imageURL != "" && !isStoredUploadURL(imageURL, r.Host) {
			writeError(w, 400, "Profile photos must be uploaded through the registration form")
			return
		}
	}
	requiredProfileFields := []string{"primaryRole", "expertise", "portfolioLinks"}
	switch {
	case strings.Contains(category, "model"):
		requiredProfileFields = []string{"age", "playingAge", "height", "interestedShootCategories"}
	case strings.Contains(category, "photograph"):
	case strings.Contains(category, "cinema"), strings.Contains(category, "videograph"):
		requiredProfileFields = []string{"primaryRole", "expertise", "showreelLinks"}
	case strings.Contains(category, "beaut"), strings.Contains(category, "makeup"), strings.Contains(category, "make-up"):
		requiredProfileFields = []string{"expertise", "portfolioLinks"}
	}
	for _, key := range requiredProfileFields {
		value, _ := in.Profile[key].(string)
		if strings.TrimSpace(value) == "" {
			writeError(w, 400, "Complete the required fields for your selected talent category")
			return
		}
	}
	in.Profile["phone"] = in.WhatsApp
	in.Profile["whatsapp"] = in.WhatsApp
	in.Profile["whatsappNotifications"] = in.WhatsAppUpdates
	payload, err := json.Marshal(map[string]any{"profile": in.Profile, "categories": in.Categories, "location": in.Location, "image": in.Image, "gallery": in.Gallery})
	if err != nil {
		writeError(w, 400, "Could not read your profile details")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		writeError(w, 500, "Could not secure your password")
		return
	}
	_, err = db.ExecContext(r.Context(), `INSERT INTO users(name,email,password_hash,role,active,must_change_password,public_profile) VALUES(?,?,?,'talent',FALSE,FALSE,?)`, in.Name, in.Email, string(hash), payload)
	if err != nil {
		writeError(w, 409, "An account or application already exists for this email")
		return
	}
	confirmationSent := sendEmail(in.Email, "We received your Aurvee talent registration", fmt.Sprintf("Hello %s,\n\nYour talent registration has been received successfully. Your profile is under review for up to one week. We’ll email you when the team has reviewed your application.\n\nThank you,\nAurvee Group", in.Name)) == nil
	if !confirmationSent {
		log.Printf("could not send registration confirmation to %s", in.Email)
	}
	if adminEmail := strings.TrimSpace(os.Getenv("ADMIN_EMAIL")); adminEmail != "" {
		if err := sendEmail(adminEmail, "New Aurvee talent registration", fmt.Sprintf("A new talent application is waiting for review.\n\nName: %s\nEmail: %s\nWhatsApp: %s", in.Name, in.Email, in.WhatsApp)); err != nil {
			log.Printf("could not notify admin about talent registration %s: %v", in.Email, err)
		}
	}
	whatsappSent := false
	if in.WhatsAppUpdates {
		whatsappSent = sendWhatsAppTemplate(in.WhatsApp, env("WHATSAPP_REGISTRATION_TEMPLATE", "talent_registration_received"), in.Name, "one week")
	}
	writeJSON(w, 201, map[string]any{"message": "Registration received", "emailSent": confirmationSent, "whatsappSent": whatsappSent})
}

func hasFourPhotoSet(categories []string) bool {
	for _, category := range categories {
		category = strings.ToLower(strings.TrimSpace(category))
		if strings.Contains(category, "model") || strings.Contains(category, "actor") || strings.Contains(category, "creator") {
			return true
		}
	}
	return false
}

func isStoredUploadURL(value, requestHost string) bool {
	parsed, err := url.Parse(value)
	if err != nil || (parsed.Scheme != "" && parsed.Scheme != "http" && parsed.Scheme != "https") {
		return false
	}
	if parsed.IsAbs() && parsed.Host == "" {
		return false
	}
	if parsed.IsAbs() && !strings.EqualFold(parsed.Host, requestHost) {
		return false
	}
	dir, name := "", ""
	switch {
	case strings.HasPrefix(parsed.Path, "/uploads/"):
		dir = uploadDir
		name = strings.TrimPrefix(parsed.Path, "/uploads/")
	case strings.HasPrefix(parsed.Path, "/assets/talent-registrations/"):
		dir = registrationPhotoDir
		name = strings.TrimPrefix(parsed.Path, "/assets/talent-registrations/")
	default:
		return false
	}
	if name == "" || filepath.Base(name) != name {
		return false
	}
	ext := strings.ToLower(filepath.Ext(name))
	if ext != ".jpg" && ext != ".jpeg" && ext != ".png" && ext != ".webp" {
		return false
	}
	info, err := os.Stat(filepath.Join(dir, name))
	return err == nil && !info.IsDir()
}

func defaultRegistrationPhotoDir(uploadDirectory string) string {
	for _, root := range []string{".", ".."} {
		assets := filepath.Join(root, "frontend", "public", "assets")
		if info, err := os.Stat(assets); err == nil && info.IsDir() {
			return filepath.Join(assets, "talent-registrations")
		}
	}
	return filepath.Join(uploadDirectory, "talent-registrations")
}

func sendWhatsAppTemplate(to, templateName string, parameters ...string) bool {
	phoneNumberID := strings.TrimSpace(os.Getenv("WHATSAPP_PHONE_NUMBER_ID"))
	accessToken := strings.TrimSpace(os.Getenv("WHATSAPP_ACCESS_TOKEN"))
	if phoneNumberID == "" || accessToken == "" || templateName == "" {
		return false
	}
	phoneDigits := strings.Builder{}
	for _, digit := range to {
		if digit >= '0' && digit <= '9' {
			phoneDigits.WriteRune(digit)
		}
	}
	if phoneDigits.Len() < 8 || phoneDigits.Len() > 15 {
		return false
	}
	language := env("WHATSAPP_TEMPLATE_LANGUAGE", "en_US")
	template := map[string]any{"name": templateName, "language": map[string]string{"code": language}}
	if len(parameters) > 0 {
		bodyParameters := make([]map[string]string, 0, len(parameters))
		for _, value := range parameters {
			bodyParameters = append(bodyParameters, map[string]string{"type": "text", "text": value})
		}
		template["components"] = []map[string]any{{"type": "body", "parameters": bodyParameters}}
	}
	payload, err := json.Marshal(map[string]any{"messaging_product": "whatsapp", "to": phoneDigits.String(), "type": "template", "template": template})
	if err != nil {
		return false
	}
	endpoint := "https://graph.facebook.com/v27.0/" + phoneNumberID + "/messages"
	request, err := http.NewRequest(http.MethodPost, endpoint, strings.NewReader(string(payload)))
	if err != nil {
		return false
	}
	request.Header.Set("Authorization", "Bearer "+accessToken)
	request.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 12 * time.Second}
	response, err := client.Do(request)
	if err != nil {
		log.Printf("could not send WhatsApp template %s", templateName)
		return false
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		log.Printf("WhatsApp template %s returned status %d", templateName, response.StatusCode)
		return false
	}
	return true
}

func sendEmail(to, subject, body string) error {
	host := strings.TrimSpace(os.Getenv("SMTP_HOST"))
	port := env("SMTP_PORT", "587")
	from := strings.TrimSpace(os.Getenv("SMTP_FROM"))
	if host == "" || from == "" {
		return errors.New("SMTP_HOST and SMTP_FROM are required")
	}
	if strings.ContainsAny(to+from+subject, "\r\n<>") || !strings.Contains(to, "@") || !strings.Contains(from, "@") {
		return errors.New("invalid SMTP message address or subject")
	}
	address := net.JoinHostPort(host, port)
	var conn net.Conn
	var err error
	if port == "465" {
		conn, err = tls.DialWithDialer(&net.Dialer{Timeout: 15 * time.Second}, "tcp", address, &tls.Config{ServerName: host, MinVersion: tls.VersionTLS12})
	} else {
		conn, err = net.DialTimeout("tcp", address, 15*time.Second)
	}
	if err != nil {
		return err
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(20 * time.Second))
	reader, writer := bufio.NewReader(conn), bufio.NewWriter(conn)
	readReply := func() (int, error) {
		for {
			line, readErr := reader.ReadString('\n')
			if readErr != nil {
				return 0, readErr
			}
			if len(line) < 4 {
				return 0, errors.New("invalid SMTP response")
			}
			code, parseErr := strconv.Atoi(line[:3])
			if parseErr != nil {
				return 0, errors.New("invalid SMTP response")
			}
			if line[3] != '-' {
				return code, nil
			}
		}
	}
	command := func(value string, allowed ...int) error {
		if _, writeErr := writer.WriteString(value + "\r\n"); writeErr != nil {
			return writeErr
		}
		if flushErr := writer.Flush(); flushErr != nil {
			return flushErr
		}
		code, readErr := readReply()
		if readErr != nil {
			return readErr
		}
		for _, candidate := range allowed {
			if code == candidate {
				return nil
			}
		}
		return fmt.Errorf("SMTP command failed with status %d", code)
	}
	if code, readErr := readReply(); readErr != nil || code != 220 {
		return fmt.Errorf("SMTP greeting failed: %v", readErr)
	}
	if err = command("EHLO aurvee", 250); err != nil {
		return err
	}
	if port != "465" {
		if err = command("STARTTLS", 220); err != nil {
			return err
		}
		tlsConn := tls.Client(conn, &tls.Config{ServerName: host, MinVersion: tls.VersionTLS12})
		if err = tlsConn.Handshake(); err != nil {
			return err
		}
		conn = tlsConn
		reader, writer = bufio.NewReader(conn), bufio.NewWriter(conn)
		if err = command("EHLO aurvee", 250); err != nil {
			return err
		}
	}
	if username := os.Getenv("SMTP_USERNAME"); username != "" {
		credentials := base64.StdEncoding.EncodeToString([]byte("\x00" + username + "\x00" + os.Getenv("SMTP_PASSWORD")))
		if err = command("AUTH PLAIN "+credentials, 235, 503); err != nil {
			return err
		}
	}
	if err = command("MAIL FROM:<"+from+">", 250); err != nil {
		return err
	}
	if err = command("RCPT TO:<"+to+">", 250, 251); err != nil {
		return err
	}
	if err = command("DATA", 354); err != nil {
		return err
	}
	message := fmt.Sprintf("To: %s\r\nFrom: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n%s", to, from, subject, strings.ReplaceAll(body, "\n", "\r\n"))
	for _, line := range strings.Split(message, "\r\n") {
		if strings.HasPrefix(line, ".") {
			line = "." + line
		}
		if _, err = writer.WriteString(line + "\r\n"); err != nil {
			return err
		}
	}
	if _, err = writer.WriteString(".\r\n"); err != nil {
		return err
	}
	if err = writer.Flush(); err != nil {
		return err
	}
	if code, readErr := readReply(); readErr != nil || code != 250 {
		return fmt.Errorf("SMTP message delivery failed: %v", readErr)
	}
	_ = command("QUIT", 221)
	return nil
}

func requestsHandler(w http.ResponseWriter, r *http.Request) {
	rows, err := db.QueryContext(r.Context(), `SELECT id,request_type,name,email,whatsapp,talent,message,status,DATE_FORMAT(created_at,'%Y-%m-%d %H:%i:%s') FROM contact_requests ORDER BY created_at DESC`)
	if err != nil {
		writeError(w, 500, "Could not load requests")
		return
	}
	defer rows.Close()
	out := []ContactRequest{}
	for rows.Next() {
		var item ContactRequest
		if err = rows.Scan(&item.ID, &item.Type, &item.Name, &item.Email, &item.WhatsApp, &item.Talent, &item.Message, &item.Status, &item.CreatedAt); err != nil {
			writeError(w, 500, "Could not read requests")
			return
		}
		out = append(out, item)
	}
	writeJSON(w, 200, out)
}

func updateRequestHandler(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, 400, "Invalid request id")
		return
	}
	var in struct {
		Status string `json:"status"`
	}
	if decodeJSON(w, r, &in) != nil {
		return
	}
	if in.Status != "new" && in.Status != "contacted" && in.Status != "closed" {
		writeError(w, 400, "Choose a valid request status")
		return
	}
	result, err := db.ExecContext(r.Context(), `UPDATE contact_requests SET status=? WHERE id=?`, in.Status, id)
	if err != nil {
		writeError(w, 500, "Could not update request")
		return
	}
	count, _ := result.RowsAffected()
	if count == 0 {
		writeError(w, 404, "Request not found")
		return
	}
	writeJSON(w, 200, map[string]string{"status": in.Status})
}

func uploadHandler(w http.ResponseWriter, r *http.Request) {
	storeUpload(w, r, uploadDir, "/uploads/", 100<<20, false)
}

func registrationPhotoUploadHandler(w http.ResponseWriter, r *http.Request) {
	storeUpload(w, r, registrationPhotoDir, "/assets/talent-registrations/", 10<<20, true)
}

func storeUpload(w http.ResponseWriter, r *http.Request, destinationDir, urlPrefix string, maxBytes int64, imagesOnly bool) {
	r.Body = http.MaxBytesReader(w, r.Body, maxBytes)
	if err := r.ParseMultipartForm(maxBytes); err != nil {
		writeError(w, 413, fmt.Sprintf("Upload is larger than %d MB", maxBytes>>20))
		return
	}
	file, header, err := r.FormFile("file")
	if err != nil {
		writeError(w, 400, "Select a file to upload")
		return
	}
	defer file.Close()
	ext := strings.ToLower(filepath.Ext(header.Filename))
	allowed := map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".webp": true, ".gif": true, ".mp4": true, ".webm": true, ".mov": true}
	if imagesOnly {
		allowed = map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".webp": true}
	}
	if !allowed[ext] {
		writeError(w, 415, "Unsupported media format")
		return
	}
	if seeker, ok := file.(io.Seeker); ok {
		headerBytes := make([]byte, 512)
		n, readErr := file.Read(headerBytes)
		if readErr != nil && readErr != io.EOF {
			writeError(w, 400, "Could not inspect uploaded file")
			return
		}
		contentType := http.DetectContentType(headerBytes[:n])
		isImage := strings.HasPrefix(contentType, "image/")
		isVideo := strings.HasPrefix(contentType, "video/")
		imageExtension := map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".webp": true, ".gif": true}[ext]
		if (imageExtension && !isImage) || (!imageExtension && !isVideo) || (imagesOnly && !isImage) {
			writeError(w, 415, "File content does not match its image or video extension")
			return
		}
		if _, err = seeker.Seek(0, io.SeekStart); err != nil {
			writeError(w, 400, "Could not inspect uploaded file")
			return
		}
	}
	random := make([]byte, 16)
	if _, err = rand.Read(random); err != nil {
		writeError(w, 500, "Could not store upload")
		return
	}
	name := fmt.Sprintf("%x%s", random, ext)
	dst, err := os.Create(filepath.Join(destinationDir, name))
	if err != nil {
		writeError(w, 500, "Could not store upload")
		return
	}
	_, copyErr := io.Copy(dst, file)
	closeErr := dst.Close()
	if copyErr != nil || closeErr != nil {
		_ = os.Remove(filepath.Join(destinationDir, name))
		writeError(w, 500, "Could not store upload")
		return
	}
	writeJSON(w, 201, map[string]string{"url": urlPrefix + name, "filename": filepath.Base(header.Filename)})
}

func decodeJSON(w http.ResponseWriter, r *http.Request, out any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 4<<20)
	defer r.Body.Close()
	if err := json.NewDecoder(r.Body).Decode(out); err != nil {
		writeError(w, 400, "Invalid JSON request")
		return err
	}
	return nil
}
func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
func loadDotEnv(path string) {
	file, err := os.Open(path)
	if err != nil {
		return
	}
	defer file.Close()
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, "=")
		if !ok || os.Getenv(strings.TrimSpace(key)) != "" {
			continue
		}
		value = strings.Trim(strings.TrimSpace(value), "\"'")
		_ = os.Setenv(strings.TrimSpace(key), value)
	}
}
func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := os.Getenv("WEB_ORIGIN")
		if origin == "" {
			origin = "http://localhost:3000"
		}
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Vary", "Origin")
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(204)
			return
		}
		next.ServeHTTP(w, r)
	})
}
