// Records tools/video/dfd-lesson.html to public/images/online-learning/lesson3-dfd-balancing.mp4 (+ poster).
// Usage (needs Playwright's Chromium and ffmpeg): node tools/video/record.mjs
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const here = resolve('tools/video');
const out = resolve('public/images/online-learning');
const tmp = resolve('test-results/video-tmp');
mkdirSync(out, { recursive: true }); mkdirSync(tmp, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: tmp, size: { width: 1280, height: 720 } } });
const page = await ctx.newPage();
await page.goto('file://' + join(here, 'dfd-lesson.html'));
await page.waitForTimeout(42500);
await ctx.close(); await browser.close();
const webm = join(tmp, readdirSync(tmp).find((f) => f.endsWith('.webm')));
const mp4 = join(out, 'lesson3-dfd-balancing.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.3', '-i', webm, '-t', '42', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '20', '-i', mp4, '-frames:v', '1', '-vf', 'scale=640:-2', '-c:v', 'libwebp', '-quality', '80', join(out, 'lesson3-dfd-balancing-poster.webp')]);
rmSync(tmp, { recursive: true, force: true });
console.log('wrote', mp4);
