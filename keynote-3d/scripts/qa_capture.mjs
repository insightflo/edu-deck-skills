import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';

const here = path.dirname(fileURLToPath(import.meta.url));
const targetArg = process.argv[2];
const sample = targetArg
  ? path.resolve(targetArg)
  : path.resolve(here, '../examples/phase1-sample/index.html');
const outDir = process.env.K3D_SHOT_DIR || path.resolve(here, './shots');
const prefix = process.env.K3D_PREFIX || 'k3d';
await fs.mkdir(outDir, { recursive: true });

const result = {
  target: sample,
  pageerrors: [],
  consoleErrors: [],
  externalRequests: [],
  checks: {},
  sceneProbes: {},
  shots: {}
};

const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', err => result.pageerrors.push(String(err.message || err)));
page.on('console', msg => { if (msg.type() === 'error') result.consoleErrors.push(msg.text()); });
page.on('request', req => {
  const url = req.url();
  if (/^https?:\/\//i.test(url)) result.externalRequests.push(url);
});

async function probeCanvas() {
  return page.evaluate(() => {
    const c = document.querySelector('#stage');
    const probe = document.createElement('canvas');
    probe.width = 64; probe.height = 64;
    const g = probe.getContext('2d', { willReadFrequently: true });
    g.drawImage(c, 0, 0, 64, 64);
    const px = g.getImageData(0, 0, 64, 64).data;
    let sum = 0, lit = 0;
    for (let i = 0; i < px.length; i += 4) {
      const v = (px[i] + px[i + 1] + px[i + 2]) / 3;
      sum += v;
      if (v > 14) lit++;
    }
    const n = px.length / 4;
    return { mean: +(sum / n).toFixed(2), litRatio: +(lit / n).toFixed(3), width: c.width, height: c.height };
  });
}

// 1. Live cinema flight test (?headless=1 without ?quick)
const started = Date.now();
await page.goto(pathToFileURL(sample).href + '?headless=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.ready === true, null, { timeout: 10000 });
result.checks.readyMs = Date.now() - started;
result.checks.webgl2 = await page.evaluate(() => !!document.querySelector('#stage')?.getContext('webgl2'));
result.checks.version = await page.evaluate(() => window.kn3d?.version);
result.checks.hasKn3d = await page.evaluate(() => typeof window.kn3d?.go === 'function');
result.checks.hasWebglDeck = await page.evaluate(() => typeof window.webglDeck?.goto === 'function');
result.checks.sceneCount = await page.evaluate(() => window.kn3d.scenes.length);
result.checks.initialState = await page.evaluate(() => window.kn3d.state());

await page.mouse.click(1120, 360);
await page.waitForTimeout(380);
result.checks.afterClick = await page.evaluate(() => window.kn3d.state());

await page.mouse.wheel(0, 260);
await page.waitForTimeout(550);
result.checks.afterWheel = await page.evaluate(() => window.kn3d.state());

// Trigger continuous cross-place fly-through via #2-1 and capture mid-flight frame!
await page.evaluate(() => { location.hash = '#2-1'; });
await page.waitForTimeout(950);
result.checks.midFlight = await page.evaluate(() => window.kn3d.state());
const transitFile = path.join(outDir, `${prefix}-transit.png`);
await page.screenshot({ path: transitFile, fullPage: false });
result.shots[`${prefix}-transit.png`] = transitFile;

// Wait for arrival at #2-2 via hash
await page.evaluate(() => { location.hash = '#2-2'; });
await page.waitForTimeout(500);
result.checks.afterHash = await page.evaluate(() => window.kn3d.state());
result.checks.hash = await page.evaluate(() => location.hash);

await page.keyboard.press('.');
await page.waitForTimeout(120);
result.checks.blackoutOn = await page.evaluate(() => document.body.classList.contains('blackout'));
await page.keyboard.press('.');
await page.waitForTimeout(120);
result.checks.blackoutOff = await page.evaluate(() => !document.body.classList.contains('blackout'));

// 2. Capture every architectural place settled cleanly (?quick&headless=1)
const quickStarted = Date.now();
await page.goto(pathToFileURL(sample).href + '?quick&headless=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.ready === true, null, { timeout: 10000 });
result.checks.quickReadyMs = Date.now() - quickStarted;

const count = result.checks.sceneCount;
for (let s = 1; s <= count; s++) {
  await page.evaluate(([si, bi]) => window.kn3d.go(si, bi), [s, 1]);
  await page.waitForTimeout(260);
  const name = `${prefix}-place${s}.png`;
  const file = path.join(outDir, name);
  await page.screenshot({ path: file, fullPage: false });
  result.shots[name] = file;
  result.sceneProbes[`place${s}`] = await probeCanvas();
}

// 3. Overview ('o') live 3D capture verification
await page.keyboard.press('o');
await page.waitForTimeout(450);
const ovFile = path.join(outDir, `${prefix}-overview.png`);
await page.screenshot({ path: ovFile, fullPage: false });
result.shots[`${prefix}-overview.png`] = ovFile;
result.checks.overviewThumbCount = await page.evaluate(() =>
  [...document.querySelectorAll('#ovGrid .ov-thumb')].filter(img => img.src && img.src.startsWith('data:image/jpeg')).length
);

await browser.close();

const allProbesOk = Object.values(result.sceneProbes).every(p => p.mean > 8 && p.litRatio > 0.12);
const pass = result.pageerrors.length === 0
  && result.consoleErrors.length === 0
  && result.externalRequests.length === 0
  && result.checks.webgl2 === true
  && result.checks.hasKn3d === true
  && result.checks.hasWebglDeck === true
  && result.checks.readyMs < 10000
  && result.checks.quickReadyMs < 5000
  && result.checks.afterClick.beat === 2
  && result.checks.afterWheel.beat === 3
  && result.checks.afterHash.scene === 2
  && result.checks.afterHash.beat === 2
  && result.checks.blackoutOn === true
  && result.checks.blackoutOff === true
  && result.checks.overviewThumbCount === count
  && allProbesOk;

console.log(JSON.stringify({ pass, ...result }, null, 2));
process.exit(pass ? 0 : 1);
