"""Group 30 platform API (Starlette).

Run:  cd backend && python -m app            (development: SQLite + demo accounts, http://localhost:8000)
      uvicorn app.main:app --host 0.0.0.0     (production: set ENVIRONMENT=production and a PostgreSQL DATABASE_URL)

The same process serves the built frontend (frontend/dist) so the whole platform runs on one origin.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import re
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from starlette.applications import Starlette
from starlette.exceptions import HTTPException
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from . import llm
from .config import Settings, get_settings
from .db import Database, dumps, loads
from .models import ModelError, ModelRegistry
from .ratelimit import RateLimiter
from .security import dummy_verify, hash_password, new_token, token_hash, verify_password
from .seed import seed_sqlite

VERSION = "1.0.0"
COOKIE = "g30_session"
UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}
EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,120}\.[A-Za-z]{2,}$")


def now() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat(timespec="microseconds")


class ApiError(Exception):
    def __init__(self, status: int, message: str, headers: dict | None = None):
        self.status, self.message, self.headers = status, message, headers or {}


# ---------------------------------------------------------------------------------------------- app state
class State:
    settings: Settings
    db: Database
    models: ModelRegistry
    login_ip = RateLimiter(20, 15 * 60)
    login_account = RateLimiter(5, 15 * 60)
    register_ip = RateLimiter(5, 60 * 60)
    predict_user = RateLimiter(120, 60)
    llm_user = RateLimiter(10, 60)


S = State()


def audit(request: Request | None, user_id: int | None, action: str, detail: dict | None = None) -> None:
    ip = request.client.host if request and request.client else None
    S.db.execute(f"INSERT INTO core_audit_log (user_id, action, detail, ip) VALUES (?, ?, {S.db.json_param()}, ?)", (user_id, action, dumps(detail or {}), ip))


# ---------------------------------------------------------------------------------------------- helpers
async def read_json(request: Request) -> dict:
    body = await request.body()
    if len(body) > S.settings.max_body_bytes:
        raise ApiError(413, "Request body too large")
    if not body:
        raise ApiError(400, "Expected a JSON body")
    try:
        import json
        data = json.loads(body)
    except ValueError:
        raise ApiError(400, "Body is not valid JSON")
    if not isinstance(data, dict):
        raise ApiError(400, "Expected a JSON object")
    return data


def public_user(u: dict) -> dict:
    return {"id": u["user_id"], "email": u["email"], "name": u["full_name"], "role": u["role"], "system": u["system_num"] or "all",
            "demoRole": u["demo_role"], "title": u["title"]}


def current(request: Request) -> dict | None:
    token = request.cookies.get(COOKIE)
    if not token or len(token) > 100:
        return None
    row = S.db.one(
        "SELECT s.csrf_token, s.expires_at, u.* FROM core_session s JOIN core_app_user u ON u.user_id = s.user_id "
        "WHERE s.token_hash = ? AND s.expires_at > ? AND u.is_active = " + ("true" if S.db.dialect == "postgresql" else "1"),
        (token_hash(token), iso(now())),
    )
    return row


def require(request: Request, *roles: str) -> dict:
    u = request.state.user
    if u is None:
        raise ApiError(401, "Sign in required")
    if roles and u["role"] not in roles:
        raise ApiError(403, "Your role does not allow this action")
    return u


def check_system(num: str) -> str:
    if not re.fullmatch(r"\d\d", num) or not (0 <= int(num) <= 21):  # 00 = Option 1 (Online Marketplace)
        raise ApiError(404, "Unknown system")
    return num


# ---------------------------------------------------------------------------------------------- routes
async def health(request: Request):
    S.db.one("SELECT 1 AS ok")
    return JSONResponse({"status": "ok", "version": VERSION, "database": S.db.dialect, "models": len(S.models.models), "llm": llm.enabled(S.settings)})


async def login(request: Request):
    ip = request.client.host if request.client else "?"
    data = await read_json(request)
    email, password = data.get("email"), data.get("password")
    if not isinstance(email, str) or not isinstance(password, str) or not EMAIL_RE.match(email.strip()) or not (1 <= len(password) <= 200):
        raise ApiError(400, "Enter a valid email and password")
    email = email.strip().lower()
    # Only failed attempts count: 5 per account+IP and 20 per IP in 15 minutes.
    wait = max(S.login_ip.retry_after(ip), S.login_account.retry_after(f"{ip}|{email}"))
    if wait:
        audit(request, None, "login_rate_limited", {"email": email})
        raise ApiError(429, "Too many sign-in attempts. Try again later.", {"Retry-After": str(int(wait) + 1)})
    u = S.db.one("SELECT * FROM core_app_user WHERE lower(email) = ?", (email,))
    active = u is not None and bool(u["is_active"])
    if not active:
        dummy_verify(password)  # same work as a real check, so timing does not reveal which emails exist
    if not active or not verify_password(password, u["password_hash"]):
        S.login_ip.hit(ip)
        S.login_account.hit(f"{ip}|{email}")
        audit(request, u["user_id"] if u else None, "login_failed", {"email": email})
        raise ApiError(401, "Email or password is incorrect.")
    S.login_account.reset(f"{ip}|{email}")
    audit(request, u["user_id"], "login", {})
    return start_session(request, u)


def start_session(request: Request, u: dict, status: int = 200) -> JSONResponse:
    ip = request.client.host if request.client else "?"
    token, csrf = new_token(), new_token()
    expires = now() + timedelta(hours=S.settings.session_hours)
    S.db.execute("DELETE FROM core_session WHERE expires_at < ?", (iso(now()),))
    S.db.execute("INSERT INTO core_session (token_hash, user_id, csrf_token, created_at, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)",
                 (token_hash(token), u["user_id"], csrf, iso(now()), iso(expires), ip, (request.headers.get("user-agent") or "")[:200]))
    resp = JSONResponse({"user": public_user(u), "csrfToken": csrf}, status_code=status)
    resp.set_cookie(COOKIE, token, max_age=S.settings.session_hours * 3600, httponly=True, secure=S.settings.cookie_secure, samesite="lax", path="/")
    return resp


NAME_RE = re.compile(r"^[A-Za-zÀ-ÿ' .-]{3,80}$")
COMMON_PASSWORDS = {"password123", "1234567890", "qwerty12345", "password1234", "letmein1234", "welcome1234", "group301234"}


def password_problem(password: str, email: str) -> str | None:
    if not 10 <= len(password) <= 200:
        return "Use a password of at least 10 characters."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        return "Use both letters and numbers in the password."
    parts = [p for p in re.split(r"[._+-]", email.split("@")[0].lower()) if len(p) >= 4] + [email.split("@")[0].lower()]
    if password.lower() in COMMON_PASSWORDS or any(p in password.lower() for p in parts):
        return "That password is too easy to guess."
    return None


async def register(request: Request):
    """Create a Member account for one system (their own demo copy); signs the new user in."""
    if not S.settings.allow_registration:
        raise ApiError(403, "Registration is closed on this server")
    if request.state.user is not None:
        raise ApiError(400, "Sign out before creating a new account")
    ip = request.client.host if request.client else "?"
    wait = S.register_ip.retry_after(ip)
    if wait:
        raise ApiError(429, "Too many new accounts from this network. Try again later.", {"Retry-After": str(int(wait) + 1)})
    data = await read_json(request)
    name, email, password, system = (data.get(k) for k in ("name", "email", "password", "system"))
    if not all(isinstance(v, str) for v in (name, email, password, system)):
        raise ApiError(400, "Name, email, password and system are required")
    name = " ".join(name.split())
    email = email.strip().lower()
    if not NAME_RE.match(name):
        raise ApiError(422, "Enter your name (letters, spaces, apostrophes and hyphens).")
    if not EMAIL_RE.match(email) or len(email) > 160:
        raise ApiError(422, "Enter a valid email address.")
    problem = password_problem(password, email)
    if problem:
        raise ApiError(422, problem)
    num = check_system(system)
    S.register_ip.hit(ip)
    if S.db.one("SELECT 1 AS x FROM core_app_user WHERE lower(email) = ?", (email,)):
        audit(request, None, "register_duplicate", {"email": email})
        raise ApiError(409, "An account with this email already exists. Sign in instead.")
    S.db.execute("INSERT INTO core_app_user (email, full_name, password_hash, role, system_num, demo_role, title) VALUES (?, ?, ?, ?, ?, ?, ?)",
                 (email, name, hash_password(password), "Member", num, None, "Registered member"))
    u = S.db.one("SELECT * FROM core_app_user WHERE lower(email) = ?", (email,))
    audit(request, u["user_id"], "register", {"email": email, "system": num})
    return start_session(request, u, 201)


async def logout(request: Request):
    u = require(request)
    S.db.execute("DELETE FROM core_session WHERE token_hash = ?", (token_hash(request.cookies[COOKIE]),))
    audit(request, u["user_id"], "logout", {})
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(COOKIE, path="/")
    return resp


async def me(request: Request):
    u = request.state.user
    if u is None:
        return JSONResponse({"user": None})
    return JSONResponse({"user": public_user(u), "csrfToken": u["csrf_token"]})


async def list_systems(request: Request):
    rows = S.db.query("SELECT num, slug, name, category, db_schema FROM core_system ORDER BY num")
    return JSONResponse({"systems": rows})


async def get_system(request: Request):
    num = check_system(request.path_params["num"])
    row = S.db.one("SELECT num, slug, name, category, db_schema FROM core_system WHERE num = ?", (num,))
    if not row:
        raise ApiError(404, "Unknown system")
    return JSONResponse(row)


def can_use_system(u: dict, num: str, write: bool) -> None:
    if u["role"] == "Reviewer" and write:
        raise ApiError(403, "Reviewers have read-only access")
    if u["role"] == "Member" and u["system_num"] != num:
        raise ApiError(403, f"Your account belongs to {'Option 1' if u['system_num'] == '00' else 'System ' + u['system_num']}")


async def demo_state(request: Request):
    u = require(request)
    num = check_system(request.path_params["num"])
    write = request.method in UNSAFE
    can_use_system(u, num, write)
    if request.method == "GET":
        row = S.db.one("SELECT state, updated_at FROM core_demo_state WHERE user_id = ? AND system_num = ?", (u["user_id"], num))
        return JSONResponse({"state": loads(row["state"]) if row else None, "updatedAt": str(row["updated_at"]) if row else None})
    if request.method == "DELETE":
        S.db.execute("DELETE FROM core_demo_state WHERE user_id = ? AND system_num = ?", (u["user_id"], num))
        audit(request, u["user_id"], "demo_reset", {"system": num})
        return JSONResponse({"ok": True})
    data = await read_json(request)
    if "state" not in data or not isinstance(data["state"], (dict, list)):
        raise ApiError(400, "Expected {\"state\": {...}}")
    text = dumps(data["state"])
    S.db.execute("DELETE FROM core_demo_state WHERE user_id = ? AND system_num = ?", (u["user_id"], num))
    S.db.execute(f"INSERT INTO core_demo_state (user_id, system_num, state, updated_at) VALUES (?, ?, {S.db.json_param()}, ?)", (u["user_id"], num, text, iso(now())))
    return JSONResponse({"ok": True, "bytes": len(text)})


async def list_models(request: Request):
    return JSONResponse({"models": S.models.catalogue()})


async def predict(request: Request):
    u = require(request)
    if S.predict_user.check(str(u["user_id"])):
        raise ApiError(429, "Too many predictions; slow down")
    data = await read_json(request)
    try:
        out = S.models.predict(request.path_params["model"], data.get("features"))
    except ModelError as e:
        raise ApiError(404 if str(e).startswith("Unknown model") else 422, str(e))
    return JSONResponse(out)


async def llm_complete(request: Request):
    u = require(request, "Administrator", "Member")
    if not llm.enabled(S.settings):
        raise ApiError(503, "The optional LLM adapter is not configured; the platform uses its rule-based output.")
    if S.llm_user.check(str(u["user_id"])):
        raise ApiError(429, "Too many requests")
    data = await read_json(request)
    try:  # pragma: no cover - needs network and a key
        text = llm.complete(S.settings, str(data.get("task", "")), str(data.get("text", "")))
    except ValueError as e:
        raise ApiError(422, str(e))
    except llm.LLMError as e:
        raise ApiError(502, str(e))
    audit(request, u["user_id"], "llm_call", {"task": data.get("task"), "chars": len(str(data.get("text", "")))})
    return JSONResponse({"text": text, "source": "llm", "label": "LLM output, review before use"})


async def audit_log(request: Request):
    require(request, "Administrator")
    try:
        limit = max(1, min(200, int(request.query_params.get("limit", "50"))))
    except ValueError:
        raise ApiError(400, "limit must be a number")
    rows = S.db.query("SELECT a.audit_id, a.at, a.action, a.detail, a.ip, u.email FROM core_audit_log a LEFT JOIN core_app_user u ON u.user_id = a.user_id ORDER BY a.audit_id DESC LIMIT ?", (limit,))
    for r in rows:
        r["detail"] = loads(r["detail"])
        r["at"] = str(r["at"])
    return JSONResponse({"entries": rows})


async def list_users(request: Request):
    require(request, "Administrator")
    rows = S.db.query("SELECT * FROM core_app_user ORDER BY user_id")
    return JSONResponse({"users": [public_user(r) | {"active": bool(r["is_active"])} for r in rows]})


async def index_html(request: Request):
    """The built index.html with a marker telling the page that the API is on this origin."""
    html = (S.settings.frontend_dist / "index.html").read_text(encoding="utf-8")
    html = html.replace("</head>", '  <meta name="g30-api" content="same-origin" />\n</head>', 1)
    return Response(html, media_type="text/html; charset=utf-8", headers={"cache-control": "no-cache"})


async def api_not_found(request: Request):
    raise ApiError(404, "Not found")


# ---------------------------------------------------------------------------------------------- middleware
def _inline_script_hashes(dist) -> list[str]:
    if not dist:
        return []
    html = (dist / "index.html").read_text(encoding="utf-8")
    return ["'sha256-" + base64.b64encode(hashlib.sha256(m.encode()).digest()).decode() + "'" for m in re.findall(r"<script>(.*?)</script>", html, flags=re.S)]


class SecurityMiddleware:
    """Session lookup, CSRF and origin checks, body-size limit and security headers (pure ASGI)."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        request = Request(scope, receive)
        path = scope["path"]
        try:
            length = int(request.headers.get("content-length") or 0)
        except ValueError:
            length = 0
        if length > S.settings.max_body_bytes:
            return await self._error(scope, receive, send, 413, "Request body too large")
        user = current(request) if path.startswith("/api/") else None
        scope.setdefault("state", {})["user"] = user
        if path.startswith("/api/") and scope["method"] in UNSAFE and request.cookies.get(COOKIE):
            origin = request.headers.get("origin")
            host_origin = f"{scope.get('scheme', 'http')}://{request.headers.get('host', '')}"
            if origin and origin != host_origin and origin not in S.settings.allowed_origins:
                return await self._error(scope, receive, send, 403, "Cross-site request blocked")
            if user is not None and path != "/api/auth/login":
                sent = request.headers.get("x-csrf-token", "")
                if not hmac.compare_digest(sent, user["csrf_token"]):
                    return await self._error(scope, receive, send, 403, "Missing or invalid CSRF token")

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                h = list(message.get("headers", []))
                h += [(b"x-content-type-options", b"nosniff"), (b"referrer-policy", b"strict-origin-when-cross-origin"),
                      (b"x-frame-options", b"DENY"), (b"permissions-policy", b"camera=(self), microphone=(), geolocation=()"),
                      (b"content-security-policy", CSP.encode())]
                if path.startswith("/api/"):
                    h.append((b"cache-control", b"no-store"))
                if S.settings.cookie_secure:
                    h.append((b"strict-transport-security", b"max-age=31536000; includeSubDomains"))
                message["headers"] = h
            await send(message)

        await self.app(scope, receive, send_with_headers)

    async def _error(self, scope, receive, send, status, message):
        await JSONResponse({"error": message}, status_code=status)(scope, receive, send)


