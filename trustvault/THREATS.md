# Threat model
| Threat | Control | Evidence / planned test |
|---|---|---|
| IDOR | Central document() checks owner or live grant | test_gates: unrelated user requests all routes |
| Stale links | Fresh database check on every preview/download | test_gates: reuse URLs after revoke |
| Permission escalation | Original bytes only on download route | test_gates: view grant denied download |
| Unauthorized mutation | Owner check before share/revoke/delete | test_gates: recipient attempts mutations |
| Audit alteration | SQLite update/delete triggers; HMAC chain | test_gates: direct update/delete refused and verifier succeeds |
| SQL injection | Parameterized queries | Additional adversarial inputs needed |
| CSRF | Session-bound token, SameSite cookies | Additional cross-origin and missing-token tests needed |
| Session theft | Random hashed session tokens, HttpOnly and Secure cookies | HTTPS deployment verification needed |
| Audit truncation | No app deletion endpoint; external checkpoint not implemented | Add external checkpoint and truncation test |
| Malicious PDF / denial of service | Size and page limits, rasterization | Sandbox renderer and rate limits still needed |

Tests listed as supplied are not confirmed passing. Threat boundary: ordinary authenticated users, not privileged host operators. Revocation applies to new authorization decisions, not previously delivered bytes.
