PROMPTS.md

AI assistance log for TrustVault. Each entry: what I asked, what I received, what I verified or changed myself. Edit the "My own check" lines so they reflect what you actually did.

Step 1: Secrets to .env
Prompt: Move hardcoded secrets (session secret, audit key) out of the code into environment variables.
Result: dotenv added; audit.js and index.js read process.env.
My own check: Reset the old DB (old audit rows were signed with the old key), re-ran register/upload/verify/login in the browser.
Step 2: Sessions in SQLite
Prompt: Sessions must survive a server restart ("real database, no state reset").
Result: sessionStore.js (custom express-session store), secure cookie in production, IP/user-agent saved.
My own check: Logged in, restarted the server, page still logged in; row visible in sessions table; logout removed the row.
Mistake found: my first DB check query did not load sessionStore.js, so the table did not exist in that script.
Step 3: Append-only audit log
Prompt: Block UPDATE/DELETE on audit_log at database level and keep a tamper demo.
Result: auditTriggers.js, updated tamper.js, check-triggers.js.
My own check: Both statements were blocked; tamper on = BROKEN, off = VALID.
Issue: Verify showed failures because older rows were signed with the old AUDIT_KEY. Fixed with a dev-only reset-audit.js.
Step 4: Admin override
Prompt: Owner or admin can share, revoke and delete.
Result: getManageAccess helper, used by delete and share routes.
Mistake found: pasting the helper inside getAccess broke the file; I repaired it, and found shared users lost access until I restored the share query.
Step 5: Audit fixes
Prompt: Log login success/failure and logout; log one view per document instead of one per page.
Result: actor override in writeAudit, 10-minute view dedupe.
Mistake found: res.json was accidentally removed from login, which made login hang.
Step 6: Backend tests
Prompt: Integration tests for G1 to G5 with three users, run against a temp database.
Result: tests/api.test.js, 15 passing tests.
My own check: ran npm test, all pass; removed empty placeholder test files.
Step 7: Docs
Prompt: Draft THREATS.md matching what is really implemented.
My own check: (fill in) compared each mitigation with the code.
Master prompt (original brief expansion)

Generated an initial project prompt with an AI assistant; the delivered stack differs (SQLite instead of PostgreSQL/Prisma), see THREATS.md.