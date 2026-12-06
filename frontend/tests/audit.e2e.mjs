// Audit suite: features added after the requirements audit, plus a site-wide crawl for broken links,
// image loading, basic accessibility, console errors and mobile layout (master prompt Part 17 C).
// Usage: npm run build && node tests/audit.e2e.mjs [screenshotDir]
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };
const shots = process.argv[2] || 'test-results';
mkdirSync(shots, { recursive: true });
const server = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(req.url.split('?')[0].split('#')[0]).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(4183);
const base = 'http://localhost:4183/';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|ERR_FAILED|ERR_NAME_NOT_RESOLVED|ERR_INTERNET/.test(m.text() + (m.location()?.url || ''))) errors.push(`${page.url()} ${m.text()}`); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const open = async (hash) => { await page.goto('about:blank'); await page.goto(base + hash); await page.waitForTimeout(450); };
const toast = async (text) => page.locator(`.toast:has-text("${text}")`).first().waitFor({ timeout: 3000 }).then(() => true).catch(() => false);
const tab = (name) => page.getByRole('tab', { name }).click();

// ---------------------------------------------------------------- System 03: vehicle management
await open('#/systems/03/demo'); await tab('Fleet manager');
const vBefore = await page.locator('[data-add-vehicle] ~ .list-rows li').count();
await page.fill('[data-add-vehicle] input >> nth=0', 'XX-12');
await page.locator('[data-add-vehicle] button[type=submit]').click();
check('03: bad number plate refused', await toast('Check the number plate'));
await page.fill('[data-add-vehicle] input >> nth=0', 'gt 5150 25');
await page.locator('[data-add-vehicle] button[type=submit]').click();
check('03: vehicle GT-5150-25 added to the fleet and maintenance list', await toast('Vehicle added') && (await page.locator('[data-add-vehicle] ~ .list-rows li').count()) === vBefore + 1 && (await page.locator('table').first().textContent()).includes('GT-5150-25'));

// ---------------------------------------------------------------- System 05: loan portfolio
await open('#/systems/05/demo'); await tab('Risk manager');
const par = await page.locator('[data-portfolio]').textContent();
check('05: portfolio dashboard shows disbursed, outstanding and portfolio at risk', /Disbursed\s*GHS 16,500/.test(par) && /Portfolio at risk\s*50%/.test(par), par.slice(0, 120));
await tab('Credit officer');
await page.fill('label:has-text("Adjusted amount") input', '2000');
await page.fill('label:has-text("Reason") input', 'Reduced to fit the weekly cash flow after review');
await page.click('button:has-text("Approve adjusted amount")');
await toast('Loan approved');
await tab('Risk manager');
check('05: an approved loan is disbursed into the portfolio', (await page.locator('[data-portfolio]').textContent()).includes('6 loans'));

// ---------------------------------------------------------------- System 15: QR tickets
await open('#/systems/15/demo?role=attendee');
await page.fill('label:has-text("MoMo number") input', '024 555 0192');
for (let i = 0; i < 12; i++) { await page.mouse.move(200 + i * 40, 300 + (i % 3) * 30, { steps: 6 }); await page.waitForTimeout(1300); }
await page.click('button:has-text("Pay with MoMo")');
await toast('Tickets confirmed');
const qr = page.locator('.qr-tickets [data-qr]').first();
check('15: purchased tickets carry a QR code', await qr.count() === 1 && await qr.locator('svg path').count() === 1);
const myCode = await qr.getAttribute('data-qr');
await tab('Gate security');
await page.locator(`[data-wallet] button[aria-label^="Present ticket ${myCode}"]`).click();
check('15: presenting the QR ticket at the gate admits it', await toast('Valid ticket'));
await page.locator(`[data-wallet] button[aria-label^="Present ticket ${myCode}"]`).click();
check('15: the same QR ticket cannot be used twice', await toast('Ticket already used'));

