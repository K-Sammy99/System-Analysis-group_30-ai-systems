// Browser tests with the real backend: the API serves the built frontend on one origin, sign-in is
// checked by the server, and demo state is saved to the database and restored in another browser.
// Usage: npm run build && node tests/server.e2e.mjs   (needs Python with backend/requirements.txt)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };
const port = await new Promise((r) => { const s = createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const tmp = mkdtempSync(join(tmpdir(), 'g30srv-'));
const backend = resolve('..', 'backend');
const python = process.env.PYTHON || 'python3';
const api = spawn(python, ['-m', 'uvicorn', 'app.main:app', '--port', String(port), '--log-level', 'warning'], {
  cwd: backend, stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: `sqlite:///${join(tmp, 'e2e.sqlite3')}`, FRONTEND_DIST: resolve('dist'), ENVIRONMENT: 'development', SEED_DEMO_ACCOUNTS: '1', ALLOWED_ORIGINS: `http://127.0.0.1:${port}` },
});
const base = `http://127.0.0.1:${port}/`;
for (let i = 0; i < 100; i++) { try { if ((await fetch(base + 'api/health')).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 150)); }

const browser = await chromium.launch();
const errors = [];
const newPage = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|401|403|409|Unauthorized|Forbidden|Conflict/.test(m.text() + (m.location()?.url || ''))) errors.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return page;
};
const toast = (page, text) => page.locator(`.toast:has-text("${text}")`).first().waitFor({ timeout: 4000 }).then(() => true).catch(() => false);
const signIn = async (page, email, password = 'Demo@2026') => {
  await page.goto(base + '#/login');
  await page.waitForSelector('.auth-mode[data-mode="server"]');
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', password);
  await page.click('form button[type=submit]');
};

