// TURKEY RUN — headless play-test and screenshot runner.
// Serves game/, drives it in headless Chrome with real keyboard/mouse input,
// checks for console errors and outside requests, walks the whole loop
// (title -> play -> flap -> pause -> game over -> restart -> win -> restart),
// takes the 4 screenshots from shots.json, then runs main.ts twice and
// compares the dossiers byte for byte.
//
//   node test-headless.mjs
// Exits 0 when every check passes, 1 otherwise.

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/home/hatch/workspace/chromium-cdp/package.json');
const puppeteer = require('puppeteer-core');

const here = fileURLToPath(new URL('.', import.meta.url));
const PORT = 8902;
const BASE = `http://localhost:${PORT}`;
const SHOTS = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const server = spawn('node', [join(here, 'serve.ts'), '--port', String(PORT)], {
    cwd: here,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverLog = '';
  server.stdout.on('data', (d) => { serverLog += d; });
  server.stderr.on('data', (d) => { serverLog += d; });
  await sleep(1200);

  const browser = await puppeteer.launch({
    executablePath: '/home/hatch/workspace/chromium-cdp/chrome-extract/opt/google/chrome/chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--window-size=1280,720'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const outsideRequests = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    page.on('requestfailed', (req) => failedRequests.push(`${req.url()} ${req.failure()?.errorText}`));
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:')) {
        outsideRequests.push(url);
      }
    });

    // --- 1. Load: title screen, no errors ---------------------------------
    await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle0', timeout: 20000 });
    await page.waitForFunction(() => typeof window.__turkey !== 'undefined', { timeout: 15000 });
    await sleep(600);
    check('page loads, title screen shown', (await page.evaluate(() => window.__turkey.screen)) === 'title');
    check('canvas has non-blank pixels', await page.evaluate(() => {
      const canvas = document.getElementById('game');
      const ctx = canvas.getContext('2d');
      const data = ctx.getImageData(0, 0, 1280, 720).data;
      let lit = 0;
      for (let i = 0; i < data.length; i += 400) if (data[i] + data[i + 1] + data[i + 2] > 24) lit += 1;
      return lit > 100;
    }));

    // --- 2. Start and play with real input --------------------------------
    await page.keyboard.press('Enter');
    await sleep(400);
    check('Enter starts the game', (await page.evaluate(() => window.__turkey.screen)) === 'play');

    const startPos = await page.evaluate(() => ({ x: window.__turkey.world.player.x, y: window.__turkey.world.player.y }));
    await page.keyboard.down('KeyW');
    await sleep(1200);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyS');
    await sleep(800);
    await page.keyboard.up('KeyS');
    await sleep(2500);
    const afterPlay = await page.evaluate(() => ({
      screen: window.__turkey.screen,
      px: window.__turkey.world.player.x,
      py: window.__turkey.world.player.y,
      obstacles: window.__turkey.world.obstacles.length,
      corns: window.__turkey.world.corns.length,
      particles: window.__turkey.world.particles.length,
      score: window.__turkey.score,
      distance: window.__turkey.world.distanceM,
      lives: window.__turkey.world.lives,
    }));
    check('player steers with W/S', Math.abs(afterPlay.py - startPos.y) > 20,
      `moved ${Math.abs(afterPlay.py - startPos.y).toFixed(0)}px vertically`);
    check('obstacles spawn during play', afterPlay.obstacles > 0, `${afterPlay.obstacles} alive`);
    check('distance and score grow', afterPlay.distance > 50 && afterPlay.score > 0,
      `${afterPlay.distance.toFixed(0)} m, score ${afterPlay.score}`);
    check('still playing after ~4.5s of running', afterPlay.screen === 'play', afterPlay.screen);

    // --- 3. Flap ------------------------------------------------------------
    const beforeFlap = await page.evaluate(() => window.__turkey.world.player.y);
    await page.keyboard.press('Space');
    // Sample the turkey's height over the next 300 ms: a flap lifts it, then
    // gravity brings it back down, so the peak (minimum y) is the signal.
    let peakY = beforeFlap;
    for (let i = 0; i < 6; i += 1) {
      await sleep(50);
      const y = await page.evaluate(() => window.__turkey.world.player.y);
      if (y < peakY) peakY = y;
    }
    const flapCd = await page.evaluate(() => window.__turkey.world.player.flapCooldown);
    check('Space flaps (cooldown spent, turkey rises)', flapCd > 0 && beforeFlap - peakY > 25,
      `cooldown ${flapCd.toFixed(2)}s, y ${beforeFlap.toFixed(0)} -> peak ${peakY.toFixed(0)}`);

    // --- 4. Pause / resume ---------------------------------------------------
    await page.keyboard.press('KeyP');
    await sleep(200);
    check('P pauses', (await page.evaluate(() => window.__turkey.screen)) === 'paused');
    await page.keyboard.press('KeyP');
    await sleep(200);
    check('P resumes', (await page.evaluate(() => window.__turkey.screen)) === 'play');

    // --- 5. Game over -> restart ----------------------------------------------
    await page.evaluate(() => window.__turkey.damage(99));
    await sleep(300);
    check('lethal damage shows game over', (await page.evaluate(() => window.__turkey.screen)) === 'over');
    await page.keyboard.press('KeyR');
    await sleep(300);
    const afterRestart = await page.evaluate(() => ({
      screen: window.__turkey.screen,
      lives: window.__turkey.world.lives,
      score: window.__turkey.score,
    }));
    check('R restarts from game over', afterRestart.screen === 'play' && afterRestart.lives === 3 && afterRestart.score < 30,
      JSON.stringify(afterRestart));

    // --- 6. Win -> restart -----------------------------------------------------
    await page.evaluate(() => window.__turkey.win());
    await sleep(300);
    check('win screen shows', (await page.evaluate(() => window.__turkey.screen)) === 'win');
    await page.keyboard.press('KeyR');
    await sleep(300);
    check('R restarts from win', (await page.evaluate(() => window.__turkey.screen)) === 'play');

    // --- 7. Error / network hygiene -------------------------------------------
    check('zero console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
    check('zero page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
    check('zero failed requests', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));
    check('zero outside requests', outsideRequests.length === 0, outsideRequests.slice(0, 3).join(' | '));

    // --- 8. Screenshots from shots.json -----------------------------------------
    for (const shot of SHOTS) {
      const shotPage = await browser.newPage();
      await shotPage.setViewport({ width: 1280, height: 720 });
      const shotErrors = [];
      shotPage.on('pageerror', (err) => shotErrors.push(String(err)));
      await shotPage.goto(`${BASE}/index.html${shot.query}`, { waitUntil: 'networkidle0', timeout: 20000 });
      await shotPage.waitForFunction(() => window.__shotReady === true, { timeout: 30000 });
      await sleep(150);
      const state = await shotPage.evaluate(() => ({
        screen: window.__turkey.screen,
        score: window.__turkey.score,
        distance: Math.floor(window.__turkey.world.distanceM),
        obstacles: window.__turkey.world.obstacles.length,
      }));
      const outPath = join(here, 'screenshots', shot.name);
      await shotPage.screenshot({ path: outPath, type: 'jpeg', quality: 82 });
      const bytes = statSync(outPath).size;
      check(`shot ${shot.name} renders (${state.screen}, score ${state.score}, ${state.distance} m, ${state.obstacles} obstacles)`,
        shotErrors.length === 0 && bytes > 10000 && bytes <= 262144, `${bytes} bytes`);
      await shotPage.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }

  // --- 9. Dossier: main.ts runs twice, byte-identical -------------------------
  const { execFileSync } = await import('node:child_process');
  for (const dir of ['out1', 'out2']) {
    execFileSync('node', ['main.ts'], {
      cwd: here,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: join(here, dir) },
      stdio: 'pipe',
    });
  }
  const d1 = readFileSync(join(here, 'out1', 'dossier.json'));
  const d2 = readFileSync(join(here, 'out2', 'dossier.json'));
  check('main.ts runs twice, dossiers byte-identical', d1.equals(d2), `${d1.length} bytes`);
  const dossier = JSON.parse(d1.toString('utf8'));
  check('dossier under 1.5 MiB', d1.length < 1572864, `${d1.length} bytes`);
  check('game files copied to out', existsSync(join(here, 'out1', 'game', 'index.html'))
    && existsSync(join(here, 'out1', 'game', 'src', 'world.js')));
  check('screenshots copied to out', SHOTS.every((s) => existsSync(join(here, 'out1', 'screenshots', s.name))));

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${passed}/${results.length} checks passed.`);
  if (failed.length > 0) {
    console.log('FAILED:');
    for (const f of failed) console.log(` - ${f.name} ${f.detail}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('TEST RUNNER CRASHED:', err);
  process.exitCode = 1;
});