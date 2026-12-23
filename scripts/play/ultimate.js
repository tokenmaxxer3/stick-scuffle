// One fighter's whole ultimate in Training, with pictures of the hit on the stage, the cutscene and the end.
// npm run play -- ultimate [fighter] [seconds to watch] [--live]
const [who = 'Shinji', seconds = '22'] = args, length = Number(seconds) * 1000;
await button('Training');
await wait(600);
await button(who);
await wait(400);
await button('Train!');
await wait(4500);
await button('Ultimate:');
await wait(200);
await press('KeyD', who === 'Brick' ? 1200 : 700); // they start 560 apart, and not every ultimate reaches that far; Brick's the least
await wait(300);
await press('Digit5', 80);
const t0 = performance.now(), late = [];
let last = t0, frames = 0;
const tick = () => {
  const now = performance.now();
  if (now - last > 40) late.push(`${Math.round(now - last)} ms at ${((now - t0) / 1000).toFixed(1)} s`);
  last = now;
  frames++;
  if (now - t0 < length) requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
let n = 0;
for (const at of [0.95, 1.1, 1.25, 1.4, 1.55, 1.7, 2.3, 3.5, 5, 7, 9, 11, 13, 15, 17, 18.5, 19.5, 20.5, 21.3].filter((s) => s * 1000 < length)) {
  await wait(at * 1000 - (performance.now() - t0));
  await shot(`${who.toLowerCase()}-${String(++n).padStart(2, '0')}-${at}s`);
}
await wait(length - (performance.now() - t0));
return { fighter: who, framesPerSecond: Math.round(frames / Number(seconds)), late };
