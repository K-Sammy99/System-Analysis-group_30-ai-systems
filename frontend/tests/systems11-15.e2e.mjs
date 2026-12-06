// Browser tests for Systems 11–15: environment, deck and each demo's main workflow.
// Usage: npm run build && node tests/systems11-15.e2e.mjs [screenshotDir]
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
}).listen(4177);
const base = 'http://localhost:4177/';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\./.test(m.location()?.url || '')) errors.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const open = async (hash) => { await page.goto('about:blank'); await page.goto(base + hash); await page.waitForTimeout(400); };
const toast = async (text) => page.locator(`.toast:has-text("${text}")`).first().waitFor({ timeout: 3000 }).then(() => true).catch(() => false);

// ---------- Common: environment + deck for each system
for (const n of ['11', '12', '13', '14', '15']) {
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

const state = (n) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), `g30-demo-${n}-v1`);

// ---------- 11 Energy
await open('#/systems/11/demo?role=consumer');
check('11: bill forecast over budget shown', (await page.locator('.alert--warn').first().textContent()).includes('over your budget'));
await page.fill('label:has-text("Monthly budget") input', '10');
await page.click('button:has-text("Save budget")');
check('11: budget validated', await toast('Budget must be'));
await page.fill('label:has-text("Monthly budget") input', '700');
await page.click('button:has-text("Save budget")');
check('11: budget saved and forecast now within budget', await toast('Budget saved') && (await page.locator('.alert--ok').count()) >= 1);
await page.click('button:has-text("Report power outage")');
check('11: outage reported', await toast('Outage reported'));
await page.click('.role-tab:has-text("Grid engineer")');
check('11: load forecast flags hours above 90%', (await page.locator('.alert--warn').first().textContent()).includes('above 90%'));
await page.click('button:has-text("Simulate storm fault")');
check('11: fault located at transformer T3', (await page.locator('.result__head strong').textContent()).trim() === 'T3', await page.locator('.result__head').textContent());
await page.click('button:has-text("Dispatch crew")');
check('11: crew dispatched', await toast('Crew dispatched'));
await page.click('button:has-text("Mark restored")');
check('11: supply restored and customers notified', await toast('Supply restored'));
await page.click('.role-tab:has-text("Utility admin")');
const top11 = await page.locator('.list-rows__block').first().textContent();
check('11: tampered meters ranked first', /M-1030[25]/.test(top11), top11.slice(0, 40));
check('11: transformer T2 shows high loss', (await page.locator('tbody tr:has-text("T2")').textContent()).includes('High'));
await page.locator('button:has-text("Record inspection")').first().click();
await page.click('button:has-text("Save inspection")');
check('11: inspection needs notes', await toast('Add inspection notes'));
await page.fill('label:has-text("Notes") input', 'Neutral bypass cable found behind the meter box');
await page.click('button:has-text("Save inspection")');
check('11: inspection recorded', await toast('Inspection recorded'));
await page.screenshot({ path: `${shots}/11-admin.png` });

// ---------- 12 Legal
await open('#/systems/12/demo?role=client');
await page.click('button:has-text("Analyse contract")');
check('12: empty contract rejected', await toast('Contract text too short'));
await page.setInputFiles('input[type=file]', { name: 'nda.txt', mimeType: 'text/plain', buffer: Buffer.from('1. Term. This agreement shall automatically renew each year.\n'.repeat(5)) });
check('12: TXT contract read', await toast('Document read'));
await page.click('button:has-text("Load sample contract")');
await page.click('button:has-text("Analyse contract")');
check('12: sample analysed', await toast('Contract analysed'));
check('12: 4 high and 3 medium risks flagged', (await page.locator('.flag-list li').count()) === 7 && (await page.locator('.alert--danger').first().textContent()).includes('4 high'));
check('12: plain summary and key dates shown', (await page.locator('.seq--single li').count()) >= 3 && (await page.locator('.demo').textContent()).includes('2027'));
await page.click('button:has-text("Request lawyer review")');
check('12: review requested', await toast('Review requested'));
await page.click('.role-tab:has-text("Lawyer")');
await page.click('button:has-text("Sign off review")');
check('12: sign-off blocked until high risks decided', await toast('Decide every high-risk flag'));
const sels = page.locator('.review-clauses select');
for (let i = 0; i < await sels.count(); i++) await sels.nth(i).selectOption(i === 1 ? 'Accept risk' : 'Replace with standard clause');
check('12: standard clause suggestions shown', (await page.locator('.match').count()) >= 3);
await page.fill('[aria-label="Search clause library"]', 'get out of the contract early');
check('12: library search understands everyday wording', (await page.locator('.list-rows__block').first().textContent()).includes('termination'));
await page.click('button:has-text("Sign off review")');
check('12: review signed off', await toast('Review signed off'));
await page.click('.role-tab:has-text("Compliance")');
check('12: deadlines from contract on calendar', (await page.locator('.list-rows').first().textContent()).includes('non-renewal'));
check('12: overdue obligation flagged', (await page.locator('.status-tag:has-text("Overdue")').count()) >= 1);
await page.locator('button:has-text("Mark done")').first().click();
await page.click('form button:has-text("Save")');
check('12: completion needs evidence', await toast('Add evidence'));
await page.fill('label:has-text("Evidence") input', 'Certificate FS-2026-118 uploaded');
await page.click('form button:has-text("Save")');
check('12: obligation completed', await toast('Obligation completed'));
await page.screenshot({ path: `${shots}/12-compliance.png` });

