# TrustVault — implementation starter
Python 3.12, Flask, SQLite persistent database, server-side sessions and PDF raster previews. No public storage URLs. PDF only. Owner-only administration; no global admin role. Files are stored as database BLOBs, not encrypted by the app.

## Local run
Create a virtual environment (`python -m venv .venv`), activate it (`source .venv/bin/activate` on Linux/macOS or `.venv\Scripts\Activate.ps1` on Windows), then `pip install -r requirements.txt`.
Set a persistent random audit key: generate one with `python -c "import secrets; print(secrets.token_hex(32))"`. Export `AUDIT_KEY` with that value (PowerShell: `$env:AUDIT_KEY='your-generated-value'`). Never commit it. For local HTTP only, run `python local.py`. Open http://127.0.0.1:5000. Register two accounts, upload a PDF, share by recipient email, test view/download, revoke and retry old URLs. Use separate browser profiles.

## Tests
Run `python -m pytest -v`. Verify the ledger with `flask --app app:create_app verify-audit` using the same database and audit key. Tests are supplied but were not executed in the generation environment because Flask was missing.

## Deployment
Build `docker build -t trustvault .`. Create persistent storage `docker volume create trustvault-data`. Run `docker run -d --name trustvault -p 127.0.0.1:8000:8000 --env-file /secure/path/trustvault.env -v trustvault-data:/data trustvault`. The env file contains AUDIT_KEY=your-generated-value. Put an HTTPS reverse proxy in front of port 8000; secure cookies require HTTPS. On a managed container host use a persistent volume mounted at /data and HTTPS ingress. Do not deploy on ephemeral storage. Back up the database and key separately. No public URL has been created. Shared PHP-only hosting cannot run this container directly.

## Scope and limitations
View events count successful page image deliveries, not viewer shell loads. Successful login, upload, share, revoke, download and delete each write one event. Failed attempts are not logged. Already delivered bytes and in-flight responses cannot be recalled. Preview images can be saved or screenshotted. Audit HMAC detects edits and interior deletions, but not tail truncation without an externally retained head; SQLite triggers are not protection against a privileged database operator. No email verification, rate limiting, malware sandbox, global admin, or storage encryption is implemented. Add these and independently test before public production use. SQLite serializes operations and is intended for a single host. Deleted document audit is retained but currently only accessible through database administration. Do not claim hard-gate compliance before deployed testing.

## Submission
Keep repository private until organizers explicitly permit publication. Commit real work as you make it. Do not distribute this source as a shared candidate submission. Review and extend the code yourself.
