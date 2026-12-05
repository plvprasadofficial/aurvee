package main

import (
	"bufio"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID                 int64          `json:"id"`
	Name               string         `json:"name"`
	Email              string         `json:"email"`
	Role               string         `json:"role"`
	Profile            map[string]any `json:"profile"`
	Categories         []string       `json:"categories"`
	Location           string         `json:"location"`
	Image              string         `json:"image"`
	Gallery            []string       `json:"gallery"`
	MustChangePassword bool           `json:"mustChangePassword"`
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
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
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
	mux.Handle("POST /api/uploads", requireRoles("admin", "manager", "talent")(http.HandlerFunc(uploadHandler)))
	mux.Handle("GET /api/admin/users", requireRoles("admin", "manager")(http.HandlerFunc(usersHandler)))
	mux.Handle("POST /api/admin/users", requireRoles("admin", "manager")(http.HandlerFunc(createUserHandler)))
	mux.Handle("PATCH /api/admin/users/{id}", requireRoles("admin", "manager")(http.HandlerFunc(updateUserHandler)))
	mux.Handle("DELETE /api/admin/users/{id}", requireRoles("admin", "manager")(http.HandlerFunc(deleteUserHandler)))
	mux.Handle("PUT /api/admin/content/{key}", requireRoles("admin", "manager")(http.HandlerFunc(saveContentHandler)))
	mux.Handle("GET /uploads/", http.StripPrefix("/uploads/", http.FileServer(http.Dir(uploadDir))))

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
	}
	for _, statement := range statements {
		if _, err := db.ExecContext(ctx, statement); err != nil {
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
	err := db.QueryRowContext(r.Context(), `SELECT id,name,email,role,password_hash,must_change_password FROM users WHERE email=? AND active=1`, strings.TrimSpace(input.Email)).Scan(&u.ID, &u.Name, &u.Email, &u.Role, &hash, &u.MustChangePassword)
	if err != nil || bcrypt.CompareHashAndPassword([]byte(hash), []byte(input.Password)) != nil {
		writeError(w, http.StatusUnauthorized, "Invalid email or password")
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
	rows, err := db.QueryContext(r.Context(), `SELECT id,name,email,role,public_profile,must_change_password FROM users ORDER BY created_at DESC`)
	if err != nil {
		writeError(w, 500, "Could not load users")
		return
	}
	defer rows.Close()
	out := []User{}
	for rows.Next() {
		var u User
		var raw []byte
		if err = rows.Scan(&u.ID, &u.Name, &u.Email, &u.Role, &raw, &u.MustChangePassword); err != nil {
			writeError(w, 500, "Could not read users")
			return
		}
		decodeProfile(&u, raw)
		out = append(out, u)
	}
	writeJSON(w, 200, out)
}
func createUserHandler(w http.ResponseWriter, r *http.Request) {
	c := r.Context().Value(claimsKey).(*Claims)
	var in struct {
		Name       string         `json:"name"`
		Email      string         `json:"email"`
		Password   string         `json:"password"`
		Role       string         `json:"role"`
		Profile    map[string]any `json:"profile"`
		Categories []string       `json:"categories"`
		Location   string         `json:"location"`
		Image      string         `json:"image"`
		Gallery    []string       `json:"gallery"`
	}
	if decodeJSON(w, r, &in) != nil {
		return
	}
	if in.Role != "talent" && !(c.Role == "admin" && in.Role == "manager") {
		writeError(w, 403, "Managers may create talent accounts only")
		return
	}
	if strings.TrimSpace(in.Name) == "" || !strings.Contains(in.Email, "@") || len(in.Password) < 8 {
		writeError(w, 400, "Provide a name, valid email, and password of at least 8 characters")
		return
	}
	if in.Profile == nil {
		in.Profile = map[string]any{}
	}
	payload := map[string]any{"profile": in.Profile, "categories": in.Categories, "location": in.Location, "image": in.Image, "gallery": in.Gallery}
	raw, _ := json.Marshal(payload)
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		writeError(w, 500, "Could not secure password")
		return
	}
	res, err := db.ExecContext(r.Context(), `INSERT INTO users(name,email,password_hash,role,must_change_password,public_profile) VALUES(?,?,?,?,TRUE,?)`, in.Name, strings.ToLower(in.Email), string(hash), in.Role, raw)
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
	if hasPassword {
		_, err = db.ExecContext(r.Context(), `UPDATE users SET name=?,email=?,role=?,public_profile=?,password_hash=?,must_change_password=TRUE WHERE id=?`, target.Name, target.Email, target.Role, raw, passwordHash, id)
	} else {
		_, err = db.ExecContext(r.Context(), `UPDATE users SET name=?,email=?,role=?,public_profile=? WHERE id=?`, target.Name, target.Email, target.Role, raw, id)
	}
	if err != nil {
		if hasPassword {
			writeError(w, 400, "Could not reset password")
		} else {
			writeError(w, 400, "Could not update user")
		}
		return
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
	var role string
	if err = db.QueryRowContext(r.Context(), `SELECT role FROM users WHERE id=?`, id).Scan(&role); err != nil {
		writeError(w, 404, "User not found")
		return
	}
	if c.Role == "manager" && role != "talent" {
		writeError(w, 403, "Managers can remove talent accounts only")
		return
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
	var raw []byte
	err := db.QueryRowContext(ctx, `SELECT id,name,email,role,public_profile,must_change_password FROM users WHERE id=? AND active=1`, id).Scan(&u.ID, &u.Name, &u.Email, &u.Role, &raw, &u.MustChangePassword)
	decodeProfile(&u, raw)
	return u, err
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

var publicContentKeys = map[string]bool{"site": true, "divisions": true, "services": true, "portfolio": true, "manifesto": true, "talent-categories": true}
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
		// Public talent cards expose the person's name, categories, and main
		// profile image; contact and other profile fields remain private.
		out = append(out, map[string]any{"id": u.ID, "name": u.Name, "categories": u.Categories, "image": u.Image})
	}
	writeJSON(w, 200, out)
}
func uploadHandler(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 100<<20)
	if err := r.ParseMultipartForm(100 << 20); err != nil {
		writeError(w, 413, "Upload is larger than 100 MB")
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
		if (imageExtension && !isImage) || (!imageExtension && !isVideo) {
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
	dst, err := os.Create(filepath.Join(uploadDir, name))
	if err != nil {
		writeError(w, 500, "Could not store upload")
		return
	}
	_, copyErr := io.Copy(dst, file)
	closeErr := dst.Close()
	if copyErr != nil || closeErr != nil {
		_ = os.Remove(filepath.Join(uploadDir, name))
		writeError(w, 500, "Could not store upload")
		return
	}
	writeJSON(w, 201, map[string]string{"url": "/uploads/" + name, "filename": filepath.Base(header.Filename)})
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