// ---------------------------------------------------------------- System 17: assessment and registration
await open('#/systems/17/demo'); await tab('Personal trainer');
await page.locator('[data-assessment] button[type=submit]').click();
check('17: fitness assessment scored with a level and a starting plan', await toast('Assessment saved') && /Intermediate|Advanced|Beginner/.test(await page.locator('[data-assessment-result]').textContent()));
await page.locator('[data-assessment] input[type=checkbox]').check();
await page.locator('[data-assessment] button[type=submit]').click();
check('17: a "yes" on the health questionnaire stops the plan', await toast('Doctor clearance needed'));
await page.fill('[data-assessment] input >> nth=4', '999');
await page.locator('[data-assessment] button[type=submit]').click();
check('17: impossible values refused', await toast('Check resting heart rate'));
await tab('Gym manager');
await page.fill('[data-register-member] input >> nth=0', 'Afua Nkansah');
await page.fill('[data-register-member] input >> nth=1', '0241234');
await page.locator('[data-register-member] button[type=submit]').click();
check('17: invalid phone number refused', await toast('Enter a Ghanaian mobile number'));
await page.fill('[data-register-member] input >> nth=1', '024 123 4567');
await page.locator('[data-register-member] button[type=submit]').click();
check('17: member registered and listed for churn tracking', await toast('Afua Nkansah registered') && (await page.locator('.demo').textContent()).includes('Afua Nkansah'));

// ---------------------------------------------------------------- System 21: lesson resources
await open('#/systems/21/demo');
const video = page.locator('[data-lesson-video]');
check('21: Lesson 3 has a lesson video with English captions', await video.count() === 1 && await video.locator('track[kind=captions]').count() === 1);
const meta = await video.evaluate((v) => new Promise((ok) => { if (v.readyState >= 1) ok(v.duration); v.onloadedmetadata = () => ok(v.duration); v.onerror = () => ok(-1); setTimeout(() => ok(-2), 6000); }));
check('21: the video file loads (about 42 s long)', meta > 40 && meta < 44, String(meta));
const pdfLink = page.locator('[data-resources] a', { hasText: 'Open PDF' });
check('21: worked-example PDF resource links to the proposal', (await pdfLink.getAttribute('href')).startsWith('option1/Group30_System_Analysis_Project.pdf'));
await tab('Lecturer');
await page.fill('[data-resource-form] input >> nth=0', 'Insecure link');
await page.fill('[data-resource-form] input >> nth=1', 'http://example.com/notes');
await page.locator('[data-resource-form] button[type=submit]').click();
check('21: non-https links refused', await toast('Only secure https:// links are allowed'));
await page.fill('[data-resource-form] input >> nth=0', 'DFD exercise sheet');
await page.fill('[data-resource-form] input >> nth=1', 'https://example.com/dfd-exercises');
await page.locator('[data-resource-form] button[type=submit]').click();
check('21: lecturer adds an https resource', await toast('Resource added'));
await page.locator('[data-resource-form] select >> nth=1').selectOption('pdf');
await page.fill('[data-resource-form] input >> nth=0', 'Fake PDF');
await page.locator('[data-resource-form] input[type=file]').setInputFiles({ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('this is not a pdf') });
await page.locator('[data-resource-form] button[type=submit]').click();
check('21: a file pretending to be a PDF is refused by its content', await toast('PDF not accepted'));
await tab('Student');
check('21: students see the new resource under the lesson', (await page.locator('[data-resources]').textContent()).includes('DFD exercise sheet'));

// ---------------------------------------------------------------- Registration (local mode)
await open('#/register');
await page.fill('[data-register] input >> nth=0', 'Esi Badu');
await page.fill('[data-register] input >> nth=1', 'esi.badu@example.test');
await page.fill('[data-register] input >> nth=2', 'short1');
await page.fill('[data-register] input >> nth=3', 'short1');
await page.locator('[data-register] button[type=submit]').click();
check('registration: weak password explained', (await page.locator('[data-register] [role=alert]').textContent()).includes('at least 10 characters'));
await page.fill('[data-register] input >> nth=2', 'GreenMango2026');
await page.fill('[data-register] input >> nth=3', 'GreenMango2026x');
await page.locator('[data-register] button[type=submit]').click();
check('registration: mismatched confirmation caught', (await page.locator('[data-register] [role=alert]').textContent()).includes('do not match'));
await page.fill('[data-register] input >> nth=3', 'GreenMango2026');
await page.locator('[data-register] select').selectOption('19');
await page.locator('[data-register] button[type=submit]').click();
await page.waitForTimeout(800);
check('registration: account created and the chosen demo opened', await toast('Account created') && page.url().includes('#/systems/19/demo'));
const stored = await page.evaluate(() => localStorage.getItem('g30-local-accounts'));
check('registration: only a salted hash is stored, never the password', !stored.includes('GreenMango2026') && /"hash":"[A-Za-z0-9+/=]{40,}"/.test(stored) && /"salt"/.test(stored));
await open('#/login');
await page.locator('button', { hasText: 'Sign out' }).click();
await page.fill('input[type=email]', 'esi.badu@example.test'); await page.fill('input[type=password]', 'WrongMango2026');
await page.locator('form button[type=submit]').click();
check('registration: wrong password refused for the new account', (await page.locator('[role=alert]').textContent()).includes('incorrect'));
await page.fill('input[type=password]', 'GreenMango2026');
await page.locator('form button[type=submit]').click();
check('registration: the new account can sign in again', await toast('Signed in'));

