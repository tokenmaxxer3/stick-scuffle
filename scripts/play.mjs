// Plays the game in an invisible Chrome on the real graphics card, prints what the script returns, and closes Chrome again.
// Usage: npm run play -- <script> [args...] [--live] [--url=...] [--size=1600,900] [--slow] [--calm]
//   <script> is a name in scripts/play/ or a path. --live plays the public page, otherwise it is http://localhost:5173/.
//   --slow also lists what was running in frames longer than 45 ms. --calm plays like a computer that is set to show less motion.
// Inside a script: args, wait(ms), shot(name), button(text, win), key(code, down, win), press(code, ms, win). Pictures go to shots/.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LIVE = 'https://tokenmaxxer3.github.io/stick-scuffle/';
const CHROMES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'];

const argv = process.argv.slice(2), [name, ...args] = argv.filter((a) => !a.startsWith('--'));
const flag = (n) => { const a = argv.find((x) => x === `--${n}` || x.startsWith(`--${n}=`)); return a && (a.split('=').slice(1).join('=') || true); };
const chrome = process.env.CHROME ?? CHROMES.find((p) => existsSync(p));
if (!name || !chrome) { console.log(name ? 'Chrome not found: set CHROME to its path.' : 'Which script? For example: npm run play -- ultimate Shinji'); process.exit(1); }
const file = existsSync(name) ? name : join(import.meta.dirname, 'play', `${name}.js`);
const url = flag('url') || (flag('live') ? LIVE : 'http://localhost:5173/'), shots = join(import.meta.dirname, '..', 'shots');
const dir = mkdtempSync(join(tmpdir(), 'stick-scuffle-'));

/** Put in front of every script. */
const HELPERS = `
const args = ${JSON.stringify(args)};
const wait = (n) => new Promise((r) => setTimeout(r, n));
const shot = async (name) => { window.__shot = name; while (window.__shot) await wait(10); };
const button = async (text, win = window, tries = 120) => {
  for (let i = 0; i < tries; i++) {
    const b = [...win.document.querySelectorAll('button')].find((x) => !x.disabled && (x.getAttribute('aria-label') || x.textContent || '').trim().includes(text));
    if (b) return b.click();
    await wait(250);
  }
  throw new Error('No button "' + text + '" on: ' + win.document.body.innerText.slice(0, 300));
};
const key = (code, down, win = window) => win.dispatchEvent(new win.KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
const press = async (code, ms = 60, win = window) => { key(code, true, win); await wait(ms); key(code, false, win); };
`;

const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${flag('size') || '1600,900'}`, ...(flag('calm') ? ['--force-prefers-reduced-motion'] : []), '--no-first-run', '--no-default-browser-check',
  '--mute-audio', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const wait = (n) => new Promise((r) => setTimeout(r, n));
let code = 0;
try {
  let tab;
  for (let i = 0; i < 60 && !tab; i++) {
    await wait(250);
    try { const port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* still starting */ }
  }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const open = new Map(), seen = new Set();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (open.has(d.id)) { open.get(d.id)(d); open.delete(d.id); return; }
    let bad = '';
    if (d.method === 'Runtime.exceptionThrown') bad = `PAGE ERROR ${d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text}`;
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') bad = `CONSOLE ERROR ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`;
    if (bad && !seen.has(bad)) { seen.add(bad); code = 1; console.log(bad.slice(0, 600)); }
  };
  const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');
  const went = await send('Page.navigate', { url });
  if (went.result?.errorText) throw new Error(`${url} does not open (${went.result.errorText}). Is the game running? npm run dev`);
  await wait(4000); // the menu, and the sounds
  if (flag('slow')) { await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 500 }); await send('Profiler.start'); }

  let done = false;
  const watch = (async () => {
    while (!done) {
      const n = (await send('Runtime.evaluate', { expression: 'window.__shot || ""', returnByValue: true })).result?.result?.value;
      if (n) {
        const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
        mkdirSync(shots, { recursive: true });
        writeFileSync(join(shots, `${n}.jpg`), Buffer.from(q.result.data, 'base64'));
        await send('Runtime.evaluate', { expression: 'window.__shot = ""' });
      }
      await wait(30);
    }
  })();
  const r = await send('Runtime.evaluate', { expression: `(async () => {${HELPERS}${readFileSync(file, 'utf8')}\n})()`, awaitPromise: true, returnByValue: true });
  done = true;
  await watch;
  if (r.result.exceptionDetails) { code = 1; console.log('SCRIPT FAILED', r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text); }
  else console.log(JSON.stringify(r.result.result.value, null, 1));
  if (flag('slow')) slowFrames((await send('Profiler.stop')).result.profile);
} catch (e) {
  console.log('FAILED', e.message);
  code = 1;
}
p.kill();
await wait(800);
try { rmSync(dir, { recursive: true, force: true }); } catch { /* Chrome still holds it; the system clears its temp folder */ }
process.exit(code);

/** The last frames that took more than 45 ms, and the functions they were spent in. */
function slowFrames(profile) {
  const by = new Map(profile.nodes.map((n) => [n.id, n]));
  for (const n of profile.nodes) for (const k of n.children ?? []) by.get(k).up = n.id;
  let t = profile.startTime, from = t, span = [];
  const spans = [];
  profile.samples.forEach((s, i) => {
    t += profile.timeDeltas[i];
    if (by.get(s).callFrame.functionName !== '(idle)') { span.push([s, profile.timeDeltas[i]]); return; }
    if (t - from > 45000 && span.length) spans.push([from, t - from, span]);
    span = [];
    from = t;
  });
  for (const [at, len, list] of spans.slice(-8)) {
    const sum = new Map();
    for (const [s, d] of list) {
      const once = new Set();
      for (let n = by.get(s); n; n = by.get(n.up)) {
        const f = n.callFrame, k = `${f.functionName || '?'}  ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`;
        if (!once.has(k)) { once.add(k); sum.set(k, (sum.get(k) ?? 0) + d); }
      }
    }
    console.log(`-- ${Math.round((at - profile.startTime) / 1000)} ms in: ${Math.round(len / 1000)} ms`);
    console.log([...sum].sort((a, b) => b[1] - a[1]).slice(0, 26).filter(([, d]) => d > 4000).map(([k, d]) => `   ${Math.round(d / 1000)} ${k}`).join('\n'));
  }
}
