# Centry Pass

Developed by: Yuvarani V.
Internship Organization: Skriptx

Centry Pass is a full-stack web application developed during my internship at Skriptx. It is designed to streamline campus visitor management through digital registration, QR-based visitor passes, host verification, and security operations.


<img width="1672" height="941" alt="image" src="https://github.com/user-attachments/assets/33d1c7d9-8713-4fa3-9fa9-d8af5f8a7989" />


### Centralized Visitor Management System

A Full-Stack Web Application for Campus Visitor Management.

🌐 **Live Website:** https://centrypass.42web.io/

💻 **GitHub Repository:** https://github.com/Yuvarani04/Centy-Pass

--------

The repository contains:

- `centry-pass-app/`: React 19, TypeScript, React Router, Vite, and Tailwind CSS frontend.
- `centry-pass-api/`: PHP, Slim 4, and Medoo REST API.
- `centry-pass-api/migrations/`: forward SQL migrations.
- `centry-*.sql`: database snapshots created for backup/recovery and migration work.

## Features

### Visitor and host workflow

- Register visitors and assign a Person to Meet.
- Generate and scan QR-based visitor passes.
- Confirm arrival using the assigned host's 4-digit PIN.
- Confirm arrival alternatively by active employee/staff credentials.
- Update confirmed arrivals to `Arrival Confirmed`.
- Track visitor activity and check-out.

### Security workflow

- Sign in as a security or administrator account.
- View and manage security-side visitor records.
- Monitor arrival and check-in status.
- Check visitors out.

### Administration

- View dashboards and reports.
- Manage visitors and employees.
- Manage host verification PINs.
- Manage security users and account status.



## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, React Router 8, TypeScript, Vite 8 |
| Styling | Tailwind CSS 4 |
| Backend | PHP 8+, Slim 4 |
| Database access | Medoo 2 |
| Database | MySQL/MariaDB |
| Authentication | Session bearer tokens stored in `auth_tokens` |

## Repository structure

```text
Centry Pass/
├── centry-pass-app/
│   ├── app/
│   │   ├── components/
│   │   ├── context/
│   │   ├── data/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.css
│   │   ├── root.tsx
│   │   └── routes.ts
│   ├── public/
│   ├── package.json
│   └── Dockerfile
├── centry-pass-api/
│   ├── migrations/
│   ├── public/
│   ├── src/
│   │   ├── Routes/
│   │   └── Helpers.php
│   ├── vendor/
│   └── composer.json
└── README.md
```

## Prerequisites

- Node.js 20+ (Node.js 24 is used by the frontend Dockerfile).
- npm.
- PHP 8.1+.
- Composer.
- MySQL or MariaDB.
- PHP PDO MySQL extension.
- A modern browser.

Check installations with:

```powershell
node --version
npm --version
php --version
composer --version
```

## Database setup

The repository includes database snapshots with `centry-*.sql` names and reviewed forward migrations. For an existing database, use the backup/snapshot appropriate for the system and environment, then apply only the migrations needed for its current schema. Do not blindly import multiple snapshots or migrations over a populated database.

For a fresh/recovery setup:

1. Create a database, for example `centry`.
2. Import the appropriate baseline snapshot from the repository root using MySQL Workbench, phpMyAdmin, or a MySQL client.
3. Review and apply the required forward migrations from `centry-pass-api/migrations/` in timestamp order.
4. Confirm the required tables exist:
   - `users`
   - `auth_tokens`
   - `employees`
   - `visitors`

Example with MySQL CLI:

```powershell
mysql -u root -p -e "CREATE DATABASE centry CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;"
mysql -u root -p centry < ".\centry-before-single-active-security-2026-12-18-124511.sql"
```

Migration notes:

- `2026-12-16-normalize-visitor-statuses.sql` normalizes known visitor statuses.
- `2026-12-18-auth-tokens.sql` creates `auth_tokens`; run it only when the `users` table and required foreign key already exist.
- `2026-12-18-consolidate-security-users.sql` is a manual forward migration and includes preflight checks.
- `2026-12-18-single-active-security.sql` is a manual reconciliation migration for one active security account.
- Security account data is managed in `users`; do not apply legacy scripts that create or populate `security_users`.

## Backend setup

From the repository root:

```powershell
cd .\centry-pass-api
composer install
```

The API database connection is configured in `centry-pass-api/public/index.php` using environment variables:

| Variable | Default |
| --- | --- |
| `DB_HOST` | `127.0.0.1` |
| `DB_NAME` | `centry` |
| `DB_USER` | `root` |
| `DB_PASS` | empty |

Set variables for PowerShell and start the API on port `8000`:

```powershell
$env:DB_HOST = "127.0.0.1"
$env:DB_NAME = "centry"
$env:DB_USER = "root"
$env:DB_PASS = ""

php -S 0.0.0.0:8000 -t public
```

