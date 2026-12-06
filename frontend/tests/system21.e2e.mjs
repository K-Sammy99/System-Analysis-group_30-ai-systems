// Browser tests for System 21: environment, deck and each demo's main workflow.
// Usage: npm run build && node tests/system21.e2e.mjs [screenshotDir]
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
}).listen(4179);
const base = 'http://localhost:4179/';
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
for (const n of ['21']) {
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



// ---------- 21 Online LMS
await open('#/systems/21/demo?role=student');
await page.click('.chip:has-text("What is a data store?")');
check('21: tutor answers from the open lesson with its source', (await page.locator('.tutor-reply').textContent()).includes('held at rest') && (await page.locator('.tutor-reply small').textContent()).includes('Data stores'));
check('21: cited paragraph highlighted in the lesson', (await page.locator('.lesson section.is-cited').count()) === 1);
await page.click('.chip:has-text("jollof")');
check('21: off-topic question not answered', (await page.locator('.tutor-reply--none').count()) === 1);
await page.click('label:has-text("Assignment 1")');
await page.click('.chip:has-text("balanced")');
check('21: assignment mode gives a hint, not the answer', (await page.locator('.tutor-reply--hint').textContent()).startsWith('Hint'));
await page.click('button:has-text("Mark lesson complete")');
check('21: lesson completion recorded', await toast('Lesson completed'));
await page.click('button:has-text("Start exam")');
await page.click('.chip:has-text("What is a data store?")');
check('21: tutor locked during the exam', (await page.locator('.tutor-reply--locked').count()) === 1);
await page.click('button:has-text("Submit exam")');
check('21: unanswered questions block submission', await toast('unanswered'));
const correct = [0, 1, 0, 1, 1, 2, 1, 2];
for (let i = 0; i < 8; i++) await page.locator('.exam__q').nth(i).locator('input[type=radio]').nth(correct[i]).check();
await page.click('button:has-text("Submit exam")');
check('21: exam submitted and auto-marked', await toast('Exam submitted'));
check('21: grade forecast and exam-needed calculator', (await page.locator('.result__head strong').textContent()).includes('%') && (await page.locator('.demo-panel:has-text("My grade forecast") .alert').textContent()).includes('in the final exam'));
await page.click('.role-tab:has-text("Lecturer")');
await page.click('button:has-text("Build outline")');
check('21: empty syllabus rejected', await toast('No modules found'));
await page.click('button:has-text("Use sample syllabus")');
await page.click('button:has-text("Build outline")');
check('21: syllabus turned into 4 modules with Bloom-classified outcomes', (await page.locator('.outline__module').count()) === 4 && (await page.locator('.outline').textContent()).includes('Apply') && (await page.locator('.outline').textContent()).includes('Create'));
check('21: draft questions generated from lesson text', (await page.locator('.demo-panel:has-text("AI course builder") .list-rows li').count()) >= 4);
await page.click('button:has-text("Approve & publish course")');
check('21: course published by lecturer', await toast('Course published'));
const rows = await page.locator('.demo-panel:has-text("Item analysis") tbody tr').allTextContents();
check('21: item analysis flags too-easy, miskeyed and unused-distractor items', rows[2].includes('too easy') && rows[5].includes('negative discrimination') && rows[6].includes('option D chosen by nobody'), rows.map((r) => r.slice(0, 40)).join(' | '));
await page.click('.role-tab:has-text("Head of Department")');
await page.click('button:has-text("Release CSC 205 results")');
check('21: release blocked while a miskeyed item is unresolved', await toast('Resolve miskeyed items first'));
await page.click('.role-tab:has-text("Lecturer")');
await page.click('button:has-text("Rekey to C")');
check('21: miskeyed item rekeyed and scripts re-marked', await toast('Q6: Rekey'));
const st = await state('21');
check('21: rekey changes the key to the option strong students chose', st.items[5].key === 2);
const simRows = await page.locator('.demo-panel:has-text("similarity") .list-rows__block').first().textContent();
check('21: near-identical assignments flagged', simRows.includes('Kwame Asante') && simRows.includes('Yaw Boateng'));
await page.locator('button:has-text("Refer to panel")').first().click();
check('21: similarity decision recorded by lecturer', await toast('Decision recorded'));
await page.click('.role-tab:has-text("Head of Department")');
check('21: department analytics with at-risk students', (await page.locator('.demo-panel:has-text("At-risk") li').count()) >= 3);
await page.click('button:has-text("Release CSC 205 results")');
check('21: results released after moderation', await toast('Grades released'));
await page.click('.role-tab:has-text("Student")');
check('21: student sees released mark (8/8 after rekey)', (await page.locator('.demo-panel:has-text("Mid-semester exam") .alert').textContent()).includes('Released mark: 8/8'));
await page.screenshot({ path: `${shots}/21-student.png` });

// Mobile overflow check on each demo
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.route(/fonts\./, (r) => r.abort());
for (const n of ['21']) {
  await m.goto(base + `#/systems/${n}/demo`); await m.waitForSelector('.demo'); await m.waitForTimeout(300);
  check(`${n}: no horizontal overflow at 390 px`, await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
}
check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} System 21 checks passed`);
process.exit(failed ? 1 : 0);
