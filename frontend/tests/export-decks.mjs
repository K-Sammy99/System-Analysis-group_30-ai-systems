// Exports each built system's deck to presentations/system_NN/ as PPTX (via the app's own exporter).
// Usage: npm run build && node tests/export-decks.mjs 01 02 03 ...
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const p = join('dist', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p)); }).listen(4176);
const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage();
await p.route(/fonts\./, (r) => r.abort());
for (const n of process.argv.slice(2)) {
  await p.goto('about:blank'); await p.goto(`http://localhost:4176/#/present/${n}`); await p.waitForSelector('.slide');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.click('button[aria-label="Download PowerPoint"]')]);
  const dir = n === '00' ? '../presentations/option_1' : `../presentations/system_${n}`; mkdirSync(dir, { recursive: true });
  await d.saveAs(`${dir}/${d.suggestedFilename()}`); console.log('saved', d.suggestedFilename());
}
await b.close(); server.close();
