# Installation: run the platform on your own computer

Two ways to run it locally. Start with **A**; add **B** when you want real sign-in and saved demo data.

| | A. Website only | B. Website + server (API and database) |
| --- | --- | --- |
| You need | Node.js 20 or newer | Node.js 20+ and Python 3.11 or newer (3.13 tested) |
| Time | About 5 minutes | About 10 minutes |
| Sign-in and demo changes | Kept in your browser | Checked and saved by the server (SQLite file; PostgreSQL optional) |

## 1. Extract the ZIP

- **Windows:** right-click `GROUP30_AI_SYSTEMS.zip` → **Extract All…** → choose a folder such as `Documents`.
- **macOS:** double-click the ZIP.
- **Linux:** `unzip GROUP30_AI_SYSTEMS.zip`

You now have a folder `GROUP30_AI_SYSTEMS` with `frontend`, `backend`, `database`, `presentations` and `documentation`.

## 2. Install the tools (once)

1. **Node.js (LTS)** from <https://nodejs.org>. Check in a terminal (Windows: *Command Prompt* or *PowerShell*; macOS: *Terminal*): `node --version` → `v20` or higher.
2. For option B only, **Python 3** from <https://www.python.org/downloads/> (Windows: tick *Add python.exe to PATH*). Check: `python --version` (or `python3 --version` on macOS/Linux).

## A. Website only

```bash
cd GROUP30_AI_SYSTEMS/frontend
npm install          # downloads the libraries listed in package-lock.json (about 1–2 minutes)
npm run dev          # builds and serves the site with live rebuild
```

Open the address it prints (<http://localhost:5173>). Press `Ctrl+C` in the terminal to stop.

- `npm run build` writes the finished site to `frontend/dist/` (this is the folder you upload to a host; see `DEPLOYMENT.md`).
- Demo accounts: open **Sign in**; every fictional account uses the password `Demo@2026`. You can also **Create account** (kept in your browser with a hashed password).

## B. Website + server

```bash
# 1. Build the website (once, and after changing frontend code)
cd GROUP30_AI_SYSTEMS/frontend
npm install
npm run build

# 2. Start the API, which also serves the website
cd ../backend
python -m venv .venv
# Windows:            .venv\Scripts\activate
# macOS / Linux:      source .venv/bin/activate
pip install -r requirements.txt
python -m app
```

Open <http://localhost:8000>. The sign-in page now says *Server sign-in*; demo panels show *Saved to server*.
The first start creates `backend/group30-dev.sqlite3` with the 22 systems and the six demo accounts.

### Optional: PostgreSQL instead of SQLite

1. Install PostgreSQL 14+ and create a database: `createdb group30`.
2. Apply the schema and seed (macOS/Linux, or Git Bash on Windows):
   ```bash
   cd GROUP30_AI_SYSTEMS
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/group30 database/migrate.sh --seed
   ```
3. Start the API with the same address: `DATABASE_URL=postgresql://… python -m app` (or put it in a `.env` file copied from `.env.example`).

Note: the API's PostgreSQL connection uses the `psycopg` driver from `requirements.txt`. That driver could not be installed in the environment where this project was built, so connecting the API to PostgreSQL is the one path that was not run there (the database itself, the migrations and every SQL statement the API uses were tested on PostgreSQL 16).

## 3. Settings

Copy `.env.example` to `.env` in the project folder and change only what you need (database address, allowed origins, registration on/off, the optional LLM key). Never put real keys in the frontend or commit `.env`.

## 4. Check it works

```bash
cd frontend
npm run test:unit                    # 198 logic checks (seconds)
npx playwright install chromium      # once, for the browser tests
npm run build && npm run test:e2e    # browser tests of every system, the decks and a full-site audit (~15 min)
npm run test:server                  # browser tests against the real API (needs Python)
cd ../backend && python -m unittest discover -s tests    # API tests
```

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `npm` or `node` not found | Reinstall Node.js and open a new terminal. |
| `npm install` fails with an integrity or esbuild platform error | Delete `frontend/node_modules` and `frontend/package-lock.json`, then run `npm install` again. The lockfile was produced on Linux; npm then re-resolves for your system. |
| Port 5173 or 8000 in use | Close the other program, or for the API run `PORT=8001 python -m app`. |
| `python -m app` says production requires PostgreSQL | You set `ENVIRONMENT=production`; remove it for local use. |
| Page is blank when opening `dist/index.html` by double-clicking | Use `npm run dev`, `npx serve dist` or the API instead; browsers block parts of pages opened from a file. |
| Narration button greyed out | Your browser has no built-in voices (some Linux browsers); use Chrome or Edge on Windows or macOS. |
| Type checking | Not part of the build. To run it: `npm install -D @types/react @types/react-dom` then `npx tsc --noEmit`. It was not run in the build environment (type packages unavailable there). |
