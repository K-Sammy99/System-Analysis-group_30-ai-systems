// End-to-end checks for the Group 30 platform (Phase 1 scope).
// Usage: build first, then `node tests/e2e.mjs [baseUrl] [screenshotDir]`.
// Serves dist/ itself when no baseUrl is given.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
let base = process.argv[2];
const shots = process.argv[3] || 'test-results';
mkdirSync(shots, { recursive: true });
let server;
if (!base) {
  server = createServer((req, res) => {
    const p = join('dist', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
    res.end(readFileSync(p));
  }).listen(4173);
  base = 'http://localhost:4173/';
}

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const widths = [[1440, 900, 'desktop'], [1024, 768, 'laptop'], [768, 1024, 'tablet'], [390, 844, 'mobile']];

for (const [w, h, label] of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location()?.url || '')) errors.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForSelector('.hero__title');
  // Count all 13 homepage sections
  const sections = await page.evaluate(() => ({
    header: !!document.querySelector('.site-header'), logo: !!document.querySelector('.brand .logo-mark'),
    hero: !!document.querySelector('.hero'), intro: !!document.getElementById('intro-title'),
    stats: document.querySelectorAll('.stat').length, featured: document.querySelectorAll('.card-grid--featured .system-card').length,
    directoryCards: document.querySelectorAll('#directory .system-card').length, chips: document.querySelectorAll('.chip').length,
    present: !!document.getElementById('present-title'), arch: document.querySelectorAll('.arch-layer').length,
    group: !!document.getElementById('group-title'), footer: !!document.querySelector('.site-footer'),
    hOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
  }));
  check(`[${label}] homepage sections present`, sections.header && sections.logo && sections.hero && sections.intro && sections.stats === 4 && sections.featured === 5 && sections.directoryCards === 21 && sections.chips === 9 && sections.present && sections.arch === 4 && sections.group && sections.footer, JSON.stringify(sections));
  check(`[${label}] no horizontal overflow`, !sections.hOverflow);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${shots}/home-${label}.png`, fullPage: label === 'desktop' || label === 'mobile' });
  check(`[${label}] no console errors`, errors.length === 0, errors.join(' | '));
  await page.close();
}

// Functional checks at desktop
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(base);
await page.waitForSelector('#directory');

// Search
await page.fill('#directory input[type=search]', 'vision');
let n = await page.locator('#directory .system-card').count();
check('search "vision" filters cards', n > 0 && n < 21, `${n} cards`);
await page.fill('#directory input[type=search]', 'zzzz-no-match');
check('empty state shows for no match', await page.locator('#directory .empty-state').isVisible());
await page.click('#directory .empty-state button');
check('clear filters restores 21', (await page.locator('#directory .system-card').count()) === 21);

// Category filter
await page.click('#directory .chip:has-text("Health")');
n = await page.locator('#directory .system-card').count();
check('Health category filter', n === 3, `${n} cards`);
await page.click('#directory .chip:has-text("All")');

// Tech filter
await page.selectOption('#directory select', 'OCR');
n = await page.locator('#directory .system-card').count();
check('OCR technology filter', n === 1, `${n} cards`);
await page.selectOption('#directory select', 'All');

// Quick preview modal + Escape
await page.locator('#directory .card-grid__cell').first().hover();
await page.locator('#directory .preview-trigger').first().click();
await page.locator('.modal[role=dialog]').waitFor({ timeout: 3000 }).catch(() => {});
check('preview modal opens', await page.locator('.modal[role=dialog]').isVisible());
await page.screenshot({ path: `${shots}/modal.png` });
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
check('preview modal closes on Escape', (await page.locator('.modal').count()) === 0);

// Theme toggle
const before = await page.getAttribute('html', 'data-theme');
await page.click('button[aria-label^="Switch to"]');
const after = await page.getAttribute('html', 'data-theme');
check('theme toggles', before !== after, `${before} -> ${after}`);
await page.screenshot({ path: `${shots}/home-light.png` });
await page.click('button[aria-label^="Switch to"]');

// Reduced motion toggle
await page.click('button[aria-label="Reduce motion"]');
check('reduced motion toggles', (await page.getAttribute('html', 'data-motion')) === 'reduced');
await page.click('button[aria-label="Turn animations on"]');

// Every card button resolves to a rendered page (no dead buttons)
const links = await page.$$eval('#directory .system-card a', (as) => as.map((a) => a.getAttribute('href')));
let dead = [];
for (const l of links) {
  await page.goto(base + l);
  await page.waitForSelector('main h1', { timeout: 5000 }).catch(() => {});
  const ok = await page.evaluate(() => !!document.querySelector('main h1') && !document.querySelector('main h1')?.textContent?.includes('Page not found'));
  if (!ok) dead.push(l);
}
check(`all ${links.length} card buttons reach a page`, dead.length === 0 && links.length === 63, dead.join(', '));
await page.goto(base + '#/systems/01');
await page.screenshot({ path: `${shots}/system-01.png`, fullPage: true });

// Nav links and 404
for (const p of ['#/systems', '#/present', '#/architecture', '#/about']) {
  await page.goto(base + p);
  check(`nav ${p} renders`, await page.locator('main h1').isVisible());
}
await page.goto(base + '#/nope');
check('unknown route shows not-found', (await page.locator('main h1').textContent()).includes('Page not found'));

// Keyboard: Tab reaches skip link first, then brand (fresh document so no focus is carried over)
await page.goto('about:blank');
await page.goto(base);
await page.waitForSelector('main h1');
await page.keyboard.press('Tab');
const focused = await page.evaluate(() => `${document.activeElement?.tagName}.${document.activeElement?.className}`);
check('first Tab focuses skip link', focused.endsWith('.skip-link'), focused);

// Mobile menu
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await m.goto(base);
await m.click('button[aria-label="Open menu"]');
await m.waitForTimeout(350);
check('mobile menu opens', await m.locator('.main-nav.is-open a:has-text("Presentation Centre")').isVisible());
await m.click('.main-nav a:has-text("Presentation Centre")');
await m.waitForTimeout(300);
check('mobile menu navigates', m.url().endsWith('#/present'));

check('no runtime errors during functional checks', errors.length === 0, errors.join(' | '));
await browser.close();
server?.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
