[hello@aurveegroup.com](mailto:hello@aurveegroup.com)[+91 98765 43210](tel:+919876543210)

# AURVEE GROUP — complete project guide

This repository contains the complete AURVEE website split into two independent applications:

- `frontend/` — React, Vite, and CSS website.
- `backend/` — Go HTTP API, MySQL schema, authentication, content storage, and media uploads.

This guide takes you from installing the tools through running, editing, building, and deploying the application. There are no seeded demo users, service records, portfolio projects, or talent profiles. The database starts empty apart from the first administrator account you configure.

## 1. What you need

Install these tools before starting:

| Tool            | Minimum        | What it is used for             |
| --------------- | -------------- | ------------------------------- |
| Node.js and npm | Node.js 20     | Frontend development and builds |
| Go              | Go 1.23        | Running and building the API    |
| MySQL           | MySQL 8        | Users and editable site content |
| Git             | Recent version | Source control                  |

Check the installations:

```bash
node --version
npm --version
go version
mysql --version
```

## 2. Repository map

```text
aurvee/
├── README.md                 # This end-to-end guide
├── .gitignore
├── frontend/
│   ├── src/                  # React application source
│   ├── public/               # Static images, logos, and video assets
│   ├── scripts/              # Frontend asset utility scripts
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── vercel.json
│   └── .env.example
└── backend/
    ├── main.go               # Go API and automatic table creation
    ├── schema.sql            # Equivalent SQL schema for manual setup
    ├── go.mod / go.sum       # Go dependency definitions
    └── .env.example          # Backend configuration template
```

Keep frontend code, images, npm configuration, and frontend scripts in `frontend/`. Keep API code, Go dependencies, SQL, backend configuration, and uploaded files in `backend/`. Keep project-wide instructions and Git rules at the repository root.

## 3. Start MySQL

Make sure the MySQL server is running before you start the API.

On macOS with Homebrew:

```bash
brew install mysql
brew services start mysql
```

If MySQL is already installed, just start its service. On Windows or Linux, start the MySQL service using the installer or service manager for that operating system.

Open a MySQL shell as a database administrator:

```bash
mysql -u root -p
```

Enter the MySQL root password when requested, then run:

```sql
CREATE DATABASE aurvee CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'aurvee'@'127.0.0.1' IDENTIFIED BY 'replace-with-a-strong-database-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON aurvee.* TO 'aurvee'@'127.0.0.1';
EXIT;
```

Choose a strong database password. The API connects to MySQL over `127.0.0.1:3306` by default. If your MySQL server uses a different host or port, update `MYSQL_DSN` in the next step.

The API creates its tables at startup. `backend/schema.sql` contains the same table definitions if you prefer to inspect or apply them manually.

## 4. Configure and start the backend

From the repository root, create the backend's private environment file:

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and set every value:

```dotenv
MYSQL_DSN=aurvee:YOUR_DATABASE_PASSWORD@tcp(127.0.0.1:3306)/aurvee?parseTime=true
JWT_SECRET=PUT_AT_LEAST_32_RANDOM_CHARACTERS_HERE
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=choose-a-unique-password-of-at-least-12-characters
API_ADDR=:8080
UPLOAD_DIR=./uploads
WEB_ORIGIN=http://localhost:3000
SMTP_HOST=your-smtp-host
SMTP_PORT=587
SMTP_USERNAME=your-smtp-username
SMTP_PASSWORD=your-smtp-password
SMTP_FROM=website@your-domain.com
```

Generate a strong JWT secret in another terminal:

```bash
openssl rand -hex 32
```

Paste the result as `JWT_SECRET`. Do not commit `backend/.env` or share its values. The root `.gitignore` excludes it.

Open Terminal 1 at the repository root and start the API:

```bash
cd backend
go mod download
go run .
```

On its first successful start, the API creates the MySQL tables and creates an administrator using `ADMIN_EMAIL` and `ADMIN_PASSWORD`. It creates that account only if the email is not already in the users table. Passwords are stored as bcrypt hashes. The API listens on `http://localhost:8080` by default.

Check that the API is running by opening this URL:

```text
http://localhost:8080/api/health
```

It should return `{"status":"ok"}`.

## 5. Configure and start the frontend

Open Terminal 2 at the repository root:

```bash
cd frontend
npm install
npm run dev
```

Vite prints the website address; by default it is `http://localhost:3000`. The frontend connects to `http://localhost:8080` by default.

If the API runs elsewhere, copy the frontend environment template and change the API address:

```bash
cp frontend/.env.example frontend/.env
```

Set `VITE_API_URL` in `frontend/.env`, for example:

```dotenv
VITE_API_URL=https://api.your-domain.com
```

When changing the API host, set the backend's `WEB_ORIGIN` to the exact frontend origin. Restart Vite after changing environment files.

## 6. Sign in and add real site content

