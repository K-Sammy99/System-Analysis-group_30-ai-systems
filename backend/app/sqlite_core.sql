-- SQLite mirror of database/migrations/001_core.sql for zero-setup development and tests.
-- Table core.x in PostgreSQL is core_x here; backend/app/db.py rewrites the names.
CREATE TABLE IF NOT EXISTS core_system (
  num TEXT PRIMARY KEY CHECK (length(num) = 2),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  db_schema TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS core_app_user (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL CHECK (password_hash LIKE 'scrypt$%'),
  role TEXT NOT NULL CHECK (role IN ('Administrator', 'Reviewer', 'Member')),
  system_num TEXT REFERENCES core_system (num),
  demo_role TEXT,
  title TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_app_user_email ON core_app_user (lower(email));
CREATE TABLE IF NOT EXISTS core_session (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES core_app_user (user_id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT
);
CREATE TABLE IF NOT EXISTS core_demo_state (
  user_id INTEGER NOT NULL REFERENCES core_app_user (user_id) ON DELETE CASCADE,
  system_num TEXT NOT NULL REFERENCES core_system (num),
  state TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, system_num)
);
CREATE TABLE IF NOT EXISTS core_audit_log (
  audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now')),
  user_id INTEGER REFERENCES core_app_user (user_id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '{}',
  ip TEXT
);
CREATE TRIGGER IF NOT EXISTS trg_audit_no_update BEFORE UPDATE ON core_audit_log BEGIN SELECT RAISE(ABORT, 'core_audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS trg_audit_no_delete BEFORE DELETE ON core_audit_log BEGIN SELECT RAISE(ABORT, 'core_audit_log is append-only'); END;
