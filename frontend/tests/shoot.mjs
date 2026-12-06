// Ad-hoc screenshot helper: node tests/shoot.mjs <outDir> <width> <hashPath>@<selector-or-y>...
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const [out, width, ...targets] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = createServer((req, res) => { const p = join('dist', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p)); }).listen(4180);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: Number(width), height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/fonts/.test(m.location()?.url || '') && errs.push(m.text()));
await p.route(/fonts\./, (r) => r.abort());
let i = 0;
for (const t of targets) {
  const [path, sel] = t.split('@');
  if (!p.url().endsWith(path)) { await p.goto('about:blank'); await p.goto('http://localhost:4180/' + path); await p.waitForTimeout(900); }
  if (sel && /^\d+$/.test(sel)) { await p.evaluate((y) => window.scrollTo(0, y), Number(sel)); }
  else if (sel) { await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -90)); }
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/${String(i++).padStart(2, '0')}.png` });
}
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no errors');
await b.close(); server.close();
