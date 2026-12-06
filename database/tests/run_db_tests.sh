#!/usr/bin/env bash
# PostgreSQL tests for the migrations and seed. Point DATABASE_URL at an EMPTY database:
#   createdb group30_test && DATABASE_URL=postgresql://user@localhost/group30_test ./database/tests/run_db_tests.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?Set DATABASE_URL to an empty test database}"
P=(psql "$DATABASE_URL" -X -q -tA -v ON_ERROR_STOP=1)
pass=0; fail=0
ok()   { echo "PASS  $1"; pass=$((pass+1)); }
bad()  { echo "FAIL  $1 — $2"; fail=$((fail+1)); }
expect() { local name="$1" want="$2" got; got="$("${P[@]}" -c "$3" 2>&1 | tr -d '[:space:]')"; [[ "$got" == "$want" ]] && ok "$name" || bad "$name" "got '$got', want '$want'"; }
rejects() { local name="$1"; if "${P[@]}" -c "$2" >/dev/null 2>&1; then bad "$name" "statement was accepted"; else ok "$name"; fi; }

./migrate.sh --seed >/dev/null && ok "migrations and seed apply to an empty database"
[[ "$(./migrate.sh --seed | grep -c skip)" == "3" ]] && ok "re-running is a no-op (each file recorded once)" || bad "idempotent" "files re-applied"
expect "22 systems seeded (Option 1 + 21)" 22 "SELECT count(*) FROM core.system"
expect "6 demo accounts seeded" 6 "SELECT count(*) FROM core.app_user"
expect "passwords stored only as scrypt hashes" 0 "SELECT count(*) FROM core.app_user WHERE password_hash NOT LIKE 'scrypt\$16384\$8\$1\$%'"
expect "22 system schemas" 22 "SELECT count(*) FROM information_schema.schemata WHERE schema_name ~ '^s[0-9]{2}_'"
expect "172 tables generated from the ERDs" 172 "SELECT count(*) FROM information_schema.tables WHERE table_schema ~ '^s[0-9]{2}_'"
expect "every ERD relationship is a foreign key (168)" 168 "SELECT count(*) FROM information_schema.table_constraints WHERE constraint_type='FOREIGN KEY' AND table_schema ~ '^s[0-9]{2}_'"
"${P[@]}" -c "BEGIN;" -f tests/structure_smoke.sql -c "ROLLBACK;" >/dev/null && ok "placeholder rows insert into all 172 tables (keys and FKs respected)" || bad "smoke inserts" "see psql output"
rejects "foreign keys enforced" "INSERT INTO s01_hospital.patient (user_id, date_of_birth, sex, blood_group) VALUES (999999, '2000-01-01', 'F', 'O+')"
rejects "emails unique regardless of case" "INSERT INTO core.app_user (email, full_name, password_hash, role) VALUES ('ADMIN@group30.demo', 'x', 'scrypt\$x', 'Member')"
rejects "plain-text passwords refused" "INSERT INTO core.app_user (email, full_name, password_hash, role) VALUES ('p@x.demo', 'x', 'plaintext', 'Member')"
rejects "unknown roles refused" "INSERT INTO core.app_user (email, full_name, password_hash, role) VALUES ('r@x.demo', 'x', 'scrypt\$x', 'Superuser')"
rejects "audit log cannot be edited" "UPDATE core.audit_log SET action = 'tampered'"
rejects "audit log cannot be deleted" "DELETE FROM core.audit_log"
expect "AI-written columns documented" t "SELECT count(*) > 50 FROM pg_description d JOIN pg_class c ON c.oid = d.objoid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname ~ '^s[0-9]{2}_' AND d.description LIKE 'Written by an AI module%'" 
echo; echo "$pass/$((pass+fail)) database checks passed"; [[ $fail == 0 ]]
