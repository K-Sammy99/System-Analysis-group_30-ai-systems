# Backend

A Starlette API that serves the built frontend and adds server-side sign-in, role checks, saved
demo state, model scoring, an audit log and an optional LLM adapter. Endpoint reference:
[`documentation/API_DOCUMENTATION.md`](../documentation/API_DOCUMENTATION.md).

## Run the whole platform (development)

Requires Python 3.11+ and Node.js 20+.

```bash
cd frontend && npm install && npm run build && cd ..
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m app                                       # http://localhost:8000
```

Development uses SQLite (`backend/group30-dev.sqlite3`, created on first start) and creates the six
fictional demo accounts (password `Demo@2026`). The page detects the API, so sign-in is checked by the
server and each demo shows **Saved to server** when your account may use it.

| Account | Role | Server access |
| --- | --- | --- |
| `admin@group30.demo` | Administrator | Saves state for every system; reads `/api/audit` and `/api/users` |
| `lecturer@group30.demo` | Reviewer | Reads saved state, cannot write |
| `esi.owusu@ridgeview.demo` and the other System 01 accounts | Member | Saves System 01 only; other demos stay in the browser |

## Run with PostgreSQL (production)

```bash
createdb group30
export DATABASE_URL=postgresql://group30:secret@localhost:5432/group30
../database/migrate.sh --seed        # or without --seed, then create real accounts
ENVIRONMENT=production COOKIE_SECURE=1 ALLOWED_ORIGINS=https://your.domain \
  uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers
```

Production refuses SQLite and non-secure cookies, and does not create demo accounts unless
`SEED_DEMO_ACCOUNTS=1`. Put it behind HTTPS (a reverse proxy or a platform such as Render or Fly).
Settings are listed in [`.env.example`](../.env.example).

## Security design

- **Passwords**: scrypt (n=2¹⁴, r=8, p=1, 16-byte random salt); unknown emails take the same time as wrong passwords.
- **Sessions**: 32-byte random token in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production); only its SHA-256 is stored; 8-hour expiry; logout deletes it.
- **CSRF**: every write needs the session's CSRF token in `X-CSRF-Token`; writes from other origins are refused.
- **Roles**: checked on every request (Administrator, Reviewer read-only, Member limited to its own system).
- **Registration**: `POST /api/auth/register` creates a Member for one chosen system (Option 1 or 01–21); password rules, unique email, 5 per network per hour, audited. Turn off with `ALLOW_REGISTRATION=0`.
- **Rate limits**: 5 failed sign-ins per account and IP and 20 per IP in 15 minutes; 5 registrations per IP per hour; model scoring 120/min; LLM 10/min.
- **Headers**: Content-Security-Policy (inline theme script allowed by hash only), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS when secure, `no-store` on API responses; 512 KB request limit.
- **Audit**: sign-ins, failures, lockouts, resets and LLM calls are logged; the audit table is append-only in both databases. Passwords are never logged.
- **LLM**: off unless `LLM_PROVIDER=anthropic` and `LLM_API_KEY` are set; the key stays on the server, the client can only choose from fixed tasks, input is capped at 8,000 characters.

## Tests

```bash
cd backend
python -m unittest discover -s tests -v                      # 17 API tests over real HTTP (SQLite)
G30_RECORD_SQL=/tmp/api.sql python -m unittest discover -s tests
python tests/check_postgres_sql.py /tmp/api.sql "$DATABASE_URL"   # every API statement PREPAREd on PostgreSQL
```

## Retrain the models

All training data is generated and fictional. Each script prints held-out metrics and writes the JSON
used by both the API and the frontend.

```bash
python -m app.ai_services.hospital.train_noshow   # 01
python -m app.ai_services.train_phase3            # 02–05
python -m app.ai_services.train_phase4            # 06–10
python -m app.ai_services.train_phase5            # 11, 13–15 (12 has no trained model)
python -m app.ai_services.train_phase6            # 16–20
python -m app.ai_services.train_phase7            # 21
```
