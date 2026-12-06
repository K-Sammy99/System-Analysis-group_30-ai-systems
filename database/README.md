# Database (PostgreSQL 14+)

| File | Purpose |
| --- | --- |
| `migrations/001_core.sql` | Platform tables in schema `core`: systems, accounts (scrypt hashes only), sessions (token hashes), demo state (jsonb), append-only audit log |
| `migrations/002_system_schemas.sql` | **Generated** from the 22 ERDs: one schema per system (`s00_marketplace` for Option 1, then `s01_hospital` … `s21_online_learning`), 172 tables, 168 foreign keys with indexes, comments on every AI-written column |
| `seed_data/001_core_seed.sql` | **Generated**: Option 1, the 21 systems and the six fictional demo accounts |
| `migrate.sh` | Applies migrations (and seed with `--seed`) once each, recorded in `core.schema_migration` |
| `schema/full_schema.sql` | **Generated** with `pg_dump --schema-only` from a migrated database: the complete structure (178 tables in 23 schemas) in one file, for review |
| `tests/run_db_tests.sh` | 16 checks on an empty database: apply, re-apply, counts, constraints, append-only audit, inserts into every table |
| `tests/structure_smoke.sql` | **Generated** placeholder rows used only by the test (rolled back) |

```bash
createdb group30
DATABASE_URL=postgresql://user:pass@localhost:5432/group30 ./database/migrate.sh --seed
createdb group30_test && DATABASE_URL=postgresql://user:pass@localhost:5432/group30_test ./database/tests/run_db_tests.sh
```

## Regenerating

- After changing any ERD in `frontend/src/systems/sNN-*/definition.ts`: `cd frontend && npm run gen:schema`
  (a unit test fails if the migration no longer matches the ERDs). For a live database, add a new numbered
  migration with the `ALTER` statements rather than editing `002`.
- To regenerate the seed with another demo password: `DEMO_PASSWORD='…' python database/generate_seed.py`.

The per-system tables hold the structure designed in each ERD. The realistic sample records used in the
live demos are part of each demo (`frontend/src/systems/sNN-*/seed.ts`) and, when a user is signed in to
the API, their changes are saved in `core.demo_state`.
