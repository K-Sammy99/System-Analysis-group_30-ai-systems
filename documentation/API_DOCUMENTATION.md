# API documentation

Base path `/api`. JSON in and out. Errors are `{"error": "message"}` with the status codes below.
Sign-in sets an `HttpOnly` session cookie; send it back (browsers do this automatically) and, for
every `POST`, `PUT` or `DELETE`, the `X-CSRF-Token` header returned by sign-in or `/api/auth/me`.

| Status | Meaning |
| --- | --- |
| 400 | Malformed request (bad JSON, invalid email, wrong shape) |
| 401 | Not signed in, or email/password incorrect |
| 403 | Role not allowed, missing/invalid CSRF token, or cross-site request |
| 404 | Unknown system, model or path |
| 413 | Body over 512 KB |
| 422 | Valid JSON but invalid values (e.g. missing model features) |
| 429 | Rate limited (`Retry-After` header gives seconds) |
| 503 | Optional LLM adapter not configured |

## Public

### `GET /api/health`
`{"status": "ok", "version": "1.0.0", "database": "sqlite" | "postgresql", "models": 24, "llm": false}`

### `GET /api/systems` · `GET /api/systems/{num}`
Option 1 (`num` "00", the AI-Powered Online Marketplace) and the 21 systems: `num`, `slug`, `name`, `category`, `db_schema` (PostgreSQL schema holding that system's tables).

### `GET /api/models`
Catalogue of the 24 trained models: `id`, `name`, `algorithm`, `kind` (`regression` | `classifier`), `features`, held-out `metrics`, `unit`, `threshold`.

## Authentication

### `POST /api/auth/login`
```json
{ "email": "esi.owusu@ridgeview.demo", "password": "Demo@2026" }
```
`200` → `{"user": {"id", "email", "name", "role", "system", "demoRole", "title"}, "csrfToken": "…"}` and the session cookie.
`401` uses the same message for unknown emails and wrong passwords. Five failures for one account from one IP (or 20 from one IP) in 15 minutes give `429`.

### `POST /api/auth/register`
```json
{ "name": "Esi Badu", "email": "esi.badu@example.test", "password": "GreenMango2026", "system": "19" }
```
Creates a **Member** account for one system (`"00"` = Option 1, `"01"`–`"21"`) and signs it in: `201` with the same body as sign-in and the session cookie.
Rules: name of letters, spaces, apostrophes and hyphens; valid email; password of 10+ characters with letters and numbers that does not contain the email name. `422` explains a broken rule, `409` if the email exists (any letter case), `400` if already signed in, `429` after 5 registrations from one network in an hour, `403` if `ALLOW_REGISTRATION=0`. Passwords are stored as scrypt hashes; registrations are audited.

### `GET /api/auth/me`
`{"user": {...}, "csrfToken": "…"}` or `{"user": null}`. Use this after a page reload to recover the CSRF token.

### `POST /api/auth/logout`
Deletes the server session and clears the cookie.

## Signed in

### `GET | PUT | DELETE /api/demo-state/{num}`
Each user's saved state for a system demo (the JSON the browser keeps).
- `GET` → `{"state": {...} | null, "updatedAt": "…"}`
- `PUT` with `{"state": {...}}` → `{"ok": true, "bytes": n}`
- `DELETE` → removes the saved state (demo reset)

Systems are `00` (Option 1) to `21`. Access: **Administrator** any system; **Reviewer** read only; **Member** only the system on their account.

### `POST /api/models/{id}/predict`
```json
{ "features": { "days_since_policy_start": 12, "claim_to_value_ratio": 0.42, "prior_claims_2y": 1,
                "days_to_report": 9, "night_incident": 1, "police_report": 0 } }
```
Classifier → `{"probability": 0.70, "threshold": 0.3, "flagged": true, "contributions": [...]}`.
Regression → `{"prediction": 54.2, "low": …, "high": …, "unit": "…", "contributions": [...]}` (80% range).
Every listed feature is required, numbers only; unknown features are refused (`422`). Results match the browser exactly (tested on 120 random inputs).

### `POST /api/llm`  (Administrator, Member)
```json
{ "task": "plain_language_summary" | "tutor_rephrase" | "course_outline_polish" | "shop_assistant", "text": "…" }
```
Only when `LLM_PROVIDER` and `LLM_API_KEY` are set; otherwise `503` and the platform keeps its rule-based output. The system prompt is fixed per task; text is capped at 8,000 characters; calls are audited.

## Administrator

### `GET /api/audit?limit=50`
Newest entries first (max 200): `audit_id`, `at`, `action`, `detail`, `ip`, `email`.

### `GET /api/users`
Accounts without password hashes.

## Example (curl)

```bash
curl -c jar -H 'content-type: application/json' -d '{"email":"admin@group30.demo","password":"Demo@2026"}' localhost:8000/api/auth/login
CSRF=$(curl -s -b jar localhost:8000/api/auth/me | python -c 'import json,sys;print(json.load(sys.stdin)["csrfToken"])')
curl -b jar -X PUT -H "x-csrf-token: $CSRF" -H 'content-type: application/json' -d '{"state":{"audit":[]}}' localhost:8000/api/demo-state/12
```
