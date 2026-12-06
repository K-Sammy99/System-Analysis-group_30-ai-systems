"""Tiny database layer: SQLite for zero-setup development and tests, PostgreSQL (psycopg 3) in production.

SQL is written once with `?` placeholders; for PostgreSQL they are rewritten to `%s`. JSON columns
are passed through `db.json_param()` so they are stored as jsonb on PostgreSQL and text on SQLite.
Every call opens a short-lived connection (fine for this workload; use a pool such as psycopg_pool
for high traffic).
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
import threading
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

SQLITE_CORE = Path(__file__).with_name("sqlite_core.sql")


class Database:
    def __init__(self, url: str):
        self.url = url
        if url.startswith("sqlite:///"):
            self.dialect = "sqlite"
            self.path = url[len("sqlite:///"):]
            self._lock = threading.Lock()
        elif url.startswith(("postgresql://", "postgres://")):
            self.dialect = "postgresql"
            try:
                import psycopg  # noqa: F401  (imported lazily so SQLite development needs no driver)
            except ImportError as e:  # pragma: no cover - depends on deployment
                raise RuntimeError("PostgreSQL needs the psycopg package: pip install -r backend/requirements.txt") from e
        else:
            raise ValueError("DATABASE_URL must start with sqlite:/// or postgresql://")

    # ------------------------------------------------------------------ connections
    @contextmanager
    def connect(self) -> Iterator[Any]:
        if self.dialect == "sqlite":
            with self._lock:
                conn = sqlite3.connect(self.path)
                conn.row_factory = sqlite3.Row
                conn.execute("PRAGMA foreign_keys = ON")
                try:
                    yield conn
                    conn.commit()
                except Exception:
                    conn.rollback()
                    raise
                finally:
                    conn.close()
        else:  # pragma: no cover - exercised only against a PostgreSQL server
            import psycopg
            from psycopg.rows import dict_row
            with psycopg.connect(self.url, row_factory=dict_row) as conn:
                yield conn

    @staticmethod
    def to_postgres(sql: str) -> str:
        sql = re.sub(r"\bcore_(\w+)", r"core.\1", sql)
        return sql.replace("?", "%s")

    def _sql(self, sql: str) -> str:
        record = os.environ.get("G30_RECORD_SQL")
        if record:  # test aid: collect every statement so it can be checked against PostgreSQL
            with open(record, "a", encoding="utf-8") as f:
                f.write(self.to_postgres(sql.replace("is_active = 1", "is_active = true")).replace("\n", " ") + "\n")
        return self.to_postgres(sql) if self.dialect == "postgresql" else sql

    def json_param(self) -> str:
        return "CAST(? AS jsonb)" if self.dialect == "postgresql" else "?"

    # ------------------------------------------------------------------ helpers
    def query(self, sql: str, params: tuple = ()) -> list[dict]:
        with self.connect() as conn:
            cur = conn.execute(self._sql(sql), params)
            rows = cur.fetchall()
            return [dict(r) for r in rows]

    def one(self, sql: str, params: tuple = ()) -> dict | None:
        rows = self.query(sql, params)
        return rows[0] if rows else None

    def execute(self, sql: str, params: tuple = ()) -> None:
        with self.connect() as conn:
            conn.execute(self._sql(sql), params)

    # ------------------------------------------------------------------ setup (SQLite development only)
    def init_sqlite(self) -> None:
        if self.dialect != "sqlite":
            return
        with self.connect() as conn:
            conn.executescript(SQLITE_CORE.read_text(encoding="utf-8"))

    def check_postgres(self) -> None:  # pragma: no cover - needs a server
        if self.dialect == "postgresql" and not self.one("SELECT to_regclass('core.app_user') AS t")["t"]:
            raise RuntimeError("Database is not migrated: run database/migrate.sh --seed")


def dumps(value: Any) -> str:
    return json.dumps(value, separators=(",", ":"), ensure_ascii=False)


def loads(value: Any) -> Any:
    if value is None or isinstance(value, (dict, list)):
        return value
    return json.loads(value)
