# Putting the Group 30 platform online for free

There are two ways to host the platform. Most groups only need the first.

| | **A. Website only** (recommended) | **B. Website + server + database** |
| --- | --- | --- |
| Where | Netlify (or Vercel, Cloudflare Pages, GitHub Pages) | Render (one Docker service + PostgreSQL) |
| What works | Everything you see: Option 1 and all 21 systems, diagrams, all 22 decks with autoplay and narration, PowerPoint/PDF export, every live demo | All of A, plus real server sign-in and demo changes saved in the database |
| Demo data | Saved in each visitor's own browser | Saved on the server per account |
| Speed | Instant, always on | Sleeps after 15 minutes without visitors; first visit then takes about a minute |
| Effort | 5 minutes, no account settings | 20–30 minutes |
| Cost | Free | Free, but the free database expires after 30 days |

Free plans change. The limits below were checked in December 2026; confirm them on each provider's pricing page.

---

## A. Website only on Netlify

The site is a folder of ready-made files (`frontend/dist`, about 5 MB). It uses `#/` addresses, so no redirect rules are needed, and it never calls a server when hosted this way: sign-in and demo records stay in the visitor's browser ("Saved in this browser").

### Step 1 – Build the site once on your computer

1. Install **Node.js 20 or newer** from <https://nodejs.org> (choose the LTS version). Check in a terminal: `node --version`.
2. Unzip `GROUP30_AI_SYSTEMS.zip`.
3. In a terminal:

   ```bash
   cd GROUP30_AI_SYSTEMS/frontend
   npm install
   npm run build
   ```

   (If `npm install` reports an integrity or esbuild platform error, delete `package-lock.json` and run it again; see INSTALLATION.md.)

4. You now have a folder `frontend/dist` containing `index.html`, `assets/`, `images/`, `option1/` and `_headers`. To preview it, run `npm run dev` (or `npx serve dist`) and open the address it prints. Don't double-click `index.html`: browsers block parts of a page opened from a file.

### Step 2 (easiest) – Drag and drop

1. Create a free account at <https://app.netlify.com/signup> (GitHub, Google or email). Sign in **before** dropping, so the site is kept on your account.
2. Open <https://app.netlify.com/drop>.
3. Drag the **`dist` folder itself** (not the whole project, not the zip) onto the drop zone.
4. After a few seconds Netlify shows a live address such as `https://random-name-123.netlify.app`. Open it and check the home page shows **Option 1: AI-Powered Online Marketplace** first.
5. Give it a better name: **Project configuration → General → Project details → Change project name** (older accounts call it *Site configuration → Change site name*), e.g. `group30-ai-systems` → `https://group30-ai-systems.netlify.app`.

**Updating later:** rebuild (`npm run build`), then open your project in Netlify → **Deploys** and drag the new `dist` folder onto the drop area at the bottom. The address stays the same.

### Step 2 (alternative) – Deploy from GitHub, so every change goes live automatically

1. Put the project on GitHub (in the `GROUP30_AI_SYSTEMS` folder):

   ```bash
   git init
   git add .
   git commit -m "Group 30 platform"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/group30-ai-systems.git
   git push -u origin main
   ```

   (Create the empty repository on github.com first. `.gitignore` already leaves out `node_modules`, `dist`, `.env` and local databases.)
2. In Netlify: **Add new project → Import an existing project → GitHub** and pick the repository.
3. Netlify reads `netlify.toml` from the project and fills in the settings for you: base directory `frontend`, build command `npm install && npm run build`, publish directory `dist`, Node 22. Click **Deploy**.
4. From now on every `git push` rebuilds and publishes the site. Pull requests get their own preview address.

### Step 2 (alternative) – Netlify command line

```bash
npm install -g netlify-cli
netlify login
cd GROUP30_AI_SYSTEMS/frontend && npm run build
netlify deploy --dir=dist           # preview address first
netlify deploy --dir=dist --prod    # then publish
```

### Your own domain (optional)

**Domain management → Add a domain** in Netlify, then follow its DNS instructions. HTTPS is set up automatically and free.

### Netlify free plan in brief

- New accounts (since September 2025) get **300 credits a month** on the Free plan. That is a fixed limit: it cannot be topped up, and if it runs out the site is paused until the next month.
- Production deploys and bandwidth use credits; deploy previews do not. A class presentation site uses very little, but avoid redeploying dozens of times a day. Watch **Usage** in the Netlify dashboard; Netlify emails you at 50%, 75% and 100%.

### Other free hosts for the same `dist` folder

All of these serve the site exactly as Netlify does; `#/` addresses mean no extra configuration.

- **Vercel**: drag the built `dist` folder onto <https://vercel.com/drop>, or import the GitHub repository with **Root Directory** set to `frontend`. `frontend/vercel.json` then supplies the install and build commands, the `dist` output folder and the security headers. The free Hobby plan is for personal, non-commercial use, which covers a class project.
- **Cloudflare Pages**: **Workers & Pages → Create → Pages → Upload assets** and drop `dist` (the `_headers` file is honoured too).
- **GitHub Pages**: copy the contents of `dist` into a `docs/` folder of your repository (or a `gh-pages` branch) and enable Pages for it in the repository settings. Relative paths are used throughout, so it works under `https://YOUR-NAME.github.io/REPO/`.

