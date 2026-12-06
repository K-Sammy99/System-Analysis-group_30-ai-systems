// Browser tests for System 01: environment, diagrams, demo workflows, presentation, sign-in.
// Usage: npm run build && node tests/system01.e2e.mjs [screenshotDir]
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const shots = process.argv[2] || 'test-results';
mkdirSync(shots, { recursive: true });
const server = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(4174);
const base = 'http://localhost:4174/';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\./.test(m.location()?.url || '')) errors.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const open = async (hash) => { await page.goto('about:blank'); await page.goto(base + hash); await page.waitForTimeout(500); };

// ---------- Environment
await open('#/systems/01');
await page.waitForSelector('.env-section');
check('environment has all 19 sections A–S', (await page.locator('.env-section').count()) === 19);
check('five diagrams + Gantt render as SVG', (await page.locator('.env-section .diagram__canvas > svg').count()) === 6);
const svgTexts = await page.$$eval('.env-section .diagram__canvas > svg', (els) => els.map((e) => e.textContent.length));
check('every diagram has labelled content', svgTexts.every((n) => n > 100), svgTexts.join(','));
await page.click('button[aria-label="Collapse sidebar"]');
check('sidebar collapses', await page.locator('.env-sidebar.is-collapsed').isVisible());
await page.click('button[aria-label="Expand sidebar"]');
await page.click('.env-nav a:has-text("Entity Relationship Diagram")');
const scrolled = await page.waitForFunction(() => Math.abs(document.getElementById('sec-erd').getBoundingClientRect().top) < 200, null, { timeout: 4000 }).then(() => true).catch(() => false);
check('sidebar link scrolls to ERD', scrolled);
await page.locator('#sec-erd button[aria-label="Zoom in"]').click();
check('zoom in changes scale', (await page.locator('#sec-erd .diagram__zoom').textContent()) === '120%');
const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#sec-erd button[aria-label="Download SVG"]').click()]);
check('ERD exports as SVG', dl.suggestedFilename() === '01-hospital-erd.svg');
const [dl2] = await Promise.all([page.waitForEvent('download'), page.locator('#sec-dfd1 button[aria-label="Download PNG"]').click()]);
check('DFD 1 exports as PNG', dl2.suggestedFilename() === '01-hospital-dfd1.png');
await page.locator('#sec-dfd0 button[aria-label^="Open"]').click();
check('diagram opens full screen', await page.locator('.diagram-full').isVisible());
await page.keyboard.press('Escape');
check('full screen closes with Escape', (await page.locator('.diagram-full').count()) === 0);

// ---------- Demo: patient flow
await page.evaluate(() => localStorage.clear());
await open('#/systems/01/demo');
await page.click('.role-tab:has-text("Patient")');
await page.click('button:has-text("Register new patient")');
await page.click('button:has-text("Register patient")');
check('registration validates required fields', (await page.locator('.field-error').count()) >= 3);
await page.fill('input[placeholder="e.g. Akosua Darko"]', 'Akosua Darko');
await page.fill('input[placeholder="024 123 4567"]', '024 123 4567');
await page.fill('input[type=date]', '1990-04-12');
await page.click('button:has-text("Register patient")');
check('new patient registered and selected', (await page.locator('select').first().inputValue()).startsWith('P-'));
await page.click('button:has-text("Assess my symptoms")');
check('empty symptom check is rejected', await page.locator('.toast:has-text("Select at least one symptom")').isVisible());
for (const s of ['Fever / feeling hot', 'Chills or shivering', 'Headache', 'Vomiting']) await page.check(`label:has-text("${s}") input`);
await page.fill('input[step="0.1"]', '39.3');
await page.click('button:has-text("Assess my symptoms")');
const urg = await page.locator('.result__head strong').textContent();
check('triage result shown with rules', ['Urgent', 'Routine'].includes(urg) && (await page.locator('.why summary').first().isVisible()), urg);
await page.locator('.slot').first().click();
check('no-show risk computed for chosen slot', /\d+%/.test(await page.locator('.risk__row strong').textContent()));
await page.screenshot({ path: `${shots}/demo-patient.png` });
await page.click('button:has-text("Confirm booking")');
check('booking confirmed with feedback', await page.locator('.toast:has-text("Appointment booked")').isVisible());

// ---------- Demo: doctor flow
await page.click('.role-tab:has-text("Doctor")');
const rowCount = await page.locator('.demo-panel.span-2 .data-table tbody tr').count();
check('doctor queue includes the new booking', rowCount === 6, `${rowCount} rows`);
const firstUrg = await page.locator('.data-table tbody tr').first().locator('td').nth(4).textContent();
check('queue ordered with Emergency first', firstUrg.startsWith('Emergency'));
const akosua = page.locator('.data-table tbody tr', { hasText: 'Akosua Darko' });
await akosua.locator('button:has-text("Confirm")').click();
check('clinician confirmation recorded', await page.locator('.toast:has-text("Triage confirmed")').isVisible());
await akosua.locator('button:has-text("Consult")').click();
await page.fill('input[placeholder="e.g. Uncomplicated malaria"]', 'Uncomplicated malaria');
await page.selectOption('.form-row--rx select', { label: 'Artemether-Lumefantrine 20/120 mg' });
await page.fill('input[placeholder="1 tab twice daily × 3 days"]', '4 tabs twice daily × 3 days');
await page.fill('.form-row--rx input[type=number]', '2');
await page.click('.form-row--rx button:has-text("Add")');
await page.click('button:has-text("Complete consultation")');
check('consultation completed and prescription sent', await page.locator('.toast:has-text("Consultation saved")').isVisible());
await page.click('button:has-text("Approve & release")');
check('lab summary approved by doctor', await page.locator('.toast:has-text("Lab summary released")').isVisible());