1. Open the website and select **Log in**.
2. Sign in with the email and password configured as `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
3. Open the account workspace from the profile button.
4. Use **Website content** to set the landing-page tagline, public contact email, and calls to action.
5. Use **Divisions** to add division names, route slugs, descriptions, links, and images.
6. Use **Services** to add service categories and their services and descriptions.
7. Use **Portfolio** to add projects, upload a cover image and additional photos or video, and pin selected projects to the top.
8. Use **Brands** to add client logos and link each brand to its portfolio category.
9. Create manager and talent accounts from the workspace when needed.

The site has no prefilled content. Add your approved text and media through the workspace after the API is connected.

## 7. Roles and permissions

| Role           | Access                                                             |
| -------------- | ------------------------------------------------------------------ |
| Admin          | Edit website content, manage users, and create managers and talent |
| Manager        | Edit website content and create and manage talent accounts         |
| Talent         | Update their own profile and upload profile images                 |
| Public visitor | Browse published site content and email Aurvee                     |

New talent and manager accounts start with a temporary password. They must choose a new password (at least 12 characters) at first sign-in before using authenticated workspace actions. Admins can reset manager and talent passwords; managers can reset talent passwords. A reset temporary password triggers the same required change. Share reset passwords directly with the account holder.

Talent booking and general contact actions open an email addressed to the configured contact address.

## 8. Where information is stored

- Users, role assignments, and editable site content are stored in MySQL.
- Passwords are bcrypt hashes. Login sessions use signed bearer tokens that expire after 12 hours.
- Uploaded images and videos are written to `backend/uploads/`. MySQL content records refer to those files by URL.
- The `backend/uploads/` directory is ignored by Git. Back it up together with the MySQL database.

The included upload directory is local to one API host. For a multi-server or production deployment, use durable object storage and update the upload handler accordingly.

## 9. API route reference

Public routes:

| Method   | Path                              | Purpose               |
| -------- | --------------------------------- | --------------------- |
| `GET`  | `/api/health`                   | API health check      |
| `GET`  | `/api/public/content/site`      | Public site settings  |
| `GET`  | `/api/public/content/divisions` | Published divisions   |
| `GET`  | `/api/public/content/services`  | Published services    |
| `GET`  | `/api/public/content/portfolio` | Published portfolio   |
| `GET`  | `/api/public/content/manifesto` | About page statements |
| `GET`  | `/api/public/talent`            | Public talent names   |
| `POST` | `/api/auth/login`               | Sign in               |

Authenticated routes:

| Method                | Path                         | Purpose                                                               |
| --------------------- | ---------------------------- | --------------------------------------------------------------------- |
| `GET`, `PATCH`    | `/api/auth/me`             | Read or update the signed-in account                                  |
| `GET`, `POST`     | `/api/admin/users`         | List or create users, based on role                                   |
| `PATCH`, `DELETE` | `/api/admin/users/{id}`    | Update or remove an account, based on role                            |
| `PUT`               | `/api/admin/content/{key}` | Save site, divisions, services, portfolio or manifesto content        |
| `POST`              | `/api/uploads`             | Upload an image or video (multipart field name: `file`, max 100 MB) |
| `GET`               | `/uploads/{filename}`      | Serve an uploaded media file                                          |

Content changes require an admin or manager token. Uploads require an authenticated account. The API enforces the user-role rules independently of the frontend.

## 10. Build commands

Build the frontend:

```bash
cd frontend
npm run build
npm run preview
```

Build the backend:

```bash
cd backend
go build -o aurvee-api .
```

The frontend output is `frontend/dist/`. The API executable is written to `backend/aurvee-api` and is excluded from Git.

## 11. Deployment overview

Deploy the frontend and API separately:

1. Deploy `frontend/` as the frontend project root. Its Vercel configuration is in `frontend/vercel.json`.
2. Build the frontend with `VITE_API_URL` set to the public API address.
3. Deploy the Go API on a server or container that can connect to MySQL and persist its upload directory.
4. Configure `MYSQL_DSN`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `API_ADDR`, `UPLOAD_DIR`, and `WEB_ORIGIN` in the API host's environment. Add the SMTP settings to send talent registration and approval emails.
5. Use HTTPS for both applications and back up MySQL and uploaded files.

Do not use the example credentials or expose secret environment files in a public repository.

## 12. Troubleshooting

**The website says it cannot connect to the content server**

- Check that the Go API is running on the host in `VITE_API_URL`.
- Open `/api/health` on the API host.
- Make sure `WEB_ORIGIN` exactly matches the frontend origin, including port.

**The API exits with a MySQL connection error**

- Confirm the MySQL service is running.
- Check the username, password, database name, host, and port in `MYSQL_DSN`.
- Confirm the MySQL user has permissions on the `aurvee` database.

**The administrator cannot sign in**

- Confirm `ADMIN_EMAIL` and `ADMIN_PASSWORD` were set before the first API start.
- The bootstrap does not overwrite an existing account. Update the password through a proper account-management procedure if the account already exists.

**Uploaded media is missing after deployment**

- Confirm `UPLOAD_DIR` is persistent and the API process can write to it.
- The local upload directory is not automatically copied between deployment hosts.

## 13. Folder-specific guides

- [Frontend guide](frontend/README.md)
- [Backend guide](backend/README.md)
