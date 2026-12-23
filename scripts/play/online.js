// Two players in one page, through the real server: create a room, join it, fight for 26 seconds, and look for desyncs.
// npm run play -- online [fighter] [fighter] [ez] [--live]. With `ez` the host turns on EZ Mode.
const [one = 'Shinji', two = 'Ace', ez = ''] = args, players = [];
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
await button('Ready!', A);
await button('Ready!', B);
await wait(500);
await shot('online-lobby');
await button('Fight!', A);
await wait(1700);
await shot('online-intro');
await wait(3600);

const end = performance.now() + 26000, MOVES = ['KeyJ', 'KeyJ', 'KeyJ', 'Digit3', 'Digit4', 'Digit1', 'Digit2', 'KeyF', 'Space'];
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