// ---------- Demo: pharmacy flow
await page.click('.role-tab:has-text("Pharmacist")');
const stockBefore = Number(await page.locator('.data-table tbody tr', { hasText: 'Artemether' }).locator('td').nth(1).textContent());
const rxCard = page.locator('.list-rows__block', { hasText: 'Uncomplicated malaria' });
await rxCard.locator('button:has-text("Verify & dispense")').click();
const stockAfter = Number(await page.locator('.data-table tbody tr', { hasText: 'Artemether' }).locator('td').nth(1).textContent());
check('dispensing decrements stock', stockAfter === stockBefore - 2, `${stockBefore} → ${stockAfter}`);
check('forecast chart rendered', await page.locator('.forecast-box svg .chart__fc-point').isVisible());
await page.locator('.data-table tbody tr', { hasText: 'Artemether' }).locator('button:has-text("Order")').click();
await page.click('button:has-text("Approve")');
check('purchase order requires and records approval', await page.locator('.toast:has-text("Purchase order approved")').isVisible());
await page.screenshot({ path: `${shots}/demo-pharmacy.png` });

// ---------- Patient sees released lab, admin sees audit
await page.click('.role-tab:has-text("Patient")');
await page.selectOption('select >> nth=0', 'P-1002');
check('patient sees doctor-approved lab summary', await page.locator('text=Approved by Dr. Esi Owusu').first().isVisible());
await page.click('.role-tab:has-text("Admin")');
check('audit log records actions', (await page.locator('.audit-log li').count()) >= 6);
await page.click('button:has-text("Reset demo")');
await page.click('.confirm-inline button:has-text("Reset")');
check('reset restores seeded data', (await page.locator('.audit-log li').count()) === 1);

// ---------- Presentation
await open('#/present/01');
await page.waitForSelector('.slide');
let titles = [];
for (let k = 0; k < 13; k++) { titles.push(await page.locator('.player__title span').textContent()); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(80); }
check('13 slides reachable by keyboard', titles.length === 13 && new Set(titles).size === 13 && (await page.locator('.player__count').textContent()) === '13 / 13');
check('speaker notes shown', (await page.locator('.player__notes p').textContent()).length > 80);
await page.click('button[aria-label="Start timer"]');
await page.waitForTimeout(1200);
check('presentation timer runs', (await page.locator('.player__timer span').textContent()) !== '00:00');
await page.click('.player__thumbs button:has-text("User interface")');
await page.click('[data-demo-link]');
await page.waitForSelector('.presenter-bar');
check('slide 11 opens demo in presenter mode without site chrome', (await page.locator('.site-header').count()) === 0);
await page.click('.presenter-bar a:has-text("Back to slide 11")');
await page.waitForSelector('.slide');
check('returns to slide 11', (await page.locator('.player__count').textContent()) === '11 / 13');
await page.emulateMedia({ media: 'print' });
await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
await page.waitForTimeout(300);
check('print layout contains 13 pages', (await page.locator('.print-page').count()) === 13);
await page.emulateMedia({ media: 'screen' });
await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
const [ppt] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('button[aria-label="Download PowerPoint"]')]);
const pptPath = `${shots}/${ppt.suggestedFilename()}`;
await ppt.saveAs(pptPath);
check('PowerPoint export downloads', ppt.suggestedFilename().endsWith('.pptx'), ppt.suggestedFilename());

// ---------- Sign-in
await open('#/login');
await page.click('.account:has-text("Dr. Esi Owusu")');
await page.click('form button[type=submit]');
await page.waitForSelector('.demo');
check('doctor sign-in opens the doctor view', (await page.locator('.role-tab.is-active').textContent()).includes('Doctor'));
check('header shows the signed-in user', (await page.locator('.user-chip').textContent()).includes('Dr.'));
await open('#/login');
check('signed-in page offers sign out', await page.locator('button:has-text("Sign out")').isVisible());
await page.click('button:has-text("Sign out")');
await page.fill('input[type=email]', 'esi.owusu@ridgeview.demo'); await page.fill('input[type=password]', 'wrong');
await page.click('form button[type=submit]');
check('wrong password is rejected', await page.locator('[role=alert]:has-text("incorrect")').isVisible());

// Mobile demo
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.route(/fonts\./, (r) => r.abort());
await m.goto(base + '#/systems/01/demo?role=patient');
await m.waitForSelector('.demo');
check('mobile demo has no horizontal overflow', await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await m.screenshot({ path: `${shots}/demo-mobile.png`, fullPage: false });
await m.goto(base + '#/present/01?slide=9');
await m.waitForSelector('.slide');
check('mobile presentation fits width', await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} System 01 checks passed`);
process.exit(failed ? 1 : 0);