---

## B. Full platform on Render (website + API + PostgreSQL)

This runs the Starlette API, which serves the same website, with real sign-in and demo records stored in PostgreSQL. The repository includes:

- `Dockerfile`: builds the frontend, installs the API, and on start writes the seed with your password, applies the database migrations once, then starts the server.
- `render.yaml`: a Render Blueprint that creates the free web service and the free database and connects them.

> **Before you rely on this:** the API's PostgreSQL connection (Python driver `psycopg`) and the Docker image could not be run in the environment where this project was built (no network, no Docker). The database migrations and every SQL statement the API sends were tested on a real PostgreSQL 16 server, and the API was fully tested on SQLite. Deploy a few days before you present, sign in, change a demo, and check it is still there after a reload.

### Steps

1. Put the project on GitHub (step 2 alternative above).
2. Create a free account at <https://render.com>.
3. **New → Blueprint**, connect GitHub and choose the repository. Render reads `render.yaml` and shows a web service `group30-platform` and a database `group30-db`, both on the Free plan.
4. Render asks for **DEMO_PASSWORD**. (Visitors can also create their own Member accounts; set `ALLOW_REGISTRATION=0` in the service's Environment tab to turn that off.) Enter a strong password of your own: the six demo accounts (including the administrator) will use it, and the site is public. It is applied once, on the first start, so choose it now.
5. Click **Apply**. The first build takes several minutes. When it shows **Live**, open `https://group30-platform.onrender.com` (your exact address is shown at the top of the service page).
6. Check `…/api/health` shows `"database": "postgresql"`, then sign in on the site with `admin@group30.demo` and your password. Demo panels show **Saved to server**.

### Free-plan behaviour to plan around

- The web service **sleeps after 15 minutes** without visitors; the next visit waits about a minute while it wakes. Open the site a few minutes before you present.
- Free web services have a temporary disk, which is why the platform keeps everything in PostgreSQL.
- The free PostgreSQL database holds 1 GB and **expires 30 days after it is created**, with 14 more days to upgrade before its data is deleted. One free database per account. For a semester-long site, either recreate it each month (data is only demo data) or point `DATABASE_URL` at another PostgreSQL provider with a free tier, such as Neon or Supabase: in the service's **Environment** tab, replace `DATABASE_URL` with that provider's connection string (it must include `sslmode=require` if they ask for SSL) and redeploy.

### Running the same container elsewhere

Any Docker host works:

```bash
docker build -t group30 .
docker run -p 8000:8000 -e DATABASE_URL=postgresql://user:pass@host:5432/group30 -e DEMO_PASSWORD='choose-one' group30
```

`ENVIRONMENT=production` and `COOKIE_SECURE=1` are set in the image, so it must be served over HTTPS (Render, Fly.io, Railway and similar platforms do this for you). For a plain local test over `http://`, add `-e ENVIRONMENT=development -e COOKIE_SECURE=0`.

### Optional AI wording (LLM)

The chat assistant and other "LLM optional" features work without any AI service. To let a language model reword answers, add `LLM_PROVIDER=anthropic` and `LLM_API_KEY=…` to the service's environment. The key stays on the server; never put it in the frontend or commit it to GitHub.

---

## Checklist before presenting

- Open the live address on the computer you will present from, the day before and again 10 minutes before (Render needs waking).
- Run one deck with **Auto-play**: choose the time per slide in the slideshow settings (⚙), press **P** to pause and resume, **M** for narration. Narration uses the browser's built-in voices: Chrome and Edge on Windows and macOS include English voices; some Linux browsers have none, and the button is then greyed out. Background music needs one click on the page first (browser rule).
- If you use your own music file, choose it again after reloading: it stays on your computer and is never uploaded.
- Download the PowerPoint or PDF of your deck as a backup in case the venue has no internet.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Netlify shows "Page not found" | You dropped the wrong folder. Drop `frontend/dist`, the one that contains `index.html` directly. |
| Blank page from `file://` | Don't open `index.html` by double-clicking; use `npx serve dist` or the hosted address. |
| Netlify build fails | Check the deploy log. Usually Node is too old (`netlify.toml` asks for 22) or `npm install` failed; run `npm install && npm run build` locally to see the same error. |
| Site paused on Netlify | The month's credits ran out; it returns at the start of the next billing cycle. |
| Render: "Production requires a PostgreSQL DATABASE_URL" | The database is not linked. Re-create from the Blueprint, or set `DATABASE_URL` in the service's Environment tab. |
| Render: sign-in fails with your password | The seed was applied on an earlier start with a different `DEMO_PASSWORD`. Create a fresh database (or delete the `core` schema) and redeploy. |
| Render site slow to open | It was asleep; wait about a minute. |
