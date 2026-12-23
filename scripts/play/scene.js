// A contact sheet of one cutscene: pictures at even distances, without playing the fight.
// npm run play -- scene [fighter] [from second] [to second] [how many] [columns] [against whom] [low]
const [who = 'Brick', from = '0', to = '', count = '30', cols = '6', against = 'Ace', low = ''] = args;
const { ROSTER } = await import('/src/sim/characters/index.ts'), { drawCutscene, lengthOf } = await import('/src/render/cutscene.ts');
const find = (n) => ROSTER.findIndex((c) => c.id === n.toLowerCase()), me = { char: find(who), color: 0 }, foe = { char: find(against), color: 1 };
const n = Number(count), C = Number(cols), w = Math.floor(innerWidth / C), h = Math.round((w * 390) / 800), end = to ? Number(to) : lengthOf(me) / 60, a = Number(from);
const sheet = document.createElement('canvas'), c = sheet.getContext('2d'), one = document.createElement('canvas');
sheet.width = w * C; sheet.height = h * Math.ceil(n / C); one.width = w; one.height = h;
c.font = 'bold 13px sans-serif';
let slow = [0, 0];
for (let i = 0; i < n; i++) {
  const t = a + ((end - a) * i) / Math.max(1, n - 1), fr = Math.max(1, Math.min(lengthOf(me), Math.round(t * 60) + 1)), t0 = performance.now();
  drawCutscene(one.getContext('2d'), w, h, fr, me, foe, low === 'low');
  one.getContext('2d').getImageData(0, 0, 1, 1);
  const ms = performance.now() - t0; if (ms > slow[0]) slow = [ms, t];
  c.drawImage(one, (i % C) * w, Math.floor(i / C) * h, w - 2, h - 2);
  c.fillStyle = '#000'; c.fillRect((i % C) * w, Math.floor(i / C) * h, 44, 16); c.fillStyle = '#ff0'; c.fillText(t.toFixed(2), (i % C) * w + 4, Math.floor(i / C) * h + 12);
}
Object.assign(sheet.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999 });
document.body.innerHTML = ''; document.body.append(sheet);
await wait(50); await shot(`scene-${who.toLowerCase()}-${from}`);
return `${n} pictures, slowest ${Math.round(slow[0])} ms at ${slow[1].toFixed(2)} s, of ${(lengthOf(me) / 60).toFixed(2)} s`;
