// Captures each live demo (every user role of Option 1 and Systems 01–21) and saves optimised WebP images
// to public/images/<system>/demo-<role>.webp (1280 px) and -thumb.webp (480 px), then records them in
// src/data/images.ts. Run after `npm run build`:  node tools/screenshots.mjs
// Needs Playwright's Chromium and Python with Pillow (WebP support) for the conversion.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };
const server = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(4177);

const src = readFileSync('src/data/systems.ts', 'utf8');
const systems = [...src.matchAll(/num: '(\d\d)', slug: '([^']+)'[\s\S]*?imageFolder: '([^']+)'/g)].map((m) => ({ num: m[1], slug: m[2], folder: m[3] }));
const tmp = resolve('test-results/shots-tmp'); mkdirSync(tmp, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const result = {};
for (const s of systems) {
  await page.goto('about:blank');
  await page.goto(`http://localhost:4177/#/systems/${s.num}/demo`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.demo__body', { timeout: 15000 });
  await page.waitForTimeout(700);
  const tabs = page.locator('.role-tabs [role="tab"]');
  const n = await tabs.count();
  result[s.slug] = [];
  for (let i = 0; i < n; i++) {
    const tab = tabs.nth(i);
    const label = (await tab.innerText()).trim();
    await tab.click();
    await page.waitForTimeout(900);
    const demo = page.locator('.demo');
    await demo.scrollIntoViewIfNeeded();
    await page.evaluate(() => { const d = document.querySelector('.demo'); if (d) window.scrollTo(0, d.getBoundingClientRect().top + window.scrollY - 70); });
    await page.waitForTimeout(400);
    const box = await demo.boundingBox();
    const role = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const png = join(tmp, `${s.slug}-${role}.png`);
    await page.screenshot({ path: png, clip: { x: box.x, y: Math.max(box.y, 0), width: box.width, height: Math.min(720, 860 - Math.max(box.y, 0)) } });
    const outDir = resolve('public/images', s.folder); mkdirSync(outDir, { recursive: true });
    const base = `demo-${role}`;
    const dims = execFileSync('python3', ['-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2], 'WEBP', quality=78, method=6)
t = im.copy(); t.thumbnail((480, 480)); t.save(sys.argv[3], 'WEBP', quality=74, method=6)
print(im.width, im.height)`, png, join(outDir, `${base}.webp`), join(outDir, `${base}-thumb.webp`)]).toString().trim().split(' ').map(Number);
    result[s.slug].push({ role, label, file: `images/${s.folder}/${base}.webp`, thumb: `images/${s.folder}/${base}-thumb.webp`, width: dims[0], height: dims[1] });
    console.log(`${s.num} ${label}`);
  }
}
await browser.close(); server.close();
rmSync(tmp, { recursive: true, force: true });

const file = 'src/data/images.ts';
const text = readFileSync(file, 'utf8');
const block = `// GENERATED-SCREENSHOTS-START\n// Written by tools/screenshots.mjs on ${new Date().toISOString().slice(0, 10)}: screenshots of the live demos (fictional data).\nexport const SCREENSHOTS: Record<string, Shot[]> = ${JSON.stringify(result, null, 2)};\n// GENERATED-SCREENSHOTS-END`;
writeFileSync(file, text.replace(/\/\/ GENERATED-SCREENSHOTS-START[\s\S]*\/\/ GENERATED-SCREENSHOTS-END/, block));
console.log(`Recorded ${Object.values(result).flat().length} screenshots in ${file}`);
