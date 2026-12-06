import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer((req, res) => { const p = join('dist', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p)); }).listen(4197);
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1600, height: 1000 } });
await page.route(/fonts\./, r => r.abort());
for (const n of process.argv.slice(2)) { await page.goto(`http://localhost:4197/#/present/${n}?slide=11`); await page.waitForSelector('.slide'); await page.waitForTimeout(1500);
  const over = await page.evaluate(() => { const sl = document.querySelector('.slide__body'); return sl ? sl.scrollHeight - sl.clientHeight : -1; });
  console.log(n, 'overflow', over); await page.locator('.slide-scale').screenshot({ path: `/tmp/s11-${n}.png` }); }
await b.close(); server.close();
