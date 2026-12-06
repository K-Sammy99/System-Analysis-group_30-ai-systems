"""Systems catalogue and fictional demo accounts, shared by the SQLite development seed and
database/generate_seed.py (PostgreSQL)."""
from __future__ import annotations

import re
from pathlib import Path

from .security import hash_password

ROOT = Path(__file__).resolve().parents[2]
SYSTEMS_TS = ROOT / "frontend" / "src" / "data" / "systems.ts"
SYS_DIR = ROOT / "frontend" / "src" / "systems"

# Same accounts as frontend/src/core/auth.tsx (all fictional): email, name, role, system, demo role, title
ACCOUNTS = [
    ("admin@group30.demo", "Platform Administrator", "Administrator", None, None, "Administrator"),
    ("lecturer@group30.demo", "Course Lecturer", "Reviewer", None, None, "Reviewer"),
    ("ama.serwaa@patient.demo", "Ama Serwaa", "Member", "01", "patient", "Patient"),
    ("esi.owusu@ridgeview.demo", "Dr. Esi Owusu", "Member", "01", "doctor", "Doctor"),
    ("kojo.asare@ridgeview.demo", "Pharm. Kojo Asare", "Member", "01", "pharmacy", "Pharmacist"),
    ("hospital.admin@ridgeview.demo", "Yaw Boakye", "Member", "01", "admin", "Hospital Administrator"),
]


def systems() -> list[tuple[str, str, str, str, str]]:
    src = SYSTEMS_TS.read_text(encoding="utf-8")
    rows = re.findall(r"num: '(\d\d)', slug: '([^']+)', name: '([^']+)'.*?category: '([^']+)'", src, flags=re.S)
    folders = {p.name[1:3]: p.name.replace("-", "_") for p in SYS_DIR.iterdir() if re.match(r"s\d\d-", p.name)}
    out = [(n, slug, name, cat, folders[n]) for n, slug, name, cat in rows]
    if len(out) != 22 or out[0][0] != "00":
        raise RuntimeError(f"expected Option 1 (00) and 21 systems, found {len(out)}")
    return out


def seed_sqlite(db, settings) -> None:
    """Development only: fill an empty SQLite database with the catalogue and demo accounts."""
    if db.dialect != "sqlite" or db.one("SELECT count(*) AS n FROM core_system")["n"]:
        return
    for row in systems():
        db.execute("INSERT INTO core_system (num, slug, name, category, db_schema) VALUES (?, ?, ?, ?, ?)", row)
    if settings.seed_demo_accounts:
        for email, full, role, sysnum, demo_role, title in ACCOUNTS:
            db.execute(
                "INSERT INTO core_app_user (email, full_name, password_hash, role, system_num, demo_role, title) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (email, full, hash_password(settings.demo_password), role, sysnum, demo_role, title),
            )
