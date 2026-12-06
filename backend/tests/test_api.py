"""End-to-end API tests over real HTTP (standard library only).

Starts the API with uvicorn on a free port and a fresh SQLite database, then exercises sign-in,
sessions, CSRF, roles, rate limiting, demo state, model scoring, the LLM switch, audit and headers.

Run from backend/:  python -m unittest discover -s tests -v
"""
from __future__ import annotations

import json
import os
import random
import shutil
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.error
import urllib.request
from http.cookiejar import CookieJar
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
PASSWORD = "Demo@2026"


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Client:
    def __init__(self, base: str):
        self.base, self.jar, self.csrf = base, CookieJar(), None
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))

    def call(self, method: str, path: str, body=None, headers=None, raw: bytes | None = None):
        data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
        h = {"content-type": "application/json"} if data is not None else {}
        if self.csrf and method in ("POST", "PUT", "DELETE"):
            h["x-csrf-token"] = self.csrf
        h.update(headers or {})
        req = urllib.request.Request(self.base + path, data=data, method=method, headers=h)
        try:
            with self.opener.open(req, timeout=10) as r:
                payload = r.read()
                status, hdrs = r.status, r.headers
        except urllib.error.HTTPError as e:
            payload, status, hdrs = e.read(), e.code, e.headers
        try:
            parsed = json.loads(payload) if payload else None
        except ValueError:
            parsed = payload.decode(errors="replace")
        return status, parsed, hdrs

    def login(self, email: str, password: str = PASSWORD):
        status, body, hdrs = self.call("POST", "/api/auth/login", {"email": email, "password": password})
        if status == 200:
            self.csrf = body["csrfToken"]
        return status, body, hdrs


class ApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="g30api-")
        cls.db_path = os.path.join(cls.tmp, "test.sqlite3")
        port = free_port()
        cls.base = f"http://127.0.0.1:{port}"
        env = dict(os.environ, DATABASE_URL=f"sqlite:///{cls.db_path}", ENVIRONMENT="development", SEED_DEMO_ACCOUNTS="1", LLM_PROVIDER="", LLM_API_KEY="")
        cls.proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--port", str(port), "--log-level", "warning"], cwd=BACKEND, env=env)
        for _ in range(100):
            try:
                urllib.request.urlopen(cls.base + "/api/health", timeout=1)
                break
            except Exception:
                time.sleep(0.1)
        else:
            raise RuntimeError("API did not start")

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate()
        cls.proc.wait(10)
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def client(self) -> Client:
        return Client(self.base)

    # ------------------------------------------------------------------ public
    def test_01_health_and_systems(self):
        c = self.client()
        s, b, _ = c.call("GET", "/api/health")
        self.assertEqual((s, b["status"], b["database"]), (200, "ok", "sqlite"))
        self.assertGreaterEqual(b["models"], 24)
        s, b, _ = c.call("GET", "/api/systems")
        self.assertEqual(len(b["systems"]), 22)
        self.assertEqual(b["systems"][0]["db_schema"], "s00_marketplace")
        self.assertEqual(b["systems"][21]["db_schema"], "s21_online_learning")
        self.assertEqual(c.call("GET", "/api/systems/22")[0], 404)
        self.assertEqual(c.call("GET", "/api/systems/ab")[0], 404)
        s, b, _ = c.call("GET", "/api/nothing-here")
        self.assertEqual((s, b["error"]), (404, "Not found"))

    def test_02_security_headers_and_frontend(self):
        s, body, h = self.client().call("GET", "/api/health")
        self.assertEqual(h["x-content-type-options"], "nosniff")
        self.assertEqual(h["x-frame-options"], "DENY")
        self.assertEqual(h["cache-control"], "no-store")
        self.assertIn("frame-ancestors 'none'", h["content-security-policy"])
        if (ROOT / "frontend" / "dist" / "index.html").is_file():
            s, body, h = self.client().call("GET", "/")
            self.assertEqual(s, 200)
            self.assertIn('<div id="root">', body)
            self.assertIn('name="g30-api"', body, "pages served by the API tell the frontend to use it")
            self.assertIn("'sha256-", h["content-security-policy"], "inline theme script must be allowed by hash")
            self.assertEqual(self.client().call("GET", "/assets/app.js")[0], 200)

    # ------------------------------------------------------------------ authentication
    def test_03_login_failures_do_not_reveal_accounts(self):
        c = self.client()
        s1, b1, _ = c.login("esi.owusu@ridgeview.demo", "wrong-password")
        s2, b2, _ = c.login("nobody@unknown.demo", "wrong-password")
        self.assertEqual((s1, s2), (401, 401))
        self.assertEqual(b1["error"], b2["error"])
        self.assertEqual(c.call("POST", "/api/auth/login", {"email": "not-an-email", "password": "x"})[0], 400)
        self.assertEqual(c.call("POST", "/api/auth/login", raw=b"{bad json")[0], 400)

    def test_04_login_session_cookie_and_me(self):
        c = self.client()
        s, b, h = c.login("ESI.OWUSU@ridgeview.demo")  # email is case-insensitive
        self.assertEqual(s, 200)
        self.assertEqual((b["user"]["role"], b["user"]["system"], b["user"]["demoRole"]), ("Member", "01", "doctor"))
        cookie = h["set-cookie"]
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=lax", cookie.replace("Lax", "lax"))
        self.assertNotIn("password", json.dumps(b).lower())
        s, b, _ = c.call("GET", "/api/auth/me")
        self.assertEqual(b["user"]["email"], "esi.owusu@ridgeview.demo")
        self.assertEqual(b["csrfToken"], c.csrf)
        self.assertIsNone(self.client().call("GET", "/api/auth/me")[1]["user"])

    def test_05_passwords_stored_as_scrypt_only(self):
        with sqlite3.connect(self.db_path) as db:
            hashes = [r[0] for r in db.execute("SELECT password_hash FROM core_app_user")]
            tokens = [r[0] for r in db.execute("SELECT token_hash FROM core_session")]
        self.assertTrue(hashes and all(h.startswith("scrypt$16384$8$1$") for h in hashes))
        self.assertEqual(len(set(hashes)), len(hashes), "each hash has its own salt")
        self.assertTrue(all(len(t) == 64 for t in tokens), "only SHA-256 of session tokens is stored")

    def test_06_csrf_and_origin_checks(self):
        c = self.client()
        c.login("esi.owusu@ridgeview.demo")
        good = c.csrf
        c.csrf = None
        self.assertEqual(c.call("PUT", "/api/demo-state/01", {"state": {"a": 1}})[0], 403)
        self.assertEqual(c.call("PUT", "/api/demo-state/01", {"state": {"a": 1}}, headers={"x-csrf-token": "forged"})[0], 403)
        c.csrf = good
        self.assertEqual(c.call("PUT", "/api/demo-state/01", {"state": {"a": 1}}, headers={"origin": "https://evil.example"})[0], 403)
        self.assertEqual(c.call("PUT", "/api/demo-state/01", {"state": {"a": 1}})[0], 200)

    # ------------------------------------------------------------------ roles and demo state
    def test_07_demo_state_roundtrip_and_roles(self):
        anon = self.client()
        self.assertEqual(anon.call("GET", "/api/demo-state/01")[0], 401)
        doc = self.client(); doc.login("esi.owusu@ridgeview.demo")
        state = {"queue": [{"id": "P1", "esi": 2}], "note": "Ɛsi – unicode ok"}
        self.assertEqual(doc.call("PUT", "/api/demo-state/01", {"state": state})[0], 200)
        s, b, _ = doc.call("GET", "/api/demo-state/01")
        self.assertEqual(b["state"], state)
        self.assertEqual(doc.call("PUT", "/api/demo-state/02", {"state": {}})[0], 403, "Members are limited to their own system")
        self.assertEqual(doc.call("PUT", "/api/demo-state/01", {"wrong": 1})[0], 400)
        self.assertEqual(doc.call("DELETE", "/api/demo-state/01")[0], 200)
        self.assertIsNone(doc.call("GET", "/api/demo-state/01")[1]["state"])
        rev = self.client(); rev.login("lecturer@group30.demo")
        self.assertEqual(rev.call("GET", "/api/demo-state/07")[0], 200)
        self.assertEqual(rev.call("PUT", "/api/demo-state/07", {"state": {}})[0], 403, "Reviewers are read-only")
        adm = self.client(); adm.login("admin@group30.demo")
        self.assertEqual(adm.call("PUT", "/api/demo-state/21", {"state": {"ok": True}})[0], 200)

    def test_14_registration(self):
        c = self.client()
        body = {"name": "Test Student", "email": "Test.Student@example.test", "password": "BlueRiver2026", "system": "00"}
        self.assertEqual(c.call("POST", "/api/auth/register", {**body, "password": "short1"})[0], 422)
        self.assertEqual(c.call("POST", "/api/auth/register", {**body, "password": "testpassword99"})[0], 422, "password containing the email name")
        self.assertEqual(c.call("POST", "/api/auth/register", {**body, "password": "onlyletterspassword"})[0], 422)
        self.assertEqual(c.call("POST", "/api/auth/register", {**body, "email": "not-an-email"})[0], 422)
        self.assertEqual(c.call("POST", "/api/auth/register", {**body, "system": "22"})[0], 404)
        self.assertEqual(c.call("POST", "/api/auth/register", {**body, "name": "<script>"})[0], 422)
        s, b, h = c.call("POST", "/api/auth/register", body)
        self.assertEqual(s, 201, b)
        self.assertEqual((b["user"]["role"], b["user"]["system"], b["user"]["email"]), ("Member", "00", "test.student@example.test"))
        self.assertIn("httponly", h.get("set-cookie", "").lower())
        c.csrf = b["csrfToken"]
        # The new member can save Option 1's demo state, and only that system's.
        self.assertEqual(c.call("PUT", "/api/demo-state/00", {"state": {"cart": [{"id": "P01", "qty": 1}]}})[0], 200)
        self.assertEqual(c.call("GET", "/api/demo-state/00")[1]["state"]["cart"][0]["id"], "P01")
        self.assertEqual(c.call("PUT", "/api/demo-state/01", {"state": {}})[0], 403)
        self.assertEqual(c.call("POST", "/api/auth/register", body)[0], 400, "already signed in")
        # Same email again (any case) is refused; the password is stored as scrypt only.
        self.assertEqual(self.client().call("POST", "/api/auth/register", {**body, "email": "TEST.student@example.test"})[0], 409)
        d = self.client(); self.assertEqual(d.login("test.student@example.test", "BlueRiver2026")[0], 200)
        con = sqlite3.connect(self.db_path)
        row = con.execute("SELECT password_hash FROM core_app_user WHERE email = ?", ("test.student@example.test",)).fetchone()
        self.assertTrue(row[0].startswith("scrypt$") and "BlueRiver2026" not in row[0])
        actions = [r[0] for r in con.execute("SELECT action FROM core_audit_log")]
        self.assertIn("register", actions)

    def test_08_body_size_limit(self):
        c = self.client(); c.login("admin@group30.demo")
        big = {"state": {"x": "a" * (600 * 1024)}}
        self.assertEqual(c.call("PUT", "/api/demo-state/03", big)[0], 413)

    def test_09_admin_only_endpoints(self):
        doc = self.client(); doc.login("esi.owusu@ridgeview.demo")
        self.assertEqual(doc.call("GET", "/api/audit")[0], 403)
        self.assertEqual(doc.call("GET", "/api/users")[0], 403)
        adm = self.client(); adm.login("admin@group30.demo")
        s, b, _ = adm.call("GET", "/api/users")
        self.assertEqual(s, 200)
        self.assertEqual(len(b["users"]), 6)
        self.assertNotIn("password_hash", json.dumps(b))
        s, b, _ = adm.call("GET", "/api/audit?limit=200")
        actions = {e["action"] for e in b["entries"]}
        self.assertTrue({"login", "login_failed"} <= actions)
        self.assertNotIn("wrong-password", json.dumps(b), "passwords are never written to the audit log")
        with sqlite3.connect(self.db_path) as db, self.assertRaises(sqlite3.DatabaseError):
            db.execute("DELETE FROM core_audit_log")

    # ------------------------------------------------------------------ AI services
    def test_10_model_scoring(self):
        c = self.client()
        s, b, _ = c.call("GET", "/api/models")
        ids = {m["id"] for m in b["models"]}
        self.assertTrue({"noshow", "fraud", "grade", "occupancy", "spoilage"} <= ids)
        x = {"days_since_policy_start": 12, "claim_to_value_ratio": 0.42, "prior_claims_2y": 1, "days_to_report": 9, "night_incident": 1, "police_report": 0}
        self.assertEqual(c.call("POST", "/api/models/fraud/predict", {"features": x})[0], 401)
        c.login("admin@group30.demo")
        s, b, _ = c.call("POST", "/api/models/fraud/predict", {"features": x})
        self.assertEqual(s, 200)
        self.assertAlmostEqual(b["probability"], 0.70, delta=0.02)  # same claim as the System 14 demo (70%)
        self.assertTrue(b["flagged"])
        s, b, _ = c.call("POST", "/api/models/grade/predict", {"features": {"assignment_avg": 66, "quiz_avg": 61, "attendance_pct": 84, "lessons_completed_pct": 72, "late_submissions": 1}})
        self.assertAlmostEqual(b["prediction"], 54.2, delta=0.3)  # System 21 demo student
        self.assertLess(b["low"], b["prediction"])
        self.assertEqual(c.call("POST", "/api/models/fraud/predict", {"features": {**x, "extra": 1}})[0], 422)
        self.assertEqual(c.call("POST", "/api/models/fraud/predict", {"features": {**x, "night_incident": "yes"}})[0], 422)
        self.assertEqual(c.call("POST", "/api/models/nope/predict", {"features": {}})[0], 404)

    def test_11_model_parity_with_browser(self):
        npx = shutil.which("npx")
        if not npx or not (ROOT / "frontend" / "node_modules").exists():
            self.skipTest("Node.js and frontend dependencies needed for the parity check")
        sys.path.insert(0, str(BACKEND))
        from app.models import ModelRegistry
        reg = ModelRegistry([BACKEND / "app" / "ai_services" / "models", BACKEND / "app" / "ai_services" / "hospital"])
        rnd = random.Random(30)
        cases, files = [], {}
        for d in (BACKEND / "app" / "ai_services" / "models", BACKEND / "app" / "ai_services" / "hospital"):
            for f in d.glob("*_model.json"):
                files[f.stem.removesuffix("_model")] = str(f)
        for mid, f in sorted(files.items()):
            for _ in range(5):
                x = {feat: round(rnd.uniform(0, 50), 3) for feat in reg.models[mid]["features"]}
                cases.append((mid, f, x))
        out = subprocess.run([npx, "tsx", "scripts/score-models.ts"], cwd=ROOT / "frontend", input=json.dumps([{"file": f, "x": x} for _, f, x in cases]),
                             capture_output=True, text=True, timeout=120, check=True)
        browser = json.loads(out.stdout)
        for (mid, _, x), b in zip(cases, browser):
            api = reg.predict(mid, x)
            key = "probability" if "probability" in api else "prediction"
            self.assertAlmostEqual(api[key], b[key], places=9, msg=f"{mid} {x}")
        self.assertEqual(len(browser), 5 * len(files))

    def test_12_llm_adapter_disabled_by_default(self):
        c = self.client(); c.login("esi.owusu@ridgeview.demo")
        s, b, _ = c.call("POST", "/api/llm", {"task": "tutor_rephrase", "text": "A data store holds data at rest."})
        self.assertEqual(s, 503)
        self.assertIn("rule-based", b["error"])
        rev = self.client(); rev.login("lecturer@group30.demo")
        self.assertEqual(rev.call("POST", "/api/llm", {"task": "x", "text": "y"})[0], 403)

    # ------------------------------------------------------------------ sessions end
    def test_13_logout_and_expiry(self):
        c = self.client(); c.login("kojo.asare@ridgeview.demo")
        token = next(ck.value for ck in c.jar if ck.name == "g30_session")
        self.assertEqual(c.call("POST", "/api/auth/logout")[0], 200)
        self.assertIsNone(c.call("GET", "/api/auth/me")[1]["user"])
        replay = self.client()
        replay.opener.addheaders = [("Cookie", f"g30_session={token}")]
        self.assertIsNone(replay.call("GET", "/api/auth/me")[1]["user"], "a logged-out token cannot be replayed")
        c2 = self.client(); c2.login("kojo.asare@ridgeview.demo")
        with sqlite3.connect(self.db_path) as db:
            db.execute("UPDATE core_session SET expires_at = '2000-01-01T00:00:00.000000+00:00'")
        self.assertIsNone(c2.call("GET", "/api/auth/me")[1]["user"], "expired sessions are rejected")

    def test_99_login_rate_limit(self):
        c = self.client()
        codes = [c.login("hospital.admin@ridgeview.demo", f"guess-{i}")[0] for i in range(6)]
        self.assertEqual(codes[:5], [401] * 5)
        s, b, h = c.login("hospital.admin@ridgeview.demo", f"guess-6")
        self.assertEqual(s, 429)
        self.assertTrue(int(h["retry-after"]) > 0)
        self.assertEqual(c.login("hospital.admin@ridgeview.demo")[0], 429, "even the right password waits once locked")