// ---------- 13 Waste
await open('#/systems/13/demo?role=citizen');
await page.click('.chip:has-text("pure water sachets")');
check('13: guide answers sachet question', (await page.locator('.guide-answer').textContent()).includes('Water sachets'));
await page.fill('[aria-label="Ask the recycling guide"]', 'spaceship parts');
await page.click('button:has-text("Ask")');
check('13: unknown item logged for staff', (await page.locator('.alert--warn').textContent()).includes('Not in the guide'));
await page.click('button:has-text("Send report")');
check('13: dumping report sent', await toast('Report sent'));
await page.click('.role-tab:has-text("Truck driver")');
check('13: only bins that need collection selected', (await page.locator('.kpi').first().textContent()).includes('7 of 16'));
await page.click('button:has-text("Start route")');
check('13: route started', await toast('Route started'));
await page.locator('button:has-text("Collected")').first().click();
check('13: collection confirmed', (await page.locator('.seq li.is-done').count()) === 1);
await page.screenshot({ path: `${shots}/13-driver.png` });
await page.click('.role-tab:has-text("Plant operator")');
await page.waitForSelector('button:has-text("Sort next item"):not([disabled])', { timeout: 8000 });
let manual13 = 0;
for (let i = 0; i < 10; i++) {
  if (await page.locator('.alert--warn button:has-text("Glass")').count()) { await page.click('.alert--warn button:has-text("Glass")'); manual13++; }
  await page.click('button:has-text("Sort next item")');
  await page.waitForTimeout(150);
}
const ws = await state('13');
const KINDS = ['PET plastic', 'Aluminium', 'Cardboard', 'Glass', 'Organic'];
const auto = ws.sorts.filter((x) => !x.manual);
const truth = (id) => { const n = Number(id.slice(3)) - 200; return n % 7 === 4 ? 'Glass' : KINDS[(n * 3) % 5]; };
const correct = auto.filter((x) => x.ai === truth(x.id)).length;
check('13: vision sorter classifies items from pixels (auto-sorted all correct)', auto.length >= 6 && correct === auto.length, `${correct}/${auto.length} auto, ${manual13} manual`);
check('13: uncertain items diverted to a picker', manual13 >= 1 || (await page.locator('.alert--warn:has-text("Uncertain")').count()) >= 1);
const hot = await page.locator('.list-rows__block').first().textContent();
check('13: repeat drain hotspot ranked first', hot.includes('Ashaley Botwe') && hot.includes('repeat site'), hot.slice(0, 80));
await page.locator('button:has-text("Dispatch clean-up")').first().click();
check('13: clean-up dispatched', await toast('Clean-up dispatched'));

