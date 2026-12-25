// Two players in one page, through the real server: create a room, join it, fight for 26 seconds, and look for desyncs.
// npm run play -- online [fighter] [fighter] [ez|skip] [map, by name] [--live]. With `ez` the host turns on EZ Mode. With `skip` the first one lands the ultimate and both
// vote to skip its cutscene, one after the other (not with --live: only a dev build lets the script hand out an ultimate).
const [one = 'Shinji', two = 'Ace', ...more] = args, mode = more.find((a) => a === 'ez' || a === 'skip'), map = more.find((a) => a !== mode), ez = mode === 'ez', players = [];
const base = location.pathname;
document.body.replaceChildren();
document.body.style.cssText = 'margin:0;display:flex;background:#000';
for (const i of [0, 1]) {
  const f = document.createElement('iframe');
  f.style.cssText = 'width:50vw;height:100vh;border:0';
  f.allow = 'autoplay';
  f.src = `${base}?player=${i}`;
  document.body.append(f);
  await new Promise((r) => { f.onload = r; });
  players.push(f.contentWindow);
}
await wait(1500);
const [A, B] = players;
for (const w of players) {
  w.errors = [];
  const old = w.console.error;
  w.console.error = (...a) => { w.errors.push(a.join(' ')); old(...a); };
}

await button('Play online', A);
await button('Create room', A);
let code = '';
for (let i = 0; i < 360 && !code; i++) { code = /\b[A-Z]{5}\b/.exec(A.document.querySelector('[class*=code]')?.textContent ?? '')?.[0] ?? ''; await wait(250); } // the server may be asleep
if (!code) throw new Error(`No room: ${A.document.body.innerText.slice(0, 300)}`);
await button('Play online', B);
const input = [...B.document.querySelectorAll('input')].at(-1);
input.value = code;
input.dispatchEvent(new B.Event('input', { bubbles: true }));
await button('Join room', B);
await wait(1500);
await button(one, A);
await button(two, B);
await wait(400);
if (ez) {
  const rows = (w) => [...w.document.querySelectorAll('.cs-rules .stepper')].filter((r) => r.textContent.startsWith('EZ Mode'));
  rows(B)[0].click(); // only the host can
  await wait(400);
  if (!rows(A)[0].textContent.includes('Off')) throw new Error('A guest changed the rules');
  rows(A)[0].click();
  await wait(600);
  for (const w of players) if (!rows(w)[0].textContent.includes('On')) throw new Error('EZ Mode did not reach everybody');
}
if (map) {
  const on = (w) => w.document.querySelector('.stage-card').getAttribute('aria-label') === `Stage: ${map}`;
  for (let i = 0; i < 20 && !on(A); i++) { A.document.querySelector('.stage-card').click(); await wait(150); }
  await wait(600);
  for (const w of players) if (!on(w)) throw new Error(`Not everybody is on ${map}`);
}
await button('Ready!', A);
await button('Ready!', B);
await wait(500);
await shot('online-lobby');
await button('Fight!', A);
await wait(1700);
await shot('online-intro');
await wait(3600);

if (mode === 'skip') {
  const [a, b] = players.map((w) => w.app.online.session), at = Math.max(a.frame, b.frame) + 60, { ROSTER } = await import(`${base}src/sim/characters/index.ts`), { cutscene, lead } = ROSTER[a.state.fighters[0].char].moves.ult2;
  for (const x of [a, b]) { // the same on both sides on the same frame, also when that is replayed
    const simulate = x.simulate.bind(x);
    x.simulate = (f, ...more) => {
      const [p, q] = x.state.fighters;
      if (f === at) { Object.assign(p, { x: -60, facing: 1, ult: true }); Object.assign(q, { x: 60, facing: -1 }); }
      return simulate(f, ...more);
    };
  }
  const on = () => [a, b].map((x) => x.state.fighters[0].moveFrame), votes = () => [a, b].map((x) => x.state.votes).join();
  await wait(1300);
  await press('Digit5', 80, A);
  for (let i = 0; i < 100 && Math.min(...on()) < lead + 90; i++) await wait(50);
  await shot('skip-0');
  await press('Space', 90, A);
  await wait(700);
  await shot('skip-1');
  const one = votes(), still = Math.max(...on());
  await press('Space', 90, B);
  const t0 = performance.now();
  while (Math.min(...on()) < cutscene - 30 && performance.now() - t0 < 5000) await wait(5);
  const took = Math.round(performance.now() - t0);
  await shot('skip-2');
  if (one !== '1,1' || still > lead + 400 || took > 1000) throw new Error(`Not skipped: votes ${one}, frame ${still} of ${cutscene}, ${took} ms`);
  await wait(500);
  await shot('skip-3');
  await wait(3000);
}
const end = performance.now() + (mode === 'skip' ? 8000 : 26000), MOVES = ['KeyJ', 'KeyJ', 'KeyJ', 'Digit3', 'Digit4', 'Digit1', 'Digit2', 'KeyF', 'Space'];
const play = async (w, toward, away, seed) => {
  for (let i = seed; performance.now() < end; i++) {
    await press(i % 4 ? toward : away, 180 + ((i * 37) % 160), w);
    await press(MOVES[(i * 7 + seed) % 9], 60, w);
    await wait(90);
  }
};
await Promise.all([play(A, 'KeyD', 'KeyA', 1), play(B, 'KeyA', 'KeyD', 4), wait(9000).then(() => shot('online-fight'))]);
const errors = players.flatMap((w) => w.errors);
if (errors.length) throw new Error(errors.slice(0, 3).join('\n'));
return { room: 'made and joined', fighters: [one, two], desyncs: 0, errors: 0 };
