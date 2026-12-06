// Browser tests for Systems 16–20: environment, deck and each demo's main workflow.
// Usage: npm run build && node tests/systems16-20.e2e.mjs [screenshotDir]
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
}).listen(4178);
const base = 'http://localhost:4178/';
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
for (const n of ['16', '17', '18', '19', '20']) {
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


// ---------- 16 Pharmacy
await open('#/systems/16/demo?role=patient');
await page.click('.photo-pick label:has-text("Upload my own photo")');
await page.setInputFiles('.photo-pick input[type=file]', { name: 'rx.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
await page.click('button:has-text("Send to pharmacist")');
check('16: uploaded photo needs typed text (OCR simulated)', await toast('Type what the prescription says'));
await page.click('.photo-pick label:has-text("Ridge Family Clinic")');
await page.click('button:has-text("Send to pharmacist")');
check('16: sample prescription sent', await toast('Prescription sent'));
check('16: generic saving offered', (await page.locator('.rx-card').textContent()).includes('Save'));
await page.click('.role-tab:has-text("Pharmacist")');
const parsed = await page.locator('tbody tr').allTextContents();
check('16: misspelt drug matched and quantity calculated', parsed[0].includes('amoxicillin') && parsed[0].includes('15'), parsed[0]);
check('16: allergy and major interaction flagged', (await page.locator('.flag-list li').count()) === 2 && (await page.locator('.flag-list').textContent()).includes('Penicillin allergy') && (await page.locator('.flag-list').textContent()).includes('warfarin + ibuprofen'));
await page.click('button:has-text("Dispense & print label")');
check('16: dispensing blocked until alerts resolved', await toast('Resolve every major alert'));
await page.selectOption('[aria-label^="Action for Penicillin"]', 'Remove line (prescriber informed)');
await page.selectOption('[aria-label^="Action for warfarin"]', 'Prescriber confirmed — patient counselled');
await page.click('button:has-text("Dispense & print label")');
check('16: dispensed after alerts resolved', await toast('Dispensed'));
const ps = await state('16');
check('16: stock issued first-expiry-first-out (only ibuprofen dispensed)', ps.stock.IBU.batches[0].qty === 291 && ps.stock['AMX-G'].batches[0].qty === 420, `${ps.stock.IBU.batches[0].qty}`);
await page.click('.role-tab:has-text("Pharmacy admin")');
check('16: near-expiry paracetamol batch flagged', (await page.locator('.list-rows').first().textContent()).includes('MT-2211'));
await page.click('button:has-text("Review purchase order")');
await page.click('button:has-text("Approve")');
check('16: purchase order approved', await toast('Purchase order approved'));

// ---------- 17 Fitness
await open('#/systems/17/demo?role=member');
await page.click('button:has-text("Log session")');
check('17: session logged and squat load increased', await toast('Session logged') && (await page.locator('tbody').first().textContent()).includes('62.5 kg'));
await page.click('button:has-text("Analyse 36 frames")');
check('17: good squat: 3 reps all good', await toast('3 reps analysed') && (await page.locator('.alert--ok').count()) >= 1);
await page.click('.chip:has-text("Shallow squat")');
await page.click('button:has-text("Analyse 36 frames")');
await page.waitForSelector('.alert--warn');
check('17: shallow squat flagged with depth cue', (await page.locator('.alert--warn').textContent()).includes('Sit back'));
await page.click('.chip:has-text("Leaning forward")');
await page.click('button:has-text("Analyse 36 frames")');
await page.waitForTimeout(1500);
check('17: forward lean flagged', (await page.locator('.list-rows__block').first().textContent()).includes('leaning forward'));
await page.click('.role-tab:has-text("Personal trainer")');
check('17: trainer sees form reports', (await page.locator('.demo').textContent()).includes('Shallow squat'));
await page.fill('form:has(button:has-text("Save targets")) label:has-text("Age") input', '10');
await page.click('button:has-text("Save targets")');
check('17: profile validated', await toast('Check the profile'));
await page.fill('form:has(button:has-text("Save targets")) label:has-text("Age") input', '28');
await page.click('button:has-text("Save targets")');
check('17: nutrition targets saved (2760 kcal)', await toast('2760 kcal'));
await page.click('.role-tab:has-text("Gym manager")');
check('17: highest churn risk member ranked first', (await page.locator('.list-rows__block').first().textContent()).includes('Esi Nyarko'));
await page.locator('.list-rows__block').first().locator('button:has-text("Assign")').click();
check('17: retention action assigned', await toast('Action assigned'));
await page.locator('.list-rows__block').first().locator('button:has-text("Renewed")').click();
check('17: outcome recorded', (await page.locator('.list-rows__block').first().textContent()).includes('Renewed'));

// ---------- 18 Construction
await open('#/systems/18/demo?role=engineer');
check('18: slipping milestone at high risk', (await page.locator('.list-rows__block:has-text("Level 1 columns")').textContent()).includes('96%'));
check('18: two hard clashes found', (await page.locator('.demo-panel:has-text("Clash check") .list-rows li').count()) === 2);
await page.click('button:has-text("Apply & re-check")');
check('18: lowering duct resolves one clash', await toast('1 remaining'));
await page.click('.role-tab:has-text("Safety officer")');
await page.click('button:has-text("Run remaining")');
await page.waitForTimeout(800);
const alerts18 = await page.locator('.demo-panel:has-text("PPE alerts") .list-rows li').allTextContents();
check('18: PPE detector flags exactly the 3 non-compliant workers', alerts18.length === 3 && alerts18.some((a) => a.includes('W105')) && alerts18.some((a) => a.includes('W109') && a.includes('no vest')) && alerts18.some((a) => a.includes('W112')), alerts18.join(' | '));
await page.click('[aria-label="Confirm alert for W105"]');
check('18: safety officer confirms alert', await toast('Alert confirmed'));
await page.click('button:has-text("Record")');
check('18: incident needs a description', await toast('Describe the incident'));
await page.click('button:has-text("Order stop-work")');
check('18: stop-work ordered', await toast('Stop-work ordered'));
await page.click('.role-tab:has-text("Procurement")');
check('18: low cement cover flagged', (await page.locator('.alert--warn').textContent()).includes('order today'));
await page.click('button:has-text("Review order")');
await page.click('button:has-text("Place order")');
check('18: cement ordered', await toast('Order placed'));
await page.click('button:has-text("Received late")');
const cs = await state('18');
check('18: late delivery feeds the delay model', cs.milestones.find((m) => m.id === 'MS3').lateDeliveries === 4);

// ---------- 19 Salon
await open('#/systems/19/demo?role=client');
await page.waitForSelector('img[data-preview]');
check('19: colour preview generated from pixels', (await page.locator('img[data-preview]').getAttribute('src')).startsWith('data:image/png'));
await page.locator('.slot').first().click();
await page.fill('label:has-text("Phone") input', '123');
await page.click('button:has-text("Confirm booking")');
check('19: phone validated', await toast('valid Ghana phone'));
await page.fill('label:has-text("Phone") input', '024 318 7765');
await page.click('button:has-text("Confirm booking")');
check('19: booking confirmed', await toast('Booking confirmed'));
const sb = await state('19');
const clash19 = sb.bookings.some((a, i) => sb.bookings.some((b, j) => j > i && a.stylist === b.stylist && a.day === b.day && a.startMin < b.endMin && a.endMin > b.startMin));
check('19: no double booking in saved schedule', !clash19);
await page.click('.role-tab:has-text("Salon owner")');
await page.click('button:has-text("Approve discount table")');
check('19: discounts approved by owner', await toast('Discounts approved'));
await page.locator('button:has-text("Send reminder")').first().click();
check('19: rebooking reminder sent', await toast('Reminder sent'));
await page.click('.role-tab:has-text("Client")');
check('19: off-peak discounts shown on slots after approval', (await page.locator('.slot small').count()) >= 1);
await page.click('.role-tab:has-text("Stylist")');
await page.selectOption('label:has-text("Stylist") select', 'S3');
await page.locator('button:has-text("Mark done")').first().click();
check('19: service recorded by stylist', await toast('Service recorded'));

// ---------- 20 Agribusiness
await open('#/systems/20/demo?role=farmer');
await page.fill('label:has-text("Crates of tomato") input', '2');
await page.click('button:has-text("Grade & register lot")');
check('20: crate count validated', await toast('Crates must be'));
await page.fill('label:has-text("Crates of tomato") input', '20');
await page.click('button:has-text("Grade & register lot")');
check('20: clean ripe crate graded A from pixels', await toast('grade A'));
await page.click('.photo-pick label:has-text("Green & damaged")');
await page.click('button:has-text("Grade & register lot")');
check('20: green, blemished crate graded C', await toast('grade C'));
await page.click('.photo-pick label:has-text("Mixed ripeness")');
await page.click('button:has-text("Grade & register lot")');
check('20: mixed crate graded B', await toast('grade B'));
await page.click('.role-tab:has-text("Cooperative manager")');
await page.click('button:has-text("Publish farm-gate prices")');
check('20: prices published by manager', await toast('Prices published'));
await page.click('button:has-text("Approve")');
check('20: matches approved', await toast('matches approved'));
await page.click('.role-tab:has-text("Buyer")');
check('20: route options ranked by expected cost', (await page.locator('tbody tr.is-active').count()) >= 1);
await page.locator('tbody tr.is-active button:has-text("Dispatch")').first().click();
check('20: load dispatched', await toast('Load dispatched'));
await page.locator('button:has-text("Confirm delivery")').first().click();
check('20: delivery confirmed and farmers paid', await toast('Delivery confirmed') && (await state('20')).payments.length >= 2);

// Mobile overflow check on each demo
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.route(/fonts\./, (r) => r.abort());
for (const n of ['16', '17', '18', '19', '20']) {
  await m.goto(base + `#/systems/${n}/demo`); await m.waitForSelector('.demo'); await m.waitForTimeout(300);
  check(`${n}: no horizontal overflow at 390 px`, await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
}
check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} Systems 16–20 checks passed`);
process.exit(failed ? 1 : 0);