try {
  const page = await newPage();
  await page.goto(base);
  await page.waitForSelector('main h1');
  check('served by the API under its CSP (no blocked scripts or errors)', errors.length === 0, errors.join(' | '));
  const csp = (await (await fetch(base)).headers).get('content-security-policy') || '';
  check('HTML response carries a Content-Security-Policy', csp.includes("default-src 'self'") && csp.includes("'sha256-"));

  await page.goto(base + '#/login');
  await page.waitForSelector('.auth-mode[data-mode="server"]');
  check('login page detects the server', (await page.locator('.auth-mode').textContent()).includes('Server sign-in'));
  await signIn(page, 'esi.owusu@ridgeview.demo', 'wrong-password');
  await page.waitForSelector('.field-error');
  check('wrong password rejected by the API', (await page.locator('.field-error').textContent()).includes('incorrect'));

  await signIn(page, 'admin@group30.demo');
  check('administrator signed in by the server', await toast(page, 'Checked by the server'));
  const cookies = await page.context().cookies();
  const session = cookies.find((c) => c.name === 'g30_session');
  check('session cookie is HttpOnly and not readable by the page', !!session && session.httpOnly && (await page.evaluate(() => document.cookie)).indexOf('g30_session') === -1);

  // Change System 12 demo state as the administrator and check it is saved on the server
  await page.goto(base + '#/systems/12/demo?role=client');
  await page.waitForSelector('[data-sync="saved"]');
  check('demo shows server sync', true);
  await page.click('button:has-text("Load sample contract")');
  await page.click('button:has-text("Analyse contract")');
  await toast(page, 'Contract analysed');
  await page.waitForSelector('[data-sync="saved"]', { timeout: 6000 });
  const saved = await page.evaluate(async () => (await (await fetch('api/demo-state/12')).json()).state);
  check('demo change saved to the database', saved?.contracts?.some((c) => c.title === 'Supply and services agreement'));

  // A fresh browser (empty localStorage) restores the state from the server after sign-in
  const page2 = await newPage();
  await signIn(page2, 'admin@group30.demo');
  await toast(page2, 'Checked by the server');
  await page2.goto(base + '#/systems/12/demo?role=client');
  await page2.waitForSelector('[data-sync="saved"]');
  await page2.waitForSelector('.flag-list li');
  check('state follows the user to another browser', (await page2.locator('.flag-list li').count()) === 7);

  // Reset clears the server copy too
  await page2.click('button:has-text("Reset demo")');
  await page2.locator('button:has-text("Reset")').last().click();
  await page2.waitForTimeout(500);
  const after = await page2.evaluate(async () => (await (await fetch('api/demo-state/12')).json()).state);
  check('reset removes the server copy', after === null);

  // Roles: a System 01 member stays local in other systems; a reviewer is read-only
  const page3 = await newPage();
  await signIn(page3, 'esi.owusu@ridgeview.demo');
  await toast(page3, 'Checked by the server');
  await page3.goto(base + '#/systems/05/demo');
  await page3.waitForSelector('[data-sync]');
  check('member of System 01 keeps System 05 in the browser only', (await page3.getAttribute('[data-sync]', 'data-sync')) === 'local');
  const forbidden = await page3.evaluate(async () => (await fetch('api/demo-state/05')).status);
  check('API refuses another system’s data to a member', forbidden === 403);
  await page3.goto(base + '#/systems/01/demo');
  await page3.waitForSelector('[data-sync="saved"]');
  check('member’s own system syncs with the server', true);

  const page4 = await newPage();
  await signIn(page4, 'lecturer@group30.demo');
  await toast(page4, 'Checked by the server');
  await page4.goto(base + '#/systems/07/demo');
  await page4.waitForSelector('[data-sync="read-only"]');
  check('reviewer sees server copies read-only', true);

  // Sign out ends the server session
  await page.goto(base + '#/login');
  await page.click('button:has-text("Sign out")');
  await page.waitForTimeout(300);
  const me = await page.evaluate(async () => (await (await fetch('api/auth/me')).json()).user);
  check('sign out ends the server session', me === null);
  // Registration through the website, checked by the server
  const page5 = await newPage();
  await page5.goto(base + '#/register');
  await page5.waitForSelector('[data-register] .auth-mode[data-mode="server"]');
  await page5.fill('[data-register] input >> nth=0', 'Kweku Mensah');
  await page5.fill('[data-register] input >> nth=1', 'kweku.mensah@example.test');
  await page5.fill('[data-register] input >> nth=2', 'BlueRiver2026');
  await page5.fill('[data-register] input >> nth=3', 'BlueRiver2026');
  await page5.locator('[data-register] select').selectOption('00');
  await page5.click('[data-register] button[type=submit]');
  check('registration on the server creates an account and opens its demo', await toast(page5, 'Account created') && (await page5.waitForURL(/#\/systems\/00\/demo/).then(() => true).catch(() => false)));
  await page5.waitForSelector('[data-sync="saved"]', { timeout: 6000 }).catch(() => null);
  const who = await page5.evaluate(async () => (await (await fetch('api/auth/me')).json()).user);
  check('the new member is signed in and saves Option 1 to the server', who?.role === 'Member' && who?.system === '00' && (await page5.getAttribute('[data-sync]', 'data-sync')) === 'saved', JSON.stringify(who));
  const dup = await newPage();
  await dup.goto(base + '#/register');
  await dup.waitForSelector('[data-register] .auth-mode[data-mode="server"]');
  await dup.fill('[data-register] input >> nth=0', 'Kweku Mensah');
  await dup.fill('[data-register] input >> nth=1', 'KWEKU.mensah@example.test');
  await dup.fill('[data-register] input >> nth=2', 'BlueRiver2026');
  await dup.fill('[data-register] input >> nth=3', 'BlueRiver2026');
  await dup.click('[data-register] button[type=submit]');
  check('a second account with the same email is refused', (await dup.locator('[data-register] [role=alert]').textContent()).includes('already exists'));
  check('no runtime errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  check('server e2e ran to completion', false, String(e).slice(0, 300));
} finally {
  await browser.close();
  api.kill();
}
const pass = results.filter(Boolean).length;
console.log(`\n${pass}/${results.length} server checks passed`);
process.exit(pass === results.length ? 0 : 1);
