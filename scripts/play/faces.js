// The big portraits, side by side: npm run play -- faces [names,…] [moods,…] [color] [bare]
// Moods: calm, angry, roar, hurt, out. "bare" leaves out the moving element around them.
const [who = 'Ace,Brick,Zip', moods = 'angry', color = '0', bare = ''] = args;
const { ROSTER } = await import('/src/sim/characters/index.ts'), { drawTile, portrait } = await import('/src/render/portrait.ts');
const all = who === 'all' ? ROSTER.map((c) => c.id) : who.toLowerCase().split(','), M = moods.split(','), n = all.length * M.length;
const C = Math.ceil(Math.sqrt((n * innerWidth) / innerHeight)), rows = Math.ceil(n / C), s = Math.floor(Math.min(innerWidth / C, innerHeight / rows)), sheet = document.createElement('canvas'), c = sheet.getContext('2d');
sheet.width = s * C; sheet.height = s * rows;
let i = 0, slow = 0;
for (const id of all) for (const mood of M) {
  const ch = ROSTER.findIndex((r) => r.id === id), t0 = performance.now();
  c.save(); c.translate((i % C) * s, Math.floor(i / C) * s); c.beginPath(); c.rect(0, 0, s - 2, s - 2); c.clip();
  if (bare) { c.fillStyle = '#2a2a3a'; c.fillRect(0, 0, s, s); c.drawImage(portrait(ch, Number(color), mood), 0, 0, s, s); } else drawTile(c, s, s, ch, Number(color), 90 + i * 31, { mood });
  c.restore(); c.getImageData(0, 0, 1, 1); slow = Math.max(slow, performance.now() - t0); i++;
}
Object.assign(sheet.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999 });
document.body.innerHTML = ''; document.body.append(sheet);
await wait(50); await shot(`faces-${all.length > 3 ? 'all' : all.join('-')}-${M.join('-')}`);
return `${n} portraits, the slowest took ${Math.round(slow)} ms to paint`;
