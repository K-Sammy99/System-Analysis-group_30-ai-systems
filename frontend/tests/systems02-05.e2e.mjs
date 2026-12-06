// Browser tests for Systems 02–05: environment, deck and each demo's main workflow.
// Usage: npm run build && node tests/systems02-05.e2e.mjs [screenshotDir]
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
}).listen(4175);
const base = 'http://localhost:4175/';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\./.test(m.location()?.url || '')) errors.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const open = async (hash) => { await page.goto('about:blank'); await page.goto(base + hash); await page.waitForTimeout(400); };
const toast = async (text) => page.locator(`.toast:has-text("${text}")`).first().waitFor({ timeout: 3000 }).then(() => true).catch(() => false);

// ---------- Common: environment + deck for each system
for (const n of ['02', '03', '04', '05']) {
  await open(`#/systems/${n}`);
  await page.waitForSelector('.env-section');
  const secs = await page.locator('.env-section').count();
  const svgs = await page.locator('.env-section .diagram__canvas > svg').count();
  check(`${n}: 19 sections and 6 diagrams`, secs === 19 && svgs === 6, `${secs} / ${svgs}`);
  await open(`#/present/${n}`);
  await page.waitForSelector('.slide');
  for (let k = 0; k < 12; k++) await page.keyboard.press('ArrowRight');
  check(`${n}: deck reaches slide 13`, (await page.locator('.player__count').textContent()) === '13 / 13');
  await open(`#/present/${n}?slide=11`);
  await page.click('[data-demo-link]');
  await page.waitForSelector('.presenter-bar');
  await page.click('.presenter-bar a');
  await page.waitForSelector('.slide');
  check(`${n}: slide 11 ↔ live demo round trip`, (await page.locator('.player__count').textContent()) === '11 / 13');
}
await page.evaluate(() => localStorage.clear());

