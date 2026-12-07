# Backend

This folder contains the Go API, MySQL schema, environment template, and Go module files. For the full walkthrough—including MySQL installation, frontend setup, account roles, and deployment—read the [root project guide](../README.md).

## Quick start

1. Start MySQL and create the `aurvee` database and application user as described in the root guide.
2. Copy `.env.example` to `.env` and set the DSN, a 32+ character JWT secret, an administrator email, and an administrator password of at least 12 characters. Configure the SMTP settings to send talent registration and approval emails.
3. Run:

```bash
go mod download
go run .
```

Run these commands from this directory. The API loads `.env` from its current directory, creates its tables, and creates the first admin if that email is not already in the database. There are no seeded site records or demo accounts.

## Files

- `main.go` — HTTP routes, authentication, authorization, SQL access, content persistence, and uploads.
- `schema.sql` — SQL definitions for the database and tables. The API creates the tables automatically at startup.
- `go.mod`, `go.sum` — Go module and locked dependency checksums.
- `.env.example` — configuration template. Keep the real `.env` private.
- `uploads/` — created at runtime; uploaded files are served from `/uploads/`.

## API

The public content keys include `site`, `divisions`, `services`, `portfolio`, `manifesto`, and `blog`. Authenticated admin/manager accounts can update public content. Admins create managers and talent; managers create talent; talent users can update their own profile. Public talent responses include public profile details and measurements, while email and WhatsApp remain available only to signed-in admins and managers.

Public talent applications stay inactive until an admin or manager approves them in the Talent workspace. Client inquiries and talent bookings are saved to the Inquiries tab. SMTP uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM`; without SMTP settings, applications are saved but the email messages cannot be sent.

WhatsApp updates are optional and only sent when a talent checks the WhatsApp updates box during registration. Configure `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN`, then create and approve the `talent_registration_received` and `talent_account_approved` templates in WhatsApp Business Manager. The registration template must accept the talent name and review period as body parameters; the approval template must accept the talent name. Set the template language with `WHATSAPP_TEMPLATE_LANGUAGE` if it differs from `en_US`.

New talent and manager accounts require a password change at first sign-in. Admins can reset manager and talent passwords; managers can reset talent passwords. Reset temporary passwords are accepted only to reach the required password-change step. The API adds the `must_change_password` column to existing databases at startup.

The API listens at `:8080` by default. `WEB_ORIGIN` controls the allowed browser origin. See the root guide for the complete route table and troubleshooting steps.
