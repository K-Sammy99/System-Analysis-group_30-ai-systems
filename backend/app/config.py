"""Settings from environment variables (optionally loaded from a .env file in the project root).

Production refuses SQLite and insecure cookies. Sessions use random server-side tokens, so no signing
secret is needed; the LLM key is only read on the server.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def _load_dotenv() -> None:
    env = ROOT / ".env"
    if not env.is_file():
        return
    for raw in env.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


@dataclass
class Settings:
    database_url: str
    environment: str
    session_hours: int
    cookie_secure: bool
    allowed_origins: list[str]
    seed_demo_accounts: bool
    allow_registration: bool
    demo_password: str
    llm_provider: str
    llm_api_key: str
    llm_model: str
    frontend_dist: Path | None
    max_body_bytes: int = 512 * 1024
    models_dirs: list[Path] = field(default_factory=list)

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


def get_settings() -> Settings:
    _load_dotenv()
    env = os.environ.get("ENVIRONMENT", "development").lower()
    dist = os.environ.get("FRONTEND_DIST", str(ROOT / "frontend" / "dist"))
    s = Settings(
        database_url=os.environ.get("DATABASE_URL", f"sqlite:///{ROOT / 'backend' / 'group30-dev.sqlite3'}"),
        environment=env,
        session_hours=int(os.environ.get("SESSION_HOURS", "8")),
        cookie_secure=os.environ.get("COOKIE_SECURE", "1" if env == "production" else "0") == "1",
        allowed_origins=[o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:8000").split(",") if o.strip()],
        seed_demo_accounts=os.environ.get("SEED_DEMO_ACCOUNTS", "0" if env == "production" else "1") == "1",
        allow_registration=os.environ.get("ALLOW_REGISTRATION", "1") == "1",
        demo_password=os.environ.get("DEMO_PASSWORD", "Demo@2026"),
        llm_provider=os.environ.get("LLM_PROVIDER", "").strip().lower(),
        llm_api_key=os.environ.get("LLM_API_KEY", "").strip(),
        llm_model=os.environ.get("LLM_MODEL", "").strip(),
        frontend_dist=Path(dist) if dist and Path(dist, "index.html").is_file() else None,
        models_dirs=[ROOT / "backend" / "app" / "ai_services" / "models", ROOT / "backend" / "app" / "ai_services" / "hospital"],
    )
    if s.is_production:
        if s.database_url.startswith("sqlite"):
            raise RuntimeError("Production requires a PostgreSQL DATABASE_URL")
        if not s.cookie_secure:
            raise RuntimeError("Production requires COOKIE_SECURE=1 (HTTPS)")
    return s
