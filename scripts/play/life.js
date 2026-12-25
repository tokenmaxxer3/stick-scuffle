// life.js <kinds,...> <names,...> [cell px] [tag] [facing] : rows of single frames. kinds: idle run fidget jump guard cheer stop land
const [kinds = 'idle,run', who = 'ace,brick,zip', size = '150', tag = '', way = '1'] = args, ALL = ['ace', 'brick', 'zip', 'volt', 'comet', 'twine', 'kj', 'jun', 'shinji', 'arsen', 'sen', 'vesper'], R = app.renderer;
const h = Number(size), w = Math.round(h * 0.94), COLS = Math.floor(innerWidth / w), rows = [], sheet = document.createElement('canvas'), c = sheet.getContext('2d');
for (const n of who === 'all' ? ALL : who.split(',')) for (const k of kinds.split(',')) rows.push([n, k]);
sheet.width = innerWidth; sheet.height = innerHeight; Object.assign(sheet.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, background: '#000' });
c.font = 'bold 13px sans-serif';
const STEP = { idle: 9, run: 2, fidget: 7, jump: 4, guard: 6, cheer: 9, stop: 2, land: 1 };
for (const [r, [name, kind]] of rows.entries()) {
  if ((r + 1) * h > innerHeight + 2) break;
  app.startTraining(ALL.indexOf(name), 0, 0); app.advance = () => {};
  for (let i = 0; i < 300; i++) app.tick();
  const s = app.match.state, [me, foe] = s.fighters, dir = Number(way); foe.x = 300 * dir; me.facing = dir;
  const code = dir > 0 ? 'KeyD' : 'KeyA';
  if (kind === 'run') { me.x = -300 * dir; key(code, true); for (let i = 0; i < 18; i++) { app.tick(); app.draw(); } }
  if (kind === 'stop') { me.x = -200 * dir; key(code, true); for (let i = 0; i < 24; i++) { app.tick(); app.draw(); } key(code, false); }
  if (kind === 'idle') for (let i = 0; i < 20; i++) { app.tick(); app.draw(); }
  if (kind === 'fidget') for (let i = 0; i < 40; i++) { app.tick(); app.draw(); }
  if (kind === 'jump') key('Space', true);
  if (kind === 'guard') key('KeyF', true);
  if (kind === 'fidget') { const m = R.visuals[0].motion; m.stood = 326; }
  if (kind === 'cheer') { s.phase = 2; s.winner = 0; }
  for (let i = 0; i < COLS; i++) {
    for (let j = 0; j < STEP[kind]; j++) { app.tick(); if (kind === 'cheer') { s.phase = 2; s.winner = 0; R.update(s); } else app.draw(); }
    if (kind === 'jump' && i === 2) key('Space', false);
    R.still = { x: me.x, y: me.y - 42, zoom: (h * 720) / (118 * innerHeight) }; R.updateCamera(s, true); const keep = R.visuals[1]; R.visuals[1] = undefined; app.draw(); R.visuals[1] = keep;
    c.drawImage(R.canvas, R.W / 2 - (w / 2) * (R.W / innerWidth), R.H / 2 - (h / 2) * (R.H / innerHeight), w * (R.W / innerWidth), h * (R.H / innerHeight), i * w, r * h, w - 1, h - 1);
  }
  c.fillStyle = '#ff0'; c.fillText(`${name} ${kind}`, 4, r * h + 14);
  for (const k of ['KeyD', 'KeyA', 'Space', 'KeyF']) key(k, false);
  R.still = null;
}
document.body.append(sheet); await shot(`life${tag}`); return 'ok';
