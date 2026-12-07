TrustVault

Secure document sharing with server-side access control and a tamper-evident audit trail.

Frontend: React + Vite (client/)
Backend: Node.js + Express 5 (trustvault/server/)
Database: SQLite (better-sqlite3), including sessions and audit log
Files: private on-disk storage, served only through authorized API routes
Threat model: THREATS.md. AI usage log: PROMPTS.md
Run locally

Requires Node 22+.

bash
# backend
cd trustvault/server
npm install
cp .env.example .env     # then fill in real values
npm start                # http://localhost:5000

# frontend (separate terminal)
cd client
npm install
npm run dev              # http://localhost:5173 (proxies /api to :5000)
Environment variables
Name	Purpose
SESSION_SECRET	Signs session cookies (64 random hex chars)
AUDIT_KEY	HMAC key for the audit hash chain (different random value)
NODE_ENV	production enables secure cookies
DATA_DIR	Folder for trustvault.db and uploads/ (use the persistent disk path in production)
PORT	Optional, default 5000

Generate a secret: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Make a user admin: node make-admin.js user@example.com

Tests
bash
cd trustvault/server
npm test

Tests start a real server on port 5055 with a temporary database, so your dev data is untouched.

Gate	Requirement	Covered by
G1	No unauthorized access	unauthenticated rejected, no-share user gets 404/403, CSRF blocked, non-PDF rejected, session persistence
G2	Immediate revocation	revoke removes preview/download access at once
G3	View vs download	view share cannot download; upgrade allows it
G4	Owner-only actions	non-owner cannot share/delete; admin override works
G5	Tamper-evident audit	append-only triggers, hash chain valid, tamper detected, login/logout/view audited
Production build and deploy

The Express server also serves the built frontend, so one service hosts everything (same origin, no CORS).

Render (Web Service, paid plan with a disk):

Build: cd client && npm ci && npm run build && cd ../trustvault/server && npm ci
Start: cd trustvault/server && node index.js
Disk: mount at /var/data
Env: NODE_VERSION=22, NODE_ENV=production, DATA_DIR=/var/data, plus fresh SESSION_SECRET and AUDIT_KEY

SQLite needs a persistent disk, otherwise data resets on every deploy.

Security notes
Authorization is checked on the server for every document request; there are no public file URLs.
The audit chain is tamper-evident, not tamper-proof against someone holding both the database and AUDIT_KEY. See THREATS.md.
tamper.js is a demo/test helper that disables the audit triggers on purpose. Never run it in production.
Status

Implemented: auth, documents, sharing, audit and verification, security events, profile, security settings. Not yet implemented: session list/revoke, admin dashboard endpoints, reports.