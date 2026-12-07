TrustVault Threat Model

Stack actually implemented: Node.js + Express 5, SQLite (better-sqlite3), express-session with a SQLite session store, private on-disk file storage, HMAC-SHA256 audit hash chain.

Trust assumptions
The server process and its .env secrets (SESSION_SECRET, AUDIT_KEY) are trusted.
Files live only in a server-side directory, never behind a public URL.
The audit chain is tamper-evident, not tamper-proof. Someone with full database write access AND the AUDIT_KEY could rewrite history and recompute every hash. Mitigation: keep AUDIT_KEY out of the database host, and periodically save the chain head hash (shown on the Audit Verification page) somewhere independent.
Threats and mitigations
#	Threat	Gate	Mitigation	Evidence (test)
1	Unauthenticated access to APIs	G1	requireAuth on every protected route; identity comes from the server session, never from client-sent IDs	unauthenticated requests are rejected
2	IDOR: guessing another user's document ID	G1	Documents use random UUIDs; every request goes through getAccess (owner or active share); unauthorized access returns 404 and logs a security event	user with no share cannot open, preview or download
3	Viewer downloads when only VIEW granted	G3	Download route requires permission === 'download'; preview is rendered server-side as PNG pages	view share allows preview but not download
4	Revoked user keeps access	G2	Permission is re-read from the database on every request; no signed URLs, no caching of decisions	revoke removes access (old ID returns 404/403)
5	Non-owner shares, revokes or deletes	G4	Manage routes use getManageAccess (owner or admin only)	non-owner cannot manage shares; normal user cannot delete
6	CSRF on state-changing requests	G1	Per-session CSRF token required in X-CSRF-Token header; cookie is HttpOnly + SameSite=Lax	state-changing request without CSRF token is blocked
7	Session loss on restart / session fixation	-	Sessions stored in SQLite; session ID regenerated on login	session survives a server restart
8	Audit log edited or deleted	G5	SQLite triggers abort UPDATE/DELETE on audit_log	audit_log rows cannot be updated or deleted
9	Audit entry silently altered	G5	Each row: HMAC-SHA256 over canonical fields + previous hash; verify endpoint recomputes the whole chain	tampering is detected, restoring is valid again
10	Missing audit events / duplicate view spam	G5	Login success/failure, logout, upload, share, permission change, revoke, view (once per 10 min per user per document), download, denied download, delete are logged	opening many pages logs exactly one view entry; login/logout audited
11	Malicious upload (non-PDF, huge file)	G1	Extension + %PDF- magic bytes + pdf-lib parse; 12 MB and 100 page limits	upload rejects non-PDF files
12	Password theft from database	-	Passwords hashed (see password.js), min length 12; hashes never returned by the API	-
13	Brute-force login	-	Failed logins create security events. Rate limiting: planned (Step 8).	-
Known limitations (honest)
In-flight transfers: a download or preview already streaming when access is revoked will finish. The next request fails immediately.
Authorized viewers can screenshot or copy what they can see. The viewer only limits delivery of the original file, not what a person sees.
Trigger bypass: anyone with direct database file access can drop the triggers (the demo tamper.js does this on purpose). That is why the hash chain exists as a second layer. tamper.js and reset-audit.js are dev-only and must not be deployed.
SQLite on a single node: no multi-instance scaling; deployment needs a persistent disk.
Admin override: admins can share, revoke and delete any document, but are not granted view or download access to content. All admin actions are audited with the admin as actor.
Not yet implemented

Helmet headers, login rate limiting, session list/revoke endpoints, admin dashboard endpoints, security reports.