// ---------------------------------------------------------------- Diagrams animate
await open('#/systems/07');
await page.locator('#sec-dfd1').scrollIntoViewIfNeeded(); await page.waitForTimeout(700);
const anim = await page.evaluate(() => {
  const canvas = document.querySelector('#sec-dfd1 .diagram__canvas');
  const edge = canvas.querySelector('path[marker-end]:not([stroke-dasharray])');
  return { entering: canvas.classList.contains('dg-enter'), flowing: canvas.classList.contains('dg-flowing'), name: getComputedStyle(edge).animationName };
});
check('diagrams: parts enter with an animation and data flows move', anim.entering && anim.flowing && anim.name === 'dg-flow', JSON.stringify(anim));
await page.locator('#sec-dfd1 [data-flow-toggle]').click();
check('diagrams: the flow animation can be switched off', await page.evaluate(() => getComputedStyle(document.querySelector('#sec-dfd1 .diagram__canvas path[marker-end]:not([stroke-dasharray])')).animationName) === 'none');
await page.locator('#sec-dfd1 [data-flow-toggle]').click();
await page.emulateMedia({ reducedMotion: 'reduce' });
check('diagrams: reduced-motion users get still diagrams', await page.evaluate(() => getComputedStyle(document.querySelector('#sec-dfd1 .diagram__canvas path[marker-end]:not([stroke-dasharray])')).animationName) === 'none');
const ucDashed = await page.evaluate(() => [...document.querySelectorAll('#sec-usecase svg [stroke-dasharray="6 4"]')].length);
check('diagrams: UML «include»/«extend» lines stay dashed', ucDashed > 0, String(ucDashed));
await page.emulateMedia({ reducedMotion: 'no-preference' });

// ---------------------------------------------------------------- Pictures: scenes, screenshots, slide 11
await open('#/systems');
for (let y = 0; y < 8000; y += 700) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(30); }
const arts = await page.evaluate(() => [...document.querySelectorAll('.system-card .system-art')].map((a) => ({ scene: a.dataset.art, alt: a.getAttribute('aria-label') || '', shapes: a.querySelectorAll('svg *').length })));
check('pictures: every system card has a system-specific scene with alt text', arts.length >= 21 && arts.every((a) => a.scene === 'scene' && a.alt.startsWith('Illustration:') && a.shapes > 25) && new Set(arts.map((a) => a.alt)).size === arts.length, `${arts.length} cards`);
const tours = new Set();
for (const n of ['00', '01', '09', '21']) {
  await open(`#/systems/${n}`);
  await page.locator('#sec-demo').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  const g = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('[data-shots] img')];
    imgs.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
    return { n: imgs.length, ok: imgs.every((i) => i.naturalWidth > 0 && i.alt.includes('Screenshot')), text: document.querySelector('#sec-demo .demo-teaser p')?.textContent ?? '' };
  });
  tours.add(g.text);
  check(`pictures: ${n} system page shows its demo screenshots`, g.n >= 3 && g.ok, `${g.n} images`);
}
check('section O: each system describes its own demo (no copied hospital text)', tours.size === 4 && ![...tours].slice(1).some((t) => t.includes('register a patient')));
await open('#/present/14?slide=11');
await page.waitForTimeout(800);
const s11 = await page.evaluate(() => [...document.querySelectorAll('.slide-shot img')].map((i) => i.complete && i.naturalWidth > 0));
check('slide 11: wireframes paired with real screenshots of the live system', s11.length === 3 && s11.every(Boolean), String(s11));
await page.screenshot({ path: `${shots}/audit-slide11.png` });

