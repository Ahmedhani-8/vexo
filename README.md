# Vexo

Vexo is a SaaS QR ordering platform for restaurants and cafes.

## Status

- **Feature completeness**: Functionally complete MVP
- **Production readiness**: Release candidate; deploy only after setting real production secrets and payment credentials
- **Payments**: Mock only (provider interface ready for Stripe, PayPal, Jawwal Pay)
- **Automated tests**: Laravel 276 passed, customer app 63 passed, management app 90 passed
- **Payments**: The default local mock provider is for testing; configure and verify a real provider before accepting online payments

## Production deployment

The application is intended to be deployed with the Laravel API behind HTTPS and
the two Vite applications built as static files. Do not copy `.env.example`
unchanged and do not use the development BAT launchers in production.

1. Provision PHP 8.2+, MySQL/MariaDB, a web server, and a queue worker.
2. Set a real `APP_KEY`, `APP_URL`, `CUSTOMER_APP_URL`, database credentials,
   SMTP credentials, and a long random `PAYMENT_WEBHOOK_SECRET`.
3. Run `composer install --no-dev --optimize-autoloader`.
4. Run `php artisan migrate --force`, `php artisan storage:link`, and
   `php artisan optimize`.
5. Build each frontend with `npm ci && npm run build`, then serve its `dist`
   directory through HTTPS.
6. Run `php artisan queue:work --tries=3` and `php artisan schedule:work`.
7. Monitor `/api/v1/health`, Laravel logs, queue failures, and database backups.

Never enable `APP_DEBUG` or keep the demo credentials in production.

## Quick Start

### Start all servers

Double-click **`start-vexo.bat`** in the project root.

This opens 3 terminal windows:

| Window | Service | URL |
|--------|---------|-----|
| VEXO Backend | Laravel API | http://127.0.0.1:8000 |
| VEXO Customer App | Customer ordering | http://localhost:5173 |
| VEXO Super Admin | Admin + Owner dashboard | http://localhost:5175 |

### Stop all servers

Double-click **`stop-vexo.bat`** in the project root.

This kills all VEXO processes and frees the ports.

### Test credentials

| Account | Email | Password | Role |
|---------|-------|----------|------|
| Super Admin | admin@tablio.test | password | super-admin |
| Restaurant Owner | owner@tablio.test | password | restaurant-owner |

#### Other emails

| Email | Type | Notes |
|-------|------|-------|
| info@bellacucina.test | Restaurant contact | Bella Cucina restaurant email |
| support@vexo.com | Platform setting | Platform support email (configurable in Settings) |

## Development

### Services

- **Backend**: Laravel 12, PHP 8.2, Sanctum auth, Spatie Permission, SQLite
- **Customer App**: React 19, Vite 5, React Router 6, TailwindCSS 3
- **Super Admin + Owner Dashboard**: React 19, Vite 8, TS 6, React Router 7, TanStack Query, Zustand, Recharts, TailwindCSS 4

### Running individual services

```bash
# Backend
php artisan serve --host=127.0.0.1 --port=8000

# Customer App
cd customer-app && npm run dev

# Super Admin + Owner Dashboard
cd super-admin && npm run dev
```

### Testing

```bash
# Backend API tests
php scripts/e2e-api-test.php

# Frontend TypeScript checks
cd customer-app && npx tsc --noEmit
cd super-admin && npx tsc --noEmit

# Frontend builds
cd customer-app && npm run build
cd super-admin && npm run build
```

## Project Structure

```
Vexo/
  app/                  # Laravel backend
  customer-app/         # Customer QR ordering app (port 5173)
  super-admin/          # Admin + Owner dashboard (port 5175)
  database/             # Migrations, seeders, SQLite
  routes/               # API and web routes
  start-vexo.bat        # One-click startup
  stop-vexo.bat         # One-click shutdown
```