async def api_error(request: Request, exc: ApiError):
    return JSONResponse({"error": exc.message}, status_code=exc.status, headers=exc.headers)


async def http_error(request: Request, exc: HTTPException):
    if request.url.path.startswith("/api/"):
        return JSONResponse({"error": exc.detail or "Error"}, status_code=exc.status_code)
    return Response(exc.detail or "Not found", status_code=exc.status_code)


async def server_error(request: Request, exc: Exception):
    return JSONResponse({"error": "Internal server error"}, status_code=500)


# ---------------------------------------------------------------------------------------------- assembly
CSP = ""


def create_app(settings: Settings | None = None) -> Starlette:
    global CSP
    S.settings = settings or get_settings()
    S.db = Database(S.settings.database_url)
    S.models = ModelRegistry(S.settings.models_dirs)
    CSP = "; ".join([
        "default-src 'self'", "script-src 'self' " + " ".join(_inline_script_hashes(S.settings.frontend_dist)),
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob:", "worker-src 'self' blob:", "connect-src 'self'", "object-src 'none'",
        "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'",
    ])

    @asynccontextmanager
    async def lifespan(app):
        if S.db.dialect == "sqlite":
            S.db.init_sqlite()
            seed_sqlite(S.db, S.settings)
        else:  # pragma: no cover
            S.db.check_postgres()
        yield

    routes = [
        Route("/api/health", health),
        Route("/api/auth/login", login, methods=["POST"]),
        Route("/api/auth/register", register, methods=["POST"]),
        Route("/api/auth/logout", logout, methods=["POST"]),
        Route("/api/auth/me", me),
        Route("/api/systems", list_systems),
        Route("/api/systems/{num}", get_system),
        Route("/api/demo-state/{num}", demo_state, methods=["GET", "PUT", "DELETE"]),
        Route("/api/models", list_models),
        Route("/api/models/{model}/predict", predict, methods=["POST"]),
        Route("/api/llm", llm_complete, methods=["POST"]),
        Route("/api/audit", audit_log),
        Route("/api/users", list_users),
        Route("/api/{rest:path}", api_not_found, methods=["GET", "POST", "PUT", "PATCH", "DELETE"]),
    ]
    if S.settings.frontend_dist:
        routes += [Route("/", index_html), Route("/index.html", index_html),
                   Mount("/", StaticFiles(directory=S.settings.frontend_dist, html=True), name="frontend")]
    middleware = [
        Middleware(CORSMiddleware, allow_origins=S.settings.allowed_origins, allow_credentials=True,
                   allow_methods=["GET", "POST", "PUT", "DELETE"], allow_headers=["content-type", "x-csrf-token"]),
        Middleware(SecurityMiddleware),
    ]
    return Starlette(routes=routes, middleware=middleware, lifespan=lifespan,
                     exception_handlers={ApiError: api_error, HTTPException: http_error, Exception: server_error},
                     debug=False)


app = create_app()
