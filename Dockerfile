# One container for the full platform: builds the frontend, then runs the Starlette API, which serves it.
# Used by render.yaml (Render free web service) and works on any Docker host. See documentation/DEPLOYMENT.md.
# Note: written for deployment but not build-tested in the environment where it was authored (no Docker daemon).

# ---- 1. Build the frontend
FROM node:22-slim AS web
WORKDIR /app/frontend
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- 2. Run the API
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 ENVIRONMENT=production COOKIE_SECURE=1
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-client && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ backend/
COPY database/ database/
# The seed generator reads the system list and folders from the frontend source.
COPY frontend/src/ frontend/src/
COPY --from=web /app/frontend/dist/ frontend/dist/
RUN useradd --create-home app && chown -R app /app
USER app
WORKDIR /app/backend
EXPOSE 8000
# On start: write the seed with your DEMO_PASSWORD, apply migrations and seed once, then serve.
CMD ["sh", "-c", "python ../database/generate_seed.py && ../database/migrate.sh --seed && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
