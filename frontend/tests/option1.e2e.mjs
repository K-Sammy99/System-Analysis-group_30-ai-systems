// Browser tests for Option 1 (AI-Powered Online Marketplace), the slideshow autoplay and the home-page layout.
// Usage: npm run build && node tests/option1.e2e.mjs [screenshotDir]
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.pdf': 'application/pdf' };
const shots = process.argv[2] || 'test-results';
mkdirSync(shots, { recursive: true });
const server = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(4181);
const base = 'http://localhost:4181/';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|ERR_FAILED/.test(m.text() + (m.location()?.url || ''))) errors.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const open = async (hash) => { await page.goto('about:blank'); await page.goto(base + hash); await page.waitForTimeout(400); };
const toast = async (text) => page.locator(`.toast:has-text("${text}")`).first().waitFor({ timeout: 3000 }).then(() => true).catch(() => false);
const count = () => page.locator('.player__count').textContent();

// ---------- Home: Option 1 first, real pages from the PDF
await open('#/');
await page.waitForSelector('.option-one');
const order = await page.evaluate(() => { const o = document.querySelector('.option-one'); const st = document.querySelector('.stats'); return !!(o.compareDocumentPosition(st) & Node.DOCUMENT_POSITION_FOLLOWING); });
check('home: Option 1 section comes right after the hero', order);
check('home: hero links to Option 1', await page.locator('.hero a[href="#/systems/00"]').count() === 1);
await page.locator('.option-one').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
const imgs = await page.evaluate(async () => {
  const list = [...document.querySelectorAll('.option-one img')];
  await Promise.all(list.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
  return list.map((i) => i.naturalWidth);
});
check('home: proposal cover and 6 page images load', imgs.length === 7 && imgs.every((w) => w >= 1000), imgs.join(','));
const pdf = await page.request.get(base + 'option1/Group30_System_Analysis_Project.pdf');
check('original PDF is served', pdf.ok() && (await pdf.body()).subarray(0, 4).toString() === '%PDF');
await page.screenshot({ path: `${shots}/option1-home.png` });

// ---------- Option 1 environment
await open('#/systems/00');
await page.waitForSelector('.env-section');
const secs = await page.locator('.env-section').count();
const svgs = await page.locator('.env-section .diagram__canvas > svg').count();
check('option 1: 19 sections and 6 diagrams', secs === 19 && svgs === 6, `${secs} / ${svgs}`);
check('option 1: labelled "Option 1", not a system number', (await page.locator('.system-hero .pill').first().textContent()).includes('Option 1'));
check('option 1: 13 original pages shown', await page.locator('.proposal-section .proposal__thumb').count() === 13);
await page.locator('.proposal-section .proposal__thumb').nth(8).click();
await page.waitForSelector('.proposal__viewer img');
const vw = await page.locator('.proposal__viewer img').evaluate((i) => new Promise((r) => (i.complete ? r(i.naturalWidth) : (i.onload = () => r(i.naturalWidth)))));
check('option 1: page viewer opens page 9 (ERD) full size', vw >= 1000 && (await page.locator('.proposal__viewer-bar strong').textContent()).includes('Page 9'));
await page.keyboard.press('ArrowRight');
check('option 1: arrow key moves to page 10', (await page.locator('.proposal__viewer-bar strong').textContent()).includes('Page 10'));
await page.keyboard.press('Escape');
check('option 1: Escape closes the viewer', await page.locator('.proposal__viewer').count() === 0);
check('option 1: ERD has the 7 entities from the PDF', await page.evaluate(() => ['USER', 'ORDER', 'PAYMENT', 'CATEGORY', 'REVIEW', 'ORDER_ITEM', 'PRODUCT'].every((n) => [...document.querySelectorAll('.env-section svg text')].some((t) => t.textContent === n))));
await page.screenshot({ path: `${shots}/option1-environment.png` });

// ---------- Systems directory and Presentation Centre list Option 1 first
await open('#/systems');
check('systems page: Option 1 strip above the directory', await page.locator('.option-strip a[href="#/systems/00"]').count() === 1);
await open('#/present');
check('Presentation Centre: Option 1 deck listed first', (await page.locator('.deck-list li').first().textContent()).includes('AI-Powered Online Marketplace'));

// ---------- Deck + autoplay
await open('#/present/00');
await page.waitForSelector('.slide');
check('deck: title slide says Option 1', (await page.locator('.slide .slide__kicker').first().textContent()).length > 0 && (await page.locator('.player__title strong').textContent()).startsWith('Option 1'));
for (let k = 0; k < 12; k++) await page.keyboard.press('ArrowRight');
check('deck: 13 slides', (await count()) === '13 / 13');
await page.keyboard.press('Home');
await page.click('[aria-controls="show-settings"]');
await page.selectOption('[data-seconds]', 'custom');
await page.fill('[data-seconds-custom]', '3');
check('autoplay: total time shown for 13 slides', (await page.locator('.show-panel').textContent()).includes('39 s'));
await page.locator('input[name=show-music]').nth(1).check();
await page.click('[aria-controls="show-settings"]');
await page.click('[data-autoplay]');
await page.waitForTimeout(3700);
check('autoplay: moves to slide 2 by itself after 3 s', (await count()) === '2 / 13');
await page.waitForTimeout(3200);
check('autoplay: then to slide 3', (await count()) === '3 / 13');
await page.keyboard.press('p');
const held = await count();
await page.waitForTimeout(4000);
check('autoplay: P pauses (no change for 4 s)', (await count()) === held, held);
await page.keyboard.press('ArrowRight');
check('autoplay: manual Next still works while paused', (await count()) === '4 / 13');
await page.keyboard.press('m');
check('autoplay: M turns narration on', await page.locator('[data-narrate]').getAttribute('aria-pressed') === 'true');
await page.keyboard.press('p');
await page.waitForTimeout(500);
check('autoplay: resumes with countdown', /\d+s|narrating/.test(await page.locator('[data-countdown]').textContent()));
await page.screenshot({ path: `${shots}/option1-autoplay.png` });
await page.keyboard.press('p');
await page.keyboard.press('End');
await page.click('[data-autoplay]');
check('autoplay: starting on the last slide restarts from slide 1', (await count()) === '1 / 13');
await page.keyboard.press('p');
await page.reload(); await page.waitForSelector('.slide');
await page.click('[aria-controls="show-settings"]');
check('autoplay: settings are remembered', await page.locator('[data-seconds-custom]').inputValue() === '3');

// ---------- Demo: customer
await open('#/systems/00/demo');
await page.waitForSelector('[data-search]');
await page.fill('[data-search]', 'sneakrs'); await page.keyboard.press('Enter');
check('customer: spelling-tolerant search finds sneakers', (await page.locator('[data-results] .mk-card h4').first().textContent()).includes('Sneakers'));
await page.locator('.chip', { hasText: 'phone accessories under 100' }).click();
const names = await page.locator('[data-results] .mk-card .mk-price').allTextContents();
check('customer: “under 100” limits price', names.length > 0 && names.every((t) => Number(t.replace(/[^\d.]/g, '')) <= 100), names.join(','));
const recsBefore = await page.locator('[data-recs] h4').allTextContents();
check('customer: 4 recommendations with reasons', recsBefore.length === 4 && (await page.locator('[data-recs] .mk-why').first().textContent()).includes('customers'));
await page.locator('[data-results] .mk-card').first().getByRole('button', { name: 'Add' }).click();
await page.locator('[data-recs] .mk-card').first().getByRole('button', { name: 'Add' }).click();
check('customer: cart holds 2 items', (await page.locator('[data-cart] li').count()) === 2);
await page.click('[data-checkout]');
check('customer: checkout confirms order #1047', await toast('Order #1047 confirmed'));
check('customer: order appears in My orders as Paid', (await page.locator('tr', { hasText: '#1047' }).textContent()).includes('Paid'));
await page.locator('.chip', { hasText: 'Where is my order #1042?' }).click();
check('customer: assistant answers order status from the order', (await page.locator('[data-chat] .chat__a').last().textContent()).includes('out for delivery'));
await page.locator('.chip', { hasText: 'Suggest a gift under GHS 200' }).click();
check('customer: assistant suggests 3 gifts under GHS 200', (await page.locator('[data-chat] .chat__a').last().locator('li').count()) === 3);
await page.locator('.chip', { hasText: 'Can you fix my laptop?' }).click();
check('customer: unknown question handed to support', (await page.locator('[data-chat] .chat__a').last().textContent()).includes('support'));
await page.locator('button', { hasText: 'Review Things Fall' }).click();
await page.fill('[data-review-form] textarea', 'Terrible print, pages fell out. Very disappointed.');
check('customer: live sentiment shows negative', (await page.locator('[data-sentiment]').textContent()).startsWith('negative'));
await page.locator('[data-review-form] button', { hasText: 'Post review' }).click();
check('customer: review posted (5★ with negative text is flagged)', await toast('Review posted'));
await page.screenshot({ path: `${shots}/option1-customer.png`, fullPage: true });

// ---------- Demo: seller
await page.getByRole('tab', { name: 'Seller' }).click();
check('seller: forecast for Black School Sneakers above stock', (await page.locator('[data-forecast]').textContent()).includes('reorder'));
check('seller: low-stock alert for the sneakers', (await page.locator('[data-alerts]').textContent()).includes('Black School Sneakers'));
await page.locator('[data-alerts] button').first().click();
check('seller: restock clears the sneakers alert', !((await page.locator('.demo').textContent()).match(/Black School Sneakers \(\d+ left\)/)));
await page.locator('.chip', { hasText: 'Volta Mobile' }).click();
await page.click('[data-advance="1045"]');
check('seller: order #1045 moves to Packed', await toast('Order #1045: Packed'));
await page.screenshot({ path: `${shots}/option1-seller.png`, fullPage: true });

// ---------- Demo: administrator
await page.getByRole('tab', { name: 'Administrator' }).click();
const flagged = await page.locator('[data-flagged] > li').count();
check('admin: flagged reviews include abuse/spam and contradictions', flagged >= 3 && (await page.locator('[data-flagged]').textContent()).includes('Abusive language'), String(flagged));
await page.locator('[data-flagged] [data-remove="R6"]').click();
check('admin: abusive review removed', await toast('Review removed'));
await page.click('[data-approve-product="P13"]');
check('admin: product of a pending seller cannot be approved first', await toast('Approve the seller first'));
await page.click('[data-approve-seller]');
await page.click('[data-approve-product="P13"]');
check('admin: seller then product approved', await toast('Product approved'));
const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Sales report (CSV)' }).click()]);
check('admin: sales report downloads', dl.suggestedFilename() === 'marketplace-sales-report.csv');
await page.getByRole('tab', { name: 'Customer' }).click();
await page.fill('[data-search]', 'gold pendant'); await page.keyboard.press('Enter');
check('customer: approved product now searchable', (await page.locator('[data-results]').textContent()).includes('Gold Adinkra Pendant'));
await page.screenshot({ path: `${shots}/option1-admin.png` });

// ---------- Presenter round trip from slide 11
await open('#/present/00?slide=11');
await page.locator('[data-demo-link]').click();
await page.waitForSelector('.presenter-bar');
check('slide 11 → demo shows "Option 1" in presenter bar', (await page.locator('.presenter-bar').textContent()).includes('Option 1'));
await page.locator('.presenter-bar a').click();
await page.waitForSelector('.slide');
check('demo → back to slide 11', (await count()) === '11 / 13');

// ---------- Home layout: no overlapping text, no network dots on words
for (const [w, h] of [[360, 780], [768, 1024], [1440, 900]]) {
  await page.setViewportSize({ width: w, height: h });
  await open('#/');
  for (let y = 0; y < 16000; y += 600) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(30); }
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(2800);
  const r = await page.evaluate(() => {
    const boxes = []; const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = walk.nextNode())) {
      const t = n.textContent.trim(); if (!t) continue; const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || el.closest('script,style,.sr-only')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 2 && q.height > 2) boxes.push({ t, x: q.left, y: q.top + scrollY, w: q.width, h: q.height, el });
    }
    const out = [];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j]; if (a.el === b.el) continue;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 2 && oy > 3) out.push(`${a.t.slice(0, 20)} / ${b.t.slice(0, 20)}`);
    }
    const c = document.querySelector('.hero__canvas'); const ctx = c.getContext('2d'); const cr = c.getBoundingClientRect(); const s = c.width / cr.width; let hits = 0;
    const tw = document.createTreeWalker(document.querySelector('.hero'), NodeFilter.SHOW_TEXT); let m;
    while ((m = tw.nextNode())) {
      if (!m.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(m);
      for (const q of rg.getClientRects()) { const d = ctx.getImageData((q.left - cr.left) * s, (q.top - cr.top) * s, Math.max(1, q.width * s), Math.max(1, q.height * s)).data; for (let k = 3; k < d.length; k += 4) if (d[k] > 20) hits++; }
    }
    return { out, hits, hscroll: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  check(`home ${w}px: no text overlaps another`, r.out.length === 0, r.out.slice(0, 3).join(' | '));
  check(`home ${w}px: no network dots or lines on text`, r.hits === 0, `${r.hits} px`);
  check(`home ${w}px: no sideways scrolling`, !r.hscroll);
}
await page.setViewportSize({ width: 1440, height: 900 });
await open('#/');
await page.locator('.hero__orbit a').first().focus();
check('home: pointing at or focusing an icon names it in the caption line', (await page.locator('.hero__orbit-label').textContent()).includes('01 · Smart Hospital'));

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} Option 1, slideshow and home checks passed`);
process.exit(passed === results.length ? 0 : 1);