// ---------- 14 Insurance
await open('#/systems/14/demo?role=holder');
await page.click('button:has-text("Get quote")');
check('14: quote shows every rating factor', (await page.locator('.quote-box').textContent()).includes('No-claim discount') && (await page.locator('.quote-box').textContent()).includes('3,950'));
await page.fill('label:has-text("Driver age") input', '15');
await page.click('button:has-text("Get quote")');
check('14: quote inputs validated', await toast('Check driver details'));
await page.click('button:has-text("Submit claim")');
check('14: small scratch claim approved and paid instantly', await toast('Claim approved and paid'));
check('14: estimate repairs the rear door', (await page.locator('.data-table').last().textContent()).includes('Repair'));
await page.click('.photo-pick label:has-text("Front collision")');
await page.fill('label:has-text("What happened?") input', 'Hit a stationary car at a junction in Osu');
await page.click('button:has-text("Submit claim")');
check('14: large claim routed to adjuster', await toast('Claim sent to the adjuster'));
check('14: front panels replaced in estimate', (await page.locator('.data-table').last().textContent()).match(/Replace/g)?.length === 2);
await page.click('.role-tab:has-text("Claims adjuster")');
await page.locator('.list-rows li').last().locator('button:has-text("Open")').click();
await page.click('button:has-text("Decline")');
check('14: decline needs a reason', await toast('A reason is required'));
await page.click('button:has-text("Approve & pay")');
check('14: adjuster approves and pays', await toast('Claim approved and paid'));
await page.click('.role-tab:has-text("Fraud investigator")');
const cases = await page.locator('.demo-panel:has-text("Links to other claims")').count();
const txt14 = await page.locator('.demo').textContent();
check('14: high-risk claims with shared garage and witness links', cases === 2 && txt14.includes('same garage') && txt14.includes('same witness phone'), `${cases} cases`);
await page.locator('button:has-text("Confirm fraud")').first().click();
check('14: findings required', await toast('Record your findings'));
await page.locator('label:has-text("Findings") input').first().fill('Garage invoice dated two days before the claimed accident');
await page.locator('button:has-text("Confirm fraud")').first().click();
check('14: fraud confirmed by investigator', await toast('Fraud confirmed'));
await page.screenshot({ path: `${shots}/14-investigator.png` });

// ---------- 15 Events
await open('#/systems/15/demo?role=attendee');
check('15: recommendations match interests', (await page.locator('.list-rows__block').first().textContent()).includes('Harmattan Beats'));
await page.fill('label:has-text("MoMo number") input', '1234');
await page.click('button:has-text("Pay with MoMo")');
check('15: invalid MoMo rejected', await toast('valid Ghana mobile-money'));
await page.fill('label:has-text("MoMo number") input', '024 555 0192');
for (let i = 0; i < 12; i++) { await page.mouse.move(200 + i * 40, 300 + (i % 3) * 30, { steps: 6 }); await page.waitForTimeout(1300); }
await page.click('button:has-text("Pay with MoMo")');
check('15: human purchase confirmed with e-tickets', await toast('Tickets confirmed') && (await page.locator('.ticket-code').count()) === 2);
const myCode = (await page.locator('.ticket-code').first().textContent()).trim();
await page.click('.role-tab:has-text("Event organiser")');
check('15: sales forecast for every event', (await page.locator('tbody tr').count()) === 6);
await page.click('button:has-text("Simulate bot burst")');
check('15: bot orders held', await toast('suspicious orders held'));
await page.click('button:has-text("Cancel all")');
check('15: bot orders cancelled by organiser', (await page.locator('.kpi:has-text("Cancelled")').textContent()).includes('6'));
await page.click('.role-tab:has-text("Gate security")');
await page.click('button:has-text("Apply plan")');
check('15: gate plan applied', await toast('Gate plan applied'));
await page.fill('[aria-label="Ticket code"]', 'HBF-1003');
await page.click('button:has-text("Scan")');
check('15: reused ticket rejected', await toast('Ticket already used'));
await page.fill('[aria-label="Ticket code"]', myCode);
await page.click('button:has-text("Scan")');
check('15: own ticket admitted', await toast('Valid ticket'));
await page.click('button:has-text("Scan")');
check('15: same ticket rejected on second scan', await toast('Ticket already used'));
await page.screenshot({ path: `${shots}/15-security.png` });

// Mobile overflow check on each demo
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.route(/fonts\./, (r) => r.abort());
for (const n of ['11', '12', '13', '14', '15']) {
  await m.goto(base + `#/systems/${n}/demo`); await m.waitForSelector('.demo'); await m.waitForTimeout(300);
  check(`${n}: no horizontal overflow at 390 px`, await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
}
check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} Systems 11–15 checks passed`);
process.exit(failed ? 1 : 0);