class ConfigTest(unittest.TestCase):
    def test_production_refuses_unsafe_settings(self):
        sys.path.insert(0, str(BACKEND))
        from app.config import get_settings
        saved = dict(os.environ)
        try:
            os.environ.update(ENVIRONMENT="production", DATABASE_URL="sqlite:///x.db", COOKIE_SECURE="1")
            with self.assertRaises(RuntimeError):
                get_settings()
            os.environ.update(DATABASE_URL="postgresql://u:p@db/x", COOKIE_SECURE="0")
            with self.assertRaises(RuntimeError):
                get_settings()
            os.environ.update(COOKIE_SECURE="1")
            s = get_settings()
            self.assertFalse(s.seed_demo_accounts, "no demo accounts in production unless explicitly enabled")
        finally:
            os.environ.clear(); os.environ.update(saved)

    def test_password_hashing(self):
        sys.path.insert(0, str(BACKEND))
        from app.security import hash_password, verify_password
        h = hash_password("correct horse battery")
        self.assertTrue(verify_password("correct horse battery", h))
        self.assertFalse(verify_password("correct horse batterY", h))
        self.assertFalse(verify_password("x", "plaintext"))
        with self.assertRaises(ValueError):
            hash_password("short")


if __name__ == "__main__":
    unittest.main()