The API root should respond at `http://localhost:8000/`; expected output is `Hello, World!`.

To make the API accessible from another device on the LAN, keep `0.0.0.0:8000` and allow inbound TCP port `8000` through the Windows firewall. The frontend derives the API base URL from the browser/phone host and uses port `8000`.

## Frontend setup

From the repository root:

```powershell
cd .\centry-pass-app
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

Open `http://localhost:5173`.

For QR codes and links opened on another device, create `centry-pass-app/.env.local`:

```env
VITE_PUBLIC_APP_URL=http://<computer-ip>:5173
```

For example:

```env
VITE_PUBLIC_APP_URL=http://192.168.1.20:5173
```

Find the computer's LAN IPv4 address with `ipconfig`, and replace `<computer-ip>` with that address. Restart Vite after changing `.env.local`. The app, API, and phone must be on a network that permits communication.

## API overview

All application routes are grouped under `/api`.

### Public routes

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/sign-in` | Sign in and receive a bearer token |
| POST | `/api/logout` | Revoke a bearer token |
| GET | `/api/me` | Retrieve the authenticated user |
| POST | `/api/visitors` | Register a visitor |
| GET | `/api/visitors/lookup` | Look up a visitor pass |
| POST | `/api/visitors/confirm-arrival` | Confirm host or staff arrival verification |

### Authenticated routes

| Method/area | Purpose |
| --- | --- |
| `/api/visitors` | Visitor listing and operations |
| `/api/employees` | Employee listing and employee administration |
| `/api/security-users` | Security-user administration |

Protected routes require:

```text
Authorization: Bearer <token>
```

Employee creation/status changes and security-user administration are administrator-only. General protected operations allow `admin` and `security` roles according to the route authorization rules in `public/index.php`.

## Host arrival confirmation

The confirmation request contains the visitor QR token/ref, the selected mode, PIN, and optional staff Employee ID.

- **Host mode:** verifies the 4-digit PIN against the employee record named as the visitor's assigned Person to Meet.
- **Alternate staff mode:** verifies the supplied Employee ID and PIN against an active employee/staff record.
- A valid credential sets the visitor status to `Arrival Confirmed` and records `confirmedBy`.
- Invalid or inactive credentials return an appropriate error.

Legacy plaintext 4-digit employee PIN rows are supported for existing deployments, while newly-created/updated PINs use password hashes.

## Frontend routes

| Route | Purpose |
| --- | --- |
| `/` | Visitor registration |
| `/registration-success` | Successful registration summary |
| `/visitor-pass` | Visitor pass view |
| `/confirm-arrival` | Host/staff QR arrival confirmation |
| `/sign-in` | Security/administrator sign-in |
| `/security-dashboard` | Security dashboard |
| `/security-visitors` | Security visitor operations |
| `/admin-dashboard` | Administrator dashboard |
| `/admin-visitors` | Administrator visitor records |
| `/admin-employees` | Employee/host management |
| `/admin-security-users` | Security-user management |
| `/admin-reports` | Reports |

## Verification and build

Frontend:

```powershell
cd .\centry-pass-app
npm run typecheck
npm run build
```

Backend syntax:

```powershell
cd .\centry-pass-api
php -l public\index.php
php -l src\Helpers.php
Get-ChildItem src\Routes\*.php | ForEach-Object { php -l $_.FullName }
```

## Docker

A frontend Dockerfile is included in `centry-pass-app/`. Build and run it from that directory:

```powershell
cd .\centry-pass-app
docker build -t centry-pass-app .
docker run --rm -p 3000:3000 centry-pass-app
```

The Dockerfile runs the built React Router server, and the container port can vary according to the React Router serve configuration. The PHP API and MySQL database are not included in this Dockerfile and must be run separately.

## LAN troubleshooting

- **QR opens only on the computer:** use `VITE_PUBLIC_APP_URL=http://<LAN-IP>:5173`, not `localhost`.
- **App cannot reach API:** confirm port `8000` is running and allowed through the firewall.
- **Phone cannot reach app:** ensure both devices are on the same network and Vite is listening on `0.0.0.0`.
- **Database connection error:** verify `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, and PHP PDO MySQL support.
- **CORS/origin error:** the API permits configured app origins and LAN app origins; if needed, set `APP_ORIGIN` to the frontend origin when starting PHP.
- **Legacy or incompatible SQL:** do not apply all snapshots blindly; compare and migrate one controlled database at a time.

## Security notes

- Change default database credentials and application secrets before production use.
- PINs and passwords should be protected and treated as sensitive credentials.
- Restrict database and API ports appropriately.
- Use HTTPS and trusted reverse-proxy configuration for a production deployment.
- Review the manual SQL migrations and back up the database before applying them.