// ---------------------------------------------------------------- Site-wide crawl
const nums = ['00', ...Array.from({ length: 21 }, (_, i) => String(i + 1).padStart(2, '0'))];
const routes = ['#/', '#/systems', '#/present', '#/architecture', '#/about', '#/login', '#/register',
  ...nums.flatMap((n) => [`#/systems/${n}`, `#/systems/${n}/demo`, `#/present/${n}`])];
const valid = new Set(routes.map((r) => r.replace(/\?.*$/, '')));
const badLinks = new Set(), badImgs = new Set(), a11y = [], assets = new Set(), external = new Set();
for (const r of routes) {
  await open(r);
  await page.waitForTimeout(250);
  for (let y = 0; y < 5000; y += 900) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(20); }
  const info = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')];
    imgs.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((res) => { i.onload = res; i.onerror = res; setTimeout(res, 4000); }))));
    const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim() || [...el.querySelectorAll('img[alt]')].map((i) => i.alt).join('') || (el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent) || '';
    const unnamed = [...document.querySelectorAll('a[href], button')].filter((el) => el.offsetParent !== null && !name(el)).map((el) => el.outerHTML.slice(0, 80));
    const unlabelled = [...document.querySelectorAll('input, select, textarea')].filter((el) => el.type !== 'hidden' && el.offsetParent !== null && !el.closest('label') && !el.getAttribute('aria-label') && !(el.id && document.querySelector(`label[for="${el.id}"]`))).map((el) => el.outerHTML.slice(0, 80));
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); const dupIds = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))].filter((id) => !/^(art-|uc-|d0-|d1-|ar-|erd-|g-)/.test(id));
    return {
      links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')),
      badImgs: imgs.filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')),
      noAlt: imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.getAttribute('src')),
      h1: document.querySelectorAll('main h1, .page h1, .player h1, h1').length,
      unnamed, unlabelled, dupIds, lang: document.documentElement.lang,
      hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
  for (const h of info.links) {
    if (h.startsWith('#/')) { const p = h.replace(/\?.*$/, ''); if (!valid.has(p) && !/^#\/systems\/\d\d\/demo$/.test(p) && !/^#\/present\/\d\d$/.test(p)) badLinks.add(`${r} → ${h}`); }
    else if (/^https?:/.test(h)) external.add(h);
    else if (!h.startsWith('#') && !h.startsWith('mailto:') && !h.startsWith('blob:')) assets.add(h.split('#')[0]);
  }
  info.badImgs.forEach((s) => badImgs.add(`${r}: ${s}`));
  if (info.noAlt.length || info.unnamed.length || info.unlabelled.length || info.dupIds.length || info.lang !== 'en' || info.hscroll) a11y.push({ r, ...info, links: undefined, badImgs: undefined });
}
for (const a of assets) {
  const res = await page.request.get(base + a);
  if (!res.ok()) badLinks.add(`asset ${a} → ${res.status()}`);
}
check(`crawl: ${routes.length} pages, no broken internal links or missing files`, badLinks.size === 0, [...badLinks].slice(0, 5).join(' | '));
check('crawl: every image on every page loads', badImgs.size === 0, [...badImgs].slice(0, 5).join(' | '));
check('crawl: external links are all https', [...external].every((h) => h.startsWith('https://')), [...external].filter((h) => !h.startsWith('https://')).join(' '));
check('crawl: images have alt text, controls have names, fields have labels, ids are unique, lang="en"', a11y.length === 0, JSON.stringify(a11y.slice(0, 2)).slice(0, 600));

// ---------------------------------------------------------------- Mobile layout
await page.setViewportSize({ width: 390, height: 844 });
const wide = [];
for (const r of ['#/', '#/systems', '#/systems/00', '#/systems/15/demo', '#/systems/21/demo', '#/register', '#/present/05']) {
  await open(r); await page.waitForTimeout(300);
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) wide.push(r);
}
check('mobile (390 px): no sideways scrolling on key pages', wide.length === 0, wide.join(' '));

check('no console errors across the crawl', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} audit checks passed`);
process.exit(passed === results.length ? 0 : 1);
