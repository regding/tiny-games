'use strict';
/*
 * Loads every catalog entry in headless Chrome, starts it, and checks that
 * the game boots, renders, and runs without runtime exceptions.
 *
 *   node scripts/check-games.js
 *   node scripts/check-games.js --shots
 *   node scripts/check-games.js --only=beat-gates,neon-lanes
 *
 * Requires Chrome/Edge locally. Exits non-zero on failure.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.CHECK_PORT || 4180);
const BASE = `http://127.0.0.1:${PORT}`;
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots');
const MOBILE = args.includes('--mobile');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const SHOTS_DIR = path.join(os.tmpdir(), 'tiny-games-shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

function loadManifest() {
  const src = fs.readFileSync(path.join(ROOT, 'micro', 'manifest.js'), 'utf8');
  const sandbox = { window: {} };
  const fn = new Function('window', src + '\nreturn window.TINY_MANIFEST;');
  return fn(sandbox.window);
}

(async () => {
  const manifest = loadManifest();
  const games = ONLY ? manifest.filter((g) => ONLY.split(',').includes(g.id)) : manifest;
  if (!games.length) throw new Error('no games selected');

  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome/Edge not found; set CHROME_PATH');

  const server = spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.js')], {
    cwd: ROOT,
    env: Object.assign({}, process.env, { PORT: String(PORT) }),
    stdio: 'ignore'
  });

  let chrome;
  try {
    for (let i = 0; i < 60; i++) {
      try {
        const r = await fetch(BASE + '/');
        if (r.ok) break;
      } catch (e) {}
      await sleep(100);
    }

    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tg-check-'));
    chrome = spawn(chromePath, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
      '--no-first-run', '--disable-extensions',
      '--remote-debugging-port=9355',
      '--user-data-dir=' + profile,
      '--window-size=1280,800',
      'about:blank'
    ], { stdio: 'ignore' });

    let version;
    for (let i = 0; i < 80; i++) {
      try {
        version = await (await fetch('http://127.0.0.1:9355/json/version')).json();
        break;
      } catch (e) { await sleep(150); }
    }
    if (!version) throw new Error('CDP did not start');

    const target = await (await fetch('http://127.0.0.1:9355/json/new?about:blank', { method: 'PUT' })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });

    let id = 1;
    const pending = new Map();
    let errors = [];
    let consoleErrors = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id);
        pending.delete(m.id);
        m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
      }
      if (m.method === 'Runtime.exceptionThrown') {
        errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      }
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        consoleErrors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
      }
    });
    const send = (method, params) => {
      const mid = id++;
      ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
      return new Promise((resolve, reject) => pending.set(mid, { resolve, reject }));
    };
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || ''));
      return r.result.value;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    if (MOBILE) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: 390, height: 844, deviceScaleFactor: 2, mobile: true
      });
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    }
    fs.mkdirSync(SHOTS_DIR, { recursive: true });

    const results = [];
    for (const meta of games) {
      errors = [];
      consoleErrors = [];
      const url = BASE + '/play.html?game=' + encodeURIComponent(meta.id) + '&auto=1';
      await send('Page.navigate', { url });
      await sleep(350);

      let loaded = false;
      for (let i = 0; i < 30; i++) {
        try {
          loaded = await evaluate('!!window.__GAME__ && window.__GAME__.ready === true');
          if (loaded) break;
        } catch (e) {}
        await sleep(100);
      }
      await sleep(850);

      let state = null;
      let pixels = null;
      if (loaded) {
        try {
          state = await evaluate(`(() => {
            const g = window.__GAME__;
            return { state: g.state, frames: g.frames, score: g.score, id: g.meta.id, info: g.info };
          })()`);
          pixels = await evaluate(`(() => {
            const c = document.getElementById('tg-canvas');
            if (!c) return { sum: 0, lit: 0 };
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let sum = 0, lit = 0;
            for (let i = 0; i < d.length; i += 4 * 61) {
              const v = d[i] + d[i + 1] + d[i + 2];
              sum += v;
              if (v > 30) lit++;
            }
            return { sum, lit };
          })()`);
        } catch (e) {
          consoleErrors.push('evaluate failed: ' + e.message);
        }
      }

      await sleep(120);
      const earlyOver = state && state.state === 'over' && state.frames < 30;
      const ok = loaded &&
        state && state.state !== 'menu' && state.frames >= 5 &&
        state.id === meta.id &&
        pixels && pixels.lit >= 4 &&
        !earlyOver &&
        errors.length === 0 && consoleErrors.length === 0;

      results.push({ id: meta.id, ok, loaded, state, pixels, earlyOver, errors: errors.slice(), consoleErrors: consoleErrors.slice() });
      const status = ok ? 'PASS' : 'FAIL';
      console.log(
        status.padEnd(5) + meta.id.padEnd(22) +
        (state ? (state.state + ' frames=' + state.frames + ' score=' + state.score + ' lit=' + (pixels ? pixels.lit : 0)) : 'not loaded') +
        (earlyOver ? '  (ended immediately)' : '')
      );

      if (!ok) {
        for (const e of errors) console.log('  ERROR ' + e.split('\n')[0]);
        for (const e of consoleErrors) console.log('  CONSOLE ' + e.split('\n')[0]);
        try {
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(SHOTS_DIR, 'FAIL-' + meta.id + '.png'), Buffer.from(shot.data, 'base64'));
        } catch (e) {}
      } else if (SHOTS) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(SHOTS_DIR, meta.id + '.png'), Buffer.from(shot.data, 'base64'));
      }
    }

    const failed = results.filter((r) => !r.ok);
    console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed' + (MOBILE ? ' (mobile 390×844)' : ''));
    if (SHOTS) console.log('screenshots: ' + SHOTS_DIR);
    ws.close();
    process.exitCode = failed.length ? 1 : 0;
  } finally {
    if (chrome) chrome.kill();
    server.kill();
    await sleep(200);
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
