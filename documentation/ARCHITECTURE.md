# Architecture

One web platform holds Option 1 (the group's AI-Powered Online Marketplace proposal) and the 21 AI-powered
systems. It is a **modular monolith**: shared engines (documentation, diagrams, slides, demos, sign-in) and one
self-contained module per system. The approved technology choices and the alternatives considered are in the
*Implementation Plan & Technical Recommendation* document produced at the start of the project.

## Layers

```
 Browser (React 19 + TypeScript, bundled by esbuild)
 ├─ Pages: home, directory, system environment (sections A–S), live demo, Presentation Centre, sign-in
 ├─ Engines (shared):  diagrams (5 SVG layout engines) · slides (13-slide deck, PDF via print, PPTX via pptxgenjs)
 │                     · demo shell (roles, reset, audit, sync) · motion · QR · document reader
 ├─ System modules:    src/systems/sNN-*/  definition.ts · Demo.tsx · ai.ts · seed.ts · model JSON
 └─ Local store:       demo state per system in localStorage; synced to the API when signed in
        │  HTTPS, JSON, HttpOnly session cookie + CSRF header
 Python API (Starlette + Uvicorn)
 ├─ Auth: sign-in, registration, sessions (SHA-256 of token stored), scrypt passwords, roles, rate limits
 ├─ Demo state per user and system · model scoring (24 trained models) · optional LLM adapter · audit log
 └─ Serves the built website with security headers (CSP, frame, referrer, permissions)
        │  SQL (SQLite in development, PostgreSQL in production)
 Database
 ├─ core schema: systems, users, sessions, demo_state, append-only audit_log, schema_migration
 └─ 22 system schemas (s00_marketplace … s21_online_learning): 172 tables generated from the ERDs
```

The website also runs with no server at all (static hosting): sign-in, registration and demo records then
stay in the visitor's browser. When the page is served by the API, a `<meta name="g30-api">` marker tells the
frontend to use the server.

## How one definition drives everything

Each system's `definition.ts` (typed by `src/systems/types.ts`) holds its overview, problems, objectives,
stakeholders, scope, requirements, four AI modules, use cases, DFD levels 0 and 1, ERD, architecture,
mockups, feasibility, stack, 12-week timeline, conclusion and 13 speaker notes. From it the platform
generates:

- the environment page (sections A–S) and its five diagrams;
- the 13-slide deck, its PDF and PowerPoint exports, and the speaker script;
- the PostgreSQL schema (`npm run gen:schema` → `database/migrations/002_system_schemas.sql`);
- consistency checks (`src/systems/validate.ts`): DFD levels balance flow by flow, every foreign key has a
  relationship, every use case is connected, 13 distinct speaker notes, a 12-week plan.

## AI implementation (labelled on screen)

| Badge | Meaning | Examples |
| --- | --- | --- |
| Trained model | scikit-learn model trained on generated data (`backend/app/ai_services/train_*.py`), exported as JSON coefficients, scored identically in the browser and by the API | no-show (01), credit (05), valuation (08), fraud (14), grade forecast (21); Option 1's collaborative filtering and Holt forecast are fitted live in the browser |
| Rules | exact, explained algorithms | route optimisation, drug interactions, item analysis, sentiment lexicon, fitness assessment |
| Simulated | stands in for a capability not built here; says so | prescription OCR (16) |
| LLM optional | rule-based output; a server-side language model can reword it if a key is configured | chat assistants, contract summaries |

High-impact results (medical, financial, legal, insurance, employment, health screening) always show a
human-review step before a decision is recorded.

## Folder map

The brief's suggested tree is kept, with two deliberate changes: each system is one folder (definition,
demo, AI, seed) instead of spreading across `components/`, `services/` and `animations/`; and the backend is
one Python package whose modules match the suggested folders.

| Brief's folder | Here |
| --- | --- |
| `frontend/public/images/<system>/` | Same: demo screenshots per system, the lesson video (online-learning), slot for licensed photos |
| `frontend/public/icons/`, `logos/` | System icons (Lucide, ISC) and the Group 30 logo |
| `frontend/src/components`, `pages`, `systems`, `presentations`, `diagrams`, `styles` | Same |
| `frontend/src/layouts` | `src/components/Layout.tsx` (header, footer, navigation) |
| `frontend/src/animations` | `src/core/motion.ts` (count-up, reveal) and CSS keyframes in `src/styles/app.css` |
| `frontend/src/services` | `src/core/` (API client, auth, demo store, router, QR, document reader, preferences) |
| `backend/api`, `routes` | `backend/app/main.py` (routes and middleware) |
| `backend/authentication` | `backend/app/security.py`, `ratelimit.py` and the auth routes in `main.py` |
| `backend/database` | `backend/app/db.py`, `seed.py`, `sqlite_core.sql` |
| `backend/ai_services`, `models` | `backend/app/ai_services/` (training) and `backend/app/models.py` (scoring) |
| `backend/tests` | Same |
| `database/schema`, `migrations`, `seed_data` | Same (`schema/full_schema.sql` is the complete generated schema) |
| `presentations/system_01 … system_21` | Same, plus `option_1/` |
| — | `frontend/tools/` (screenshots, lesson video, icons, add-photo), `frontend/tests/` |

## Security design (summary)

Passwords: scrypt (server) / PBKDF2-SHA-256 (local browser accounts). Sessions: random 32-byte token in an
HttpOnly, SameSite=Lax cookie, only its hash stored, 8-hour expiry. CSRF token on every write; cross-origin
writes refused. Rate limits on sign-in, registration, model scoring and LLM calls. Role checks on every
request (Administrator; Reviewer read-only; Member limited to one system). Uploads in the demos are checked
by type, size and content and processed in the browser. Content-Security-Policy with no inline scripts except
one hashed theme script. No secret is ever sent to the browser. Details: `backend/README.md`.