// ---------- 02 Agriculture
await open('#/systems/02/demo?role=farmer');
await page.click('.leaf[title="Maize leaf with ragged holes"]');
await page.click('button:has-text("Scan leaf")');
await page.waitForSelector('.colour-bars');
const affected = await page.locator('.colour-bars span').nth(2).textContent();
check('02: sample scan shows label and real colour analysis', (await page.locator('.result__head strong').textContent()).includes('armyworm') && /\d+%/.test(affected), affected);
await page.setInputFiles('input[type=file]', { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
check('02: non-image upload rejected', await toast('Unsupported file'));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAGklEQVR4nGNgYGD4z0AEYBxVSF+FAAAMbQEAt8rD0wAAAABJRU5ErkJggg==', 'base64');
await page.setInputFiles('input[type=file]', { name: 'leaf.png', mimeType: 'image/png', buffer: png });
await page.click('button:has-text("Scan leaf")');
await page.waitForSelector('.result__head');
check('02: uploaded photo goes to agronomist', (await page.locator('.result__head span').last().textContent()).includes('Awaiting agronomist'));
const firstRow = await page.locator('.rain-inputs input').first();
await firstRow.fill('30');
check('02: irrigation plan reacts to forecast (day 1 skipped)', (await page.locator('.forecast-box, table.data-table--compact tbody tr').first().textContent()).includes('Skip'));
await page.click('.chip:has-text("How do I treat armyworm?")');
check('02: assistant answers from approved library', (await page.locator('.chat__a').last().textContent()).includes('neem'));
await page.click('.role-tab:has-text("Agronomist")');
const before = await page.locator('.review-list > li').count();
await page.locator('.review-list > li').first().locator('select').selectOption('Fall armyworm damage');
check('02: agronomist corrects a scan', (await page.locator('.review-list > li').count()) === before - 1 && await toast('corrected'));
await page.fill('textarea', 'Fall armyworm spotted near Techiman. Scout maize whorls every 3 days.');
await page.click('button:has-text("Send alert")');
check('02: pest alert broadcast', await toast('Alert sent'));
await page.click('.role-tab:has-text("Produce Buyer")');
const t0 = await page.locator('.result__head strong').textContent();
await page.locator('input[type=range]').first().fill('120');
const t1 = await page.locator('.result__head strong').textContent();
check('02: what-if fertiliser changes yield forecast', t0 !== t1, `${t0} → ${t1}`);
await page.fill('input[inputmode=decimal] >> nth=0', '999');
await page.click('button:has-text("Pre-book")');
check('02: over-booking rejected', await toast('Not enough forecast volume'));
await page.fill('input[inputmode=decimal] >> nth=0', '4');
await page.click('button:has-text("Pre-book")');
check('02: harvest pre-booked', await toast('Harvest pre-booked'));
await page.screenshot({ path: `${shots}/02-buyer.png` });

// ---------- 03 Logistics
await open('#/systems/03/demo');
await page.selectOption('select >> nth=0', 'V4');
await page.click('button:has-text("Optimise route")');
const saved = await page.locator('.risk__row strong').nth(2).textContent();
check('03: route optimised with km saved', /km/.test(saved) && !saved.startsWith('0.0'), saved);
await page.waitForTimeout(1700);
await page.screenshot({ path: `${shots}/03-route.png` });
await page.click('button:has-text("Dispatch trip")');
check('03: trip dispatched', await toast('Trip dispatched'));
await page.click('.role-tab:has-text("Driver")');
await page.click('button:has-text("Drive to next stop")');
await page.waitForSelector('input[placeholder="Name of the person receiving"]');
await page.click('button:has-text("Confirm delivery")');
check('03: POD requires recipient', await toast('Recipient name required'));
await page.fill('input[placeholder="Name of the person receiving"]', 'Mary Owusu');
await page.click('button:has-text("Confirm delivery")');
check('03: delivery recorded', await toast('Delivery recorded'));
check('03: stop list shows ETA for remaining stops', (await page.locator('.stop-list li').nth(1).textContent()).includes('ETA'));
const delivered = await page.locator('.stop-list li.is-done').count();
await page.click('.role-tab:has-text("Customer")');
const pending = await page.evaluate(() => JSON.parse(localStorage.getItem('g30-demo-03-v1')).orders.find((o) => o.status === 'Out for delivery').tracking);
await page.fill('input[aria-label="Tracking number"]', pending);
await page.click(".chat__form button[type=submit]");
const win = await page.locator('.result__head strong').textContent();
check('03: customer sees predicted arrival window', /–/.test(win), win);
await page.check('label:has-text("raining") input');
check('03: rain updates prediction', (await page.locator('.result__head strong').textContent()) !== win);
await page.fill('input[aria-label="Tracking number"]', 'XX-0000'); await page.click(".chat__form button[type=submit]");
check('03: unknown tracking number handled', await toast('not found'));
await page.click('.role-tab:has-text("Fleet manager")');
check('03: fleet KPIs reflect delivery', (await page.locator('.kpi__value').nth(1).textContent()).startsWith(String(delivered)));
const row = page.locator('tbody tr', { hasText: 'GT-4821-24' });
await row.locator('input[type=date]').fill(new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10));
await row.locator('button:has-text("Schedule")').click();
check('03: service scheduled from maintenance alert', await toast('Service scheduled'));

// ---------- 04 E-learning
await open('#/systems/04/demo');
await page.click('button:has-text("Start 6-question quiz")');
const diffs = [];
for (let k = 0; k < 6; k++) {
  const meta = await page.locator('.quiz .muted').textContent();
  diffs.push(Number(meta.match(/difficulty ([+-]?[\d.]+)/)[1]));
  await page.locator('.quiz__opts button').nth(1).click();
  await page.click('button:has-text("Submit answer")');
}
check('04: adaptive quiz completes and difficulty adapts', (await toast('Quiz complete')) && new Set(diffs).size > 3, diffs.join(', '));
await page.click('.chip:has-text("What is a transitive dependency?")');
check('04: tutor cites slide 14', (await page.locator('.chat__a').first().textContent()).includes('Slide 14'));
await page.fill('textarea', 'Too short');
await page.click('button:has-text("Submit") >> nth=-1');
check('04: short answer validation', await toast('Answer too short'));
await page.fill('textarea', 'A 2NF table has no partial dependency but can have a transitive dependency where a non-key attribute depends on another non-key attribute, for example dept_name on dept_id, so we split it into a separate table.');
await page.click('button:has-text("Submit") >> nth=-1');
await page.click('.role-tab:has-text("Lecturer")');
const last = page.locator('.review-list > li').last();
const sug = await last.locator('b').first().textContent();
check('04: lecturer sees suggested mark for new answer', /^(8|9|10)\/10$/.test(sug), sug);
await last.locator('button:has-text("Confirm")').click();
check('04: lecturer confirms mark', await toast('Mark released'));
await page.click('.role-tab:has-text("Advisor")');
check('04: highest-risk student listed first', (await page.locator('tbody tr').first().textContent()).includes('Kojo Antwi'));
await page.fill('textarea', 'Met Kojo, agreed weekly study plan.');
await page.click('button:has-text("Save")');
check('04: intervention recorded', await toast('Intervention recorded'));

// ---------- 05 Microfinance
await open('#/systems/05/demo');
await page.fill('input[value="GHA-724551093-2"]', 'GHA-12');
await page.click('button:has-text("Submit application")');
check('05: Ghana Card format validated', (await page.locator('.field-error').first().textContent()).includes('GHA-'));
await page.fill('label:has-text("Ghana Card") input', 'GHA-724551093-2');
const [csvDl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Sample CSV")')]);
const csvPath = `${shots}/${csvDl.suggestedFilename()}`; await csvDl.saveAs(csvPath);
await page.setInputFiles('input[type=file]', csvPath);
check('05: CSV statement parsed', await toast('Statement read'));
await page.click('button:has-text("Submit application")');
check('05: application submitted', await toast('Application submitted'));
await page.click('.role-tab:has-text("Credit officer")');
const score = Number(await page.locator('.result__head strong').textContent());
check('05: scorecard shows 300–850 score', score >= 300 && score <= 850, String(score));
check('05: genuine statement passes checks', (await page.locator('.concepts--block li.bad').count()) === 0);
await page.click('button:has-text("Decline")');
check('05: decline needs a reason', await toast('A reason is required'));
await page.click('button:has-text("Approve GHS")');
check('05: officer approves', await toast('Loan approved'));
await page.click('.chip:has-text("Kofi Mensah")');
check('05: edited statement flagged for enhanced review', (await page.locator('.concepts--block li.bad').count()) >= 1 && (await page.locator('button:has-text("Approve GHS")').isDisabled()));
await page.screenshot({ path: `${shots}/05-officer.png` });
await page.click('.role-tab:has-text("Loan applicant")');
check('05: applicant sees approved offer', await page.locator('.offer').isVisible());
await page.click('.chip:has-text("What if I pay late?")');
check('05: advisor explains late payment with figures', (await page.locator('.offer .chat__a').last().textContent()).includes('GHS'));
await page.click('.role-tab:has-text("Risk manager")');
await page.fill('label:has-text("Minimum credit score") input', '900');
await page.click('button:has-text("Save policy")');
check('05: policy range validated', await toast('Out of range'));
await page.locator('tbody tr').first().locator('button:has-text("Send reminder")').click();
check('05: reminder sent to at-risk loan', await toast('Reminder sent'));

// Mobile overflow check on each demo
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.route(/fonts\./, (r) => r.abort());
for (const n of ['02', '03', '04', '05']) {
  await m.goto(base + `#/systems/${n}/demo`); await m.waitForSelector('.demo'); await m.waitForTimeout(300);
  check(`${n}: no horizontal overflow at 390 px`, await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
}
check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} Systems 02–05 checks passed`);
process.exit(failed ? 1 : 0);
