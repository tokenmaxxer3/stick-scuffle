// Victory screens side by side, without playing a match.
// npm run play -- win ace,jun 40,90,200 6 2 1280,720: fighters, frames (0 to 251, the poster lands at 86), columns, how many lose, window. Saves shots/win.jpg.
const { Finish } = await import('/src/render/finish.ts'), { charIndex } = await import('/src/sim/characters/index.ts');
const [who = 'ace', frames = '14,40,64,88,110,200', cols = '3', foes = '1', size = '1280,720'] = args, F = frames.split(',').map(Number), C = +cols, ids = who.toLowerCase().split(',');
const [W, H] = size.split(',').map(Number), w = Math.floor(1600 / C), h = Math.round((w * H) / W), cv = document.createElement('canvas'), one = document.createElement('canvas');
[cv.width, cv.height, one.width, one.height] = [1600, Math.ceil((F.length * ids.length) / C) * h, W, H];
let n = 0;
for (const id of ids) {
  const f = new Finish({ char: charIndex(id), color: 0 }, Array.from({ length: +foes }, (_, i) => ({ char: (charIndex(id) + 3 + i * 2) % 11, color: 1 + i })), 'Player');
  for (let t = 0; t <= Math.max(...F); t++) {
    f.draw(one.getContext('2d'), W, H, t);
    if (F.includes(t)) cv.getContext('2d').drawImage(one, (n % C) * w, Math.floor(n++ / C) * h, w, h);
  }
}
cv.style.cssText = `position:fixed;left:0;top:0;width:${Math.min(innerWidth, (innerHeight * cv.width) / cv.height)}px`;
document.body.replaceChildren(cv);
await shot('win');
return `${n} pictures`;
