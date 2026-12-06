#!/usr/bin/env bash
# Apply migrations (and optionally seed data) to the PostgreSQL database in $DATABASE_URL.
#   DATABASE_URL=postgresql://user:pass@host:5432/group30 ./database/migrate.sh          # migrations only
#   DATABASE_URL=... ./database/migrate.sh --seed                                       # + seed data
# Each file is applied once and recorded in core.schema_migration.
set -euo pipefail
cd "$(dirname "$0")"
: "${DATABASE_URL:?Set DATABASE_URL, e.g. postgresql://group30:secret@localhost:5432/group30}"
PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -X)

applied() {
  "${PSQL[@]}" -tAc "SELECT 1 FROM information_schema.tables WHERE table_schema='core' AND table_name='schema_migration'" | grep -q 1 \
    && "${PSQL[@]}" -tAc "SELECT 1 FROM core.schema_migration WHERE filename='$1'" | grep -q 1
}
run() {
  local f="$1"
  if applied "$f"; then echo "  skip  $f"; return; fi
  "${PSQL[@]}" -f "$f"
  "${PSQL[@]}" -c "INSERT INTO core.schema_migration (filename) VALUES ('$f')"
  echo "  done  $f"
}

echo "Migrations:"
for f in migrations/*.sql; do run "$f"; done
if [[ "${1:-}" == "--seed" ]]; then
  echo "Seed data:"
  for f in seed_data/*.sql; do run "$f"; done
fi
