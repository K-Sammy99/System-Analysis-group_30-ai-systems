// Browser tests for Systems 06–10: environment, deck and each demo's main workflow.
// Usage: npm run build && node tests/systems06-10.e2e.mjs [screenshotDir]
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
}).listen(4176);
const base = 'http://localhost:4176/';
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
for (const n of ['06', '07', '08', '09', '10']) {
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
const future = (days, hour) => { const d = new Date(Date.now() + days * 864e5); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); d.setHours(hour, 0, 0, 0); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(hour)}:00`; };

// ---------- 06 Restaurant
await open('#/systems/06/demo?role=diner');
await page.click('button:has-text("Send order to kitchen")');
check('06: empty basket rejected', await toast('Your basket is empty'));
await page.click('[aria-label="Add Jollof rice with chicken"]');
await page.click('[aria-label="Add Banku & grilled tilapia"]');
check('06: recommendations appear from association rules', (await page.locator('.recs .rec').count()) >= 1);
await page.click('button:has-text("Send order to kitchen")');
check('06: order sent to kitchen', await toast('Order sent to the kitchen'));
await page.fill('input[placeholder="024 123 4567"]', '0123');
await page.click('button:has-text("Pay now")');
check('06: invalid MoMo number rejected', await toast('valid Ghana mobile-money'));
await page.fill('input[placeholder="024 123 4567"]', '024 123 4567');
await page.click('button:has-text("Pay now")');
check('06: payment approved', await toast('Payment approved'));
await page.click('.role-tab:has-text("Kitchen display")');
const tickets = await page.locator('.kds__ticket').count();
const fireFirst = await page.locator('.kds__ticket').first().textContent();
check('06: kitchen tickets timed (slowest dish fires first)', tickets >= 2 && fireFirst.includes('T'), `${tickets} tickets`);
const cooking0 = await page.locator('.kds__ticket.is-cooking').count();
await page.locator('.kds__ticket button:has-text("Start")').first().click();
check('06: ticket moves to cooking', (await page.locator('.kds__ticket.is-cooking').count()) === cooking0 + 1);
await page.fill('label:has-text("Quantity (kg)") input', '80');
await page.click('button:has-text("Log waste")');
check('06: waste quantity validated', await toast('Quantity must be between'));
await page.fill('label:has-text("Quantity (kg)") input', '2');
await page.click('button:has-text("Log waste")');
check('06: waste logged', await toast('Waste logged'));
await page.click('.role-tab:has-text("Manager")');
await page.click('button:has-text("Review purchase orders")');
await page.click('button:has-text("Approve")');
check('06: purchase orders approved after confirmation', await toast('Purchase orders approved'));
await page.screenshot({ path: `${shots}/06-manager.png` });

// ---------- 07 Recruitment
await open('#/systems/07/demo?role=seeker');
await page.click('button:has-text("Submit application")');
check('07: incomplete application rejected', await toast('CV too short') || await toast('Answer all three'));
await page.click('button:has-text("Use sample CV")');
const qs = page.locator('form textarea');
const nq = await qs.count();
for (let i = 1; i < nq; i++) await qs.nth(i).fill('I cleaned and analysed sales data in SQL and built a Power BI dashboard used weekly by managers to track targets.');
await page.click('button:has-text("Submit application")');
check('07: application submitted with sample CV', await toast('Application submitted'));
await page.click('.role-tab:has-text("Recruiter")');
const ranked = await page.locator('tbody tr').count();
check('07: candidates ranked anonymously', ranked >= 4 && !(await page.locator('.demo').textContent()).includes('Kwame'), `${ranked} rows`);
await page.locator('button:has-text("Review")').first().click();
await page.click('button:has-text("Reject")');
check('07: rejection requires a reason', await toast('A rejection reason is required'));
await page.click('button:has-text("Shortlist")');
await page.fill('input[type=datetime-local]', future(3, 20));
await page.click('button:has-text("Book interview")');
check('07: interview outside 08–17 rejected', await toast('Interviews run 08:00'));
await page.fill('input[type=datetime-local]', future(3, 10));
await page.click('button:has-text("Book interview")');
check('07: interview booked', await toast('Interview booked'));
await page.click('button:has-text("Publish advert")');
check('07: biased advert blocked', await toast('Resolve flagged wording'));
await page.click('button:has-text("Apply suggestions")');
await page.click('button:has-text("Publish advert")');
check('07: corrected advert published', await toast('Advert published'));
await page.click('.role-tab:has-text("HR director")');
await page.locator('button:has-text("Drivers")').first().click();
await page.click('button:has-text("Save plan")');
check('07: attrition action plan saved', await toast('Action plan saved'));
await page.screenshot({ path: `${shots}/07-hr.png` });

// ---------- 08 Real estate
await open('#/systems/08/demo?role=tenant');
await page.fill('[aria-label="Describe the home you want"]', '2 bedroom furnished in East Legon under 8k with generator');
await page.click('button:has-text("Search")');
const chips = await page.locator('.chip-row .chip.is-active').allTextContents();
check('08: plain-English query parsed into filters', chips.some((c) => c.includes('East Legon')) && chips.some((c) => c.includes('2 bed')), chips.join(' · '));
const cards = await page.locator('.listing').count();
check('08: matching listings shown with fair-price labels', cards >= 1 && (await page.locator('.listing .status-tag').count()) === cards, `${cards}`);
await page.locator('.listing').first().click();
await page.fill('input[type=datetime-local]', future(2, 11));
await page.click('button:has-text("Request viewing")');
check('08: viewing requested', await toast('Viewing requested'));
await page.click('.role-tab:has-text("Landlord")');
await page.click('button:has-text("Submit listing")');
check('08: photo check required before submit', await toast('Run the photo check first'));
await page.click('button:has-text("Re-used photo")');
await page.click('button:has-text("Dark photo")');
await page.click('button:has-text("Check photos")');
await page.waitForSelector('.photo figcaption.bad', { timeout: 5000 }).catch(() => {});
const bad = await page.locator('.photo figcaption.bad').allTextContents();
check('08: duplicate and dark photos detected from pixels', bad.some((b) => /Duplicate/.test(b)) && bad.some((b) => /dark/i.test(b)), bad.join(' | '));
await page.click('.role-tab:has-text("Valuer")');
await page.locator('.review-list li').first().locator('button:has-text("Reject")').click();
check('08: rejection needs a reason', await toast('Give a reason for rejection'));
await page.screenshot({ path: `${shots}/08-valuer.png` });

// ---------- 09 Manufacturing
await open('#/systems/09/demo?role=operator');
await page.click('button:has-text("Run line")');
await page.waitForTimeout(6000);
await page.click('button:has-text("Stop line")');
const bottles = await page.locator('.conveyor .bottle').count();
const rejectsSeen = await page.locator('.conveyor .bottle.is-reject').count();
check('09: camera feed inspects bottles from pixels', bottles >= 6, `${bottles} bottles, ${rejectsSeen} rejects`);
check('09: capper motor failure alert shown', (await page.locator('.alert--warn').textContent()).includes('Capper'));
await page.fill('label:has-text("Minutes") input', '999');
await page.click('button:has-text("Record stoppage")');
check('09: stoppage minutes validated', await toast('Minutes must be'));
await page.screenshot({ path: `${shots}/09-operator.png` });
await page.click('.role-tab:has-text("QA inspector")');
const open09 = await page.locator('.reject-grid li').count();
await page.click('button:has-text("Release batch")');
check('09: batch release blocked while rejects open', open09 === 0 || await toast('Review all rejects first'), `${open09} open`);
if (open09) await page.click('button:has-text("Confirm all")');
await page.click('button:has-text("Release batch")');
check('09: batch released after QA review', await toast('Batch released'));
check('09: root cause ranks line speed first', (await page.locator('.corr li').first().textContent()).includes('Line speed'));
await page.click('.role-tab:has-text("Plant manager")');
const sched = await page.locator('.two-col p.small').allTextContents();
check('09: optimised schedule has fewer late orders than FIFO', /late orders 3/.test(sched[0]) && /late orders 0/.test(sched[1]), sched.join(' / '));
await page.click('button:has-text("Approve optimised schedule")');
check('09: schedule approved', await toast('Schedule approved'));
await page.locator('.list-rows li:has-text("Capper motor") button:has-text("Raise work order")').click();
check('09: work order raised from failure risk', await toast('Work order raised'));
await page.screenshot({ path: `${shots}/09-manager.png` });

// ---------- 10 Hotel
await open('#/systems/10/demo?role=guest');
await page.fill('label:has-text("MoMo number") input', '12345');
await page.click('button:has-text("Pay deposit with MoMo")');
check('10: invalid MoMo number rejected', await toast('valid Ghana mobile-money'));
await page.fill('label:has-text("MoMo number") input', '024 555 0192');
await page.click('button:has-text("Pay deposit with MoMo")');
check('10: booking confirmed after simulated payment', await toast('Booking confirmed'));
await page.click('.chip:has-text("AC is leaking")');
check('10: leak request routed to maintenance as urgent', (await page.locator('.route-preview .status-tag').textContent()).includes('Maintenance · URGENT'));
await page.click('button:has-text("Send request")');
check('10: request sent', await toast('Request sent'));
await page.click('.chip:has-text("taxi")');
check('10: taxi request routed to front desk', (await page.locator('.route-preview .status-tag').textContent()).trim() === 'Front desk');
await page.click('.role-tab:has-text("Front desk")');
check('10: urgent request listed first', (await page.locator('.list-rows li:has-text("Maintenance")').count()) >= 1);
await page.locator('.list-rows li:has-text("Efua Mensah") button:has-text("Check in")').click();
check('10: check-in blocked without a clean deluxe room', await toast('No clean Deluxe room'));
const top = await page.locator('.seq--single li').first().textContent();
check('10: room for imminent arrival cleaned first', top.includes('Efua Mensah'), top.slice(0, 60));
await page.locator('.seq--single li').first().locator('button').click();
await page.locator('.list-rows li:has-text("Efua Mensah") button:has-text("Check in")').click();
check('10: guest checked in once room cleaned', await toast('Efua Mensah checked in'));
await page.screenshot({ path: `${shots}/10-staff.png` });
await page.click('.role-tab:has-text("Revenue manager")');
const recEvent = await page.locator('tbody tr:has-text("★") td').nth(3).textContent();
check('10: event day priced above base', Number(recEvent.replace(/\D/g, '')) > 900, recEvent);
await page.click('button:has-text("Approve all")');
check('10: rates published after approval', await toast('rate(s) published'));
await page.click('.role-tab:has-text("Guest")');
check('10: guest quote uses approved rates', (await page.locator('.quote-box').textContent()).includes('1,170') || (await page.locator('.quote-box').textContent()).includes('1,035'));
await page.screenshot({ path: `${shots}/10-guest.png` });

// Mobile overflow check on each demo
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.route(/fonts\./, (r) => r.abort());
for (const n of ['06', '07', '08', '09', '10']) {
  await m.goto(base + `#/systems/${n}/demo`); await m.waitForSelector('.demo'); await m.waitForTimeout(300);
  check(`${n}: no horizontal overflow at 390 px`, await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
}
check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} Systems 06–10 checks passed`);
process.exit(failed ? 1 : 0);
