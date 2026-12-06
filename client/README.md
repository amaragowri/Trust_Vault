# TrustVault Frontend (`client/`)

Enterprise document security, access control, and immutable audit dashboard built with React, TypeScript, Vite, and Tailwind CSS.

## Tech Stack

- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS (dark navy/slate default + light theme switcher)
- **Routing:** React Router DOM v7
- **Server State:** TanStack Query v5
- **Forms & Validation:** React Hook Form + Zod
- **Icons & Charts:** Lucide React + Recharts
- **Testing:** Vitest + React Testing Library

## Quick Start

```bash
cd client
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Run tests:

```bash
npm test
```

## Environment Variables

- `VITE_API_BASE_URL` (optional, defaults to `/api`; Vite proxies `/api` to `http://localhost:5000` in development).

## REST API Contract

All requests use `credentials: 'include'` for HttpOnly session cookies and attach `X-CSRF-Token` on state-changing requests when provided by `/api/auth/me`, `/api/auth/login`, or `/api/auth/register`.

| Domain | Method & Path | Purpose |
| --- | --- | --- |
| Auth | `GET /api/auth/me` | Get active user session & CSRF token |
| Auth | `POST /api/auth/login` | Authenticate with email & password |
| Auth | `POST /api/auth/register` | Create user account (12+ char password) |
| Auth | `POST /api/auth/logout` | Terminate current server-side session |
| Users | `GET /api/users/lookup?email=...` | Verify recipient email before sharing |
| Dashboard | `GET /api/dashboard` | Fetch user dashboard metrics & chart series |
| Documents | `GET /api/documents` | List owned documents (search, sort, paginate) |
| Documents | `GET /api/documents/shared` | List documents shared with current user |
| Documents | `POST /api/documents/upload` | Multipart PDF upload (<= 12 MB, <= 100 pages) |
| Documents | `GET /api/documents/:id` | Document metadata, shares, and recent audit |
| Documents | `DELETE /api/documents/:id` | Delete document and revoke shares |
| Documents | `GET /api/documents/:id/preview/:page` | Protected PNG page preview |
| Documents | `GET /api/documents/:id/download` | Protected PDF download (`download` permission) |
| Sharing | `GET /api/documents/:id/shares` | List active shares for a document |
| Sharing | `POST /api/documents/:id/shares` | Grant `view` or `download` access |
| Sharing | `PATCH /api/documents/:id/shares/:email` | Update recipient permission |
| Sharing | `DELETE /api/documents/:id/shares/:email` | Revoke recipient access |
| Sharing | `GET /api/permissions` | List all permission grants across documents |
| Audit | `GET /api/audit` | Read-only immutable audit log with filters |
| Audit | `GET /api/audit/verify` | Latest HMAC-SHA256 hash chain status |
| Audit | `POST /api/audit/verify` | Trigger hash chain verification |
| Security | `GET /api/security/events` | List security events & violations |
| Sessions | `GET /api/sessions` | List authenticated sessions |
| Sessions | `POST /api/sessions/revoke-others` | Revoke other active sessions |
| Profile | `GET /api/profile` / `PATCH /api/profile` | View or update profile |
| Settings | `POST /api/security/password` | Change account password |
| Settings | `GET /api/security/settings` / `PATCH` | Security notification & timeout settings |
| Admin | `GET /api/admin/stats` | Admin system statistics |
| Admin | `GET /api/admin/users` | Paginated user management list |
| Admin | `PATCH /api/admin/users/:id/status` | Activate or deactivate user account |
| Reports | `GET /api/reports/security` | Security & audit summary for CSV export |

## Security Notes

- Frontend route guards (`ProtectedRoute`, `AdminRoute`) are for UX only; backend authorization must enforce every check.
- Passwords are never stored in `localStorage` or `sessionStorage`.
- PDF upload restrictions (`.pdf`, max 12 MB, max 100 pages) match the existing TrustVault backend constraints.
