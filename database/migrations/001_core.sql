-- 001_core.sql — platform tables shared by all 21 systems (accounts, sessions, audit, demo state).
-- PostgreSQL 14+. Applied by database/migrate.sh, which records each file in core.schema_migration.
BEGIN;

CREATE SCHEMA IF NOT EXISTS core;

CREATE TABLE IF NOT EXISTS core.schema_migration (
  filename   text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

-- The 21 systems, matching frontend/src/data/systems.ts
CREATE TABLE core.system (
  num        char(2) PRIMARY KEY CHECK (num ~ '^[0-2][0-9]$'),
  slug       varchar(40) NOT NULL UNIQUE,
  name       varchar(120) NOT NULL,
  category   varchar(40) NOT NULL,
  db_schema  varchar(40) NOT NULL UNIQUE
);

-- Platform accounts. Passwords are stored only as scrypt hashes:
--   scrypt$<n>$<r>$<p>$<salt base64>$<hash base64>
CREATE TABLE core.app_user (
  user_id       serial PRIMARY KEY,
  email         varchar(160) NOT NULL,
  full_name     varchar(120) NOT NULL,
  password_hash varchar(255) NOT NULL CHECK (password_hash LIKE 'scrypt$%'),
  role          varchar(40) NOT NULL CHECK (role IN ('Administrator', 'Reviewer', 'Member')),
  system_num    char(2) REFERENCES core.system (num),
  demo_role     varchar(30),
  title         varchar(60),
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_app_user_email ON core.app_user (lower(email));

-- Server-side sessions. Only a SHA-256 of the session token is stored; the token itself lives in
-- an HttpOnly cookie. The CSRF token is returned to the page and echoed in a header on writes.
CREATE TABLE core.session (
  token_hash  char(64) PRIMARY KEY,
  user_id     int NOT NULL REFERENCES core.app_user (user_id) ON DELETE CASCADE,
  csrf_token  varchar(64) NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  ip          varchar(45),
  user_agent  varchar(200)
);
CREATE INDEX ix_session_user ON core.session (user_id);
CREATE INDEX ix_session_expiry ON core.session (expires_at);

-- Each user's saved state for each system demo (the same JSON the browser keeps locally).
CREATE TABLE core.demo_state (
  user_id    int NOT NULL REFERENCES core.app_user (user_id) ON DELETE CASCADE,
  system_num char(2) NOT NULL REFERENCES core.system (num),
  state      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, system_num)
);

-- Append-only audit trail of security-relevant and AI-assisted actions.
CREATE TABLE core.audit_log (
  audit_id   bigserial PRIMARY KEY,
  at         timestamptz NOT NULL DEFAULT now(),
  user_id    int REFERENCES core.app_user (user_id) ON DELETE SET NULL,
  action     varchar(80) NOT NULL,
  detail     jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip         varchar(45)
);
CREATE INDEX ix_audit_at ON core.audit_log (at DESC);

CREATE OR REPLACE FUNCTION core.forbid_audit_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'core.audit_log is append-only';
END $$;
CREATE TRIGGER trg_audit_append_only BEFORE UPDATE OR DELETE ON core.audit_log
  FOR EACH ROW EXECUTE FUNCTION core.forbid_audit_change();

COMMIT;
