# Group 30 – 21 AI-Powered Systems Platform

One web platform holding Group 30's work for System Analysis & Design (Level 200 Computer Science). It opens with **Option 1, our original proposal: the AI-Powered Online Marketplace** (from `Group30_System_Analysis_Project.pdf`), followed by 21 more AI-powered systems. Each has its problem, full analysis and design, a live demo and a 13-slide presentation.

**Status: all 11 phases complete — Option 1 and all 21 systems built, with a working API and PostgreSQL database, audited against both master prompts** (19-section environment, five generated diagrams, live demo with four honestly labelled AI modules, and a 13-slide deck with PDF/PowerPoint export and a live-demo link each). Exported decks are in `presentations/`. See `documentation/TESTING.md` for results and outstanding work.

## What's new in this version

**After the requirements audit** (both master prompts checked line by line; results in `documentation/TESTING.md`):

- **Pictures for every system**: an original scene illustration per system (cards, system pages, slide 1), 70 screenshots of the live demos (system pages and slide 11, also in the PowerPoint export), and a tool to add licensed photos (`frontend/tools/add_photo.py`, WebP + AVIF, credit and register row written automatically).
- **Demo gaps filled**: vehicle management (03), loan portfolio dashboard (05), scannable QR tickets with gate scanning (15), fitness assessment and member registration (17), lesson video with captions and learning resources (21).
- **Account registration** on the server and in local mode; **animated diagrams** (staggered entrance and moving data flows, switchable, off for reduced motion).
- **Section O** of each system page now describes that system's own demo (it previously showed the hospital text on every system).
- **Delivery files**: `package-lock.json`, `documentation/INSTALLATION.md`, `ARCHITECTURE.md`, a documentation index, `database/schema/full_schema.sql`, `public/icons/` and `public/logos/`.

**Earlier in this round:**

- **Option 1 – AI-Powered Online Marketplace** (our original proposal) is listed first everywhere: home page, systems page, Presentation Centre and footer. It has the full 19-section environment, five diagrams and a 13-slide deck built from the proposal, a live demo (smart search, collaborative-filtering recommendations, chat assistant, review sentiment with moderation, Holt sales forecasts, simulated checkout), and the 13 original PDF pages viewable on the site with the PDF itself downloadable. Its exports are in `presentations/option_1/`.
- **Automatic slideshow** in every deck: choose the time per slide, play and pause (P), move by hand at any time, optional narration of the speaker notes with the browser's voices (M), optional background music (built-in or your own audio file), loop, and remembered settings.
- **Home page layout**: the animated background no longer draws over any words, and system names appear in one caption line instead of pop-ups over other icons.
- **Free hosting guide**: [`documentation/DEPLOYMENT.md`](documentation/DEPLOYMENT.md) (Netlify drag-and-drop, Git or CLI; Vercel, Cloudflare Pages, GitHub Pages; full stack on Render), with `netlify.toml`, `Dockerfile` and `render.yaml`.

## Put it online

See [`documentation/DEPLOYMENT.md`](documentation/DEPLOYMENT.md).

- **Vercel:** import this repository and set **Root Directory** to `frontend`; `frontend/vercel.json` supplies the build settings.
- **Netlify:** import this repository (`netlify.toml` supplies the settings), or run `cd frontend && npm install && npm run build` and drag `frontend/dist` onto <https://app.netlify.com/drop>.

## Run everything together (frontend + API)

Requires Node.js 20+ and Python 3.11+.

```bash
cd frontend && npm install && npm run build && cd ..
cd backend && pip install -r requirements.txt && python -m app   # http://localhost:8000
```

Sign-in is then checked by the server, and demo changes are saved to the database for accounts that may use
that system. Details and PostgreSQL setup: [`backend/README.md`](backend/README.md), [`database/README.md`](database/README.md),
[`documentation/API_DOCUMENTATION.md`](documentation/API_DOCUMENTATION.md).

## Run the frontend only

Requires Node.js 20 or newer.

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173 with live rebuild
npm run build    # production files in frontend/dist/
```

Deploy `frontend/dist/` to any static host (Netlify, Vercel, GitHub Pages). Routing uses `#/` addresses, so no server rewrite rules are needed. Without the API the platform runs in local demo mode: sign-in and demo records stay in the browser.

## Tests

```bash
cd frontend
npx playwright install chromium   # first time only
npm run test:unit                 # definition consistency + AI module checks
npm run build && npm run test:e2e # browser tests (platform, every system, Option 1, and a 73-page audit crawl)
npm run test:server               # browser tests against the real API (needs Python)
cd ../backend && python -m unittest discover -s tests   # API tests
DATABASE_URL=… ../database/tests/run_db_tests.sh        # PostgreSQL tests on an empty database
```

## Demo accounts

All fictional; password `Demo@2026`. Open **Sign in** in the header for the list (e.g. `esi.owusu@ridgeview.demo` opens the System 01 doctor view). With the API running these accounts are real server accounts with scrypt-hashed passwords.

## Repository layout

| Folder | Contents |
| --- | --- |
| `frontend/` | React 19 + TypeScript app, bundled with esbuild |
| `backend/` | Python Starlette API: sign-in, roles, saved demo state, model scoring, audit |
| `database/` | PostgreSQL migrations (core + 172 tables generated from the 22 ERDs), full schema, seed, tests |
| `presentations/` | Exported PDF and PPTX decks: `option_1/` and `system_01` … `system_21` |
| `documentation/` | Installation, architecture, API, testing, image sources, deployment |

All people, businesses and records in the platform are fictional.
