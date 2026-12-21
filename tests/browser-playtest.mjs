// browser-playtest.mjs — headless Chromium plays THE TIDE VAULT by real
// mouse clicks through the whole chain, then renders the four screenshots.
// Needs playwright-core + a Chromium build from the local tools folder.
// Run: node tests/browser-playtest.mjs
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const coreCandidates = [
  join(homedir(), 'workspace/makefun-agent/tools/node_modules/playwright-core/index.mjs'),
  'playwright-core',
];
let chromium = null;
for (const candidate of coreCandidates) {
  try {
    ({ chromium } = await import(candidate));
    break;
  } catch { /* try the next candidate */ }
}
if (!chromium) throw new Error('playwright-core not found in the local tools folder');
const chromiumPath = join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');

const PORT = 8931;
const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: repo, stdio: 'pipe' });
await new Promise((resolve) => setTimeout(resolve, 900));

const browser = await chromium.launch({
  ...(existsSync(chromiumPath) ? { executablePath: chromiumPath } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });

const readState = () => page.evaluate(() => {
  const s = window.__tideVault.state;
  return {
    phase: s.phase, locks: { ...s.locks }, inventory: s.inventory.map((i) => i.id),
    overlay: s.overlay, clicks: s.clicks, code: s.code,
    dialOrder: [...s.dialOrder], dialRings: [...s.dialRings], message: s.message,
  };
});
const click = async (x, y, label) => {
  await page.mouse.click(x, y);
  await page.waitForTimeout(160);
  const s = await readState();
  console.log(`click ${label} -> locks=${JSON.stringify(s.locks)} inv=${s.inventory.join(',')} overlay=${s.overlay} phase=${s.phase}`);
  return s;
};

await page.goto(`http://127.0.0.1:${PORT}/?seed=7`);
await page.waitForTimeout(700);
console.log('start', JSON.stringify(await readState()));

await click(620, 590, 'rug (brass key)');
await click(420, 470, "desk (keeper's note)");
let s = await click(1092, 290, 'padlock');
if (!s.locks.chain) throw new Error('chain lock did not open');
await click(700, 200, 'painting (tide chart)');
await click(1194, 280, 'keypad panel');
s = await readState();
if (s.overlay !== 'keypad') throw new Error('keypad overlay did not open');

const keyCenter = (digit) => {
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'];
  const i = labels.indexOf(digit);
  return [492 + (i % 3) * 104 + 46, 314 + Math.floor(i / 3) * 62 + 26];
};
for (const d of '9999') { const [x, y] = keyCenter(d); await page.mouse.click(x, y); await page.waitForTimeout(120); }
s = await readState();
console.log('after wrong code', JSON.stringify(s.locks), s.message);
if (s.locks.keypad) throw new Error('wrong code opened the keypad');
for (const d of s.code) { const [x, y] = keyCenter(d); await page.mouse.click(x, y); await page.waitForTimeout(140); }
s = await readState();
console.log('after right code', JSON.stringify(s.locks), 'overlay', s.overlay);
if (!s.locks.keypad) throw new Error('keypad lock did not open');

await click(890, 300, 'bookshelf (bookmarks)');
await click(1092, 452, 'dial panel');
s = await readState();
if (s.overlay !== 'dial') throw new Error('dial overlay did not open');
const SYMBOLS = ['moon', 'wave', 'star', 'fish'];
for (let ring = 0; ring < 3; ring += 1) {
  s = await readState();
  let turns = (SYMBOLS.indexOf(s.dialOrder[ring]) - SYMBOLS.indexOf(s.dialRings[ring]) + 4) % 4;
  while (turns > 0) {
    await page.mouse.click(458 + ring * 182, 376);
    await page.waitForTimeout(160);
    turns -= 1;
  }
}
s = await readState();
console.log('after dial', JSON.stringify(s.locks), s.dialRings.join(','));
if (!s.locks.dial) throw new Error('dial lock did not open');

await click(1178, 452, 'great wheel');
await page.waitForTimeout(1600);
s = await readState();
console.log('final', JSON.stringify(s));
if (s.phase !== 'escaped') throw new Error('did not escape');

for (const [mode, file] of [['cover', '1-cover.jpg'], ['keypad', '2-keypad.jpg'], ['dial', '3-dial.jpg'], ['escape', '4-escape.jpg']]) {
  await page.goto(`http://127.0.0.1:${PORT}/?shot=${mode}&seed=7`);
  await page.waitForTimeout(650);
  await page.screenshot({ path: join(repo, 'screenshots', file), type: 'jpeg', quality: 88 });
  const bytes = statSync(join(repo, 'screenshots', file)).size;
  console.log(`shot ${file}: ${bytes} bytes`);
  if (bytes > 262144) throw new Error(`${file} over 256 KiB`);
}

console.log('JS errors:', errors.length ? errors : 'none');
await browser.close();
server.kill();
if (errors.length) process.exit(1);
console.log('PLAYTEST PASS: full chain by real clicks, escaped, 4 screenshots.');
