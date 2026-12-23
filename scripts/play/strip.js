// A film strip of a move: game frames one after another, side by side on one picture.
// npm run play -- docs/play/strip.js [fighter] [key] [first frame] [every] [percent] [width] [distance]
//   key: 1 to 4, J, or 5 for the ultimate. percent: how hurt the other one is. width: how much of the stage to show; 300 is close, 1100 is wide.
// Above each picture: the frame since the key was pressed, the frame of the move, and how much of the hit pause is left.
const [who = 'KJ', what = '4', first = '1', every = '1', percent = '0', width = '420', distance = '50'] = args;
const NAMES = ['ace', 'brick', 'zip', 'volt', 'comet', 'twine', 'kj', 'jun', 'shinji'], code = what === 'J' ? 'KeyJ' : `Digit${what}`;
app.startTraining(NAMES.indexOf(who.toLowerCase()), 0, 3);
app.advance = () => {}; // from here on, time only moves when this script says so
for (let i = 0; i < 330; i++) app.tick(); // versus screen and countdown
const pair = () => app.match.state.fighters, R = app.renderer;
pair()[1].x = pair()[0].x + Number(distance);
pair()[1].percent = app.training.percent = Number(percent);
pair()[0].ult = what === '5';
for (let i = 0; i < 40; i++) { app.tick(); app.draw(); }
const COLS = 6, COUNT = 24, w = Math.floor(innerWidth / COLS), h = Math.floor(w * 0.72), sheet = document.createElement('canvas'), c = sheet.getContext('2d');
sheet.width = innerWidth; sheet.height = innerHeight;
Object.assign(sheet.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, background: '#000' });
c.font = 'bold 15px sans-serif';
key(code, true);
for (let frame = 1, n = 0; n < COUNT; frame++) {
  app.tick(); app.draw();
  if (frame === 6) key(code, false);
  if (frame < Number(first) || (frame - Number(first)) % Number(every)) continue;
  const [a, b] = pair(), [sx, sy] = R.toScreen((a.x + b.x) / 2, (a.y + b.y) / 2 - 40), cw = Number(width) * (R.W / 1600), ch = cw * 0.72, x = (n % COLS) * w, y = Math.floor(n / COLS) * h;
  c.drawImage(R.canvas, Math.max(0, Math.min(R.W - cw, sx - cw / 2)), Math.max(0, Math.min(R.H - ch, sy - ch / 2)), cw, ch, x, y, w - 3, h - 3);
  c.fillStyle = '#ffff00'; c.fillText(`${frame}  move ${a.moveFrame}  pause ${a.hitstop}`, x + 6, y + 17);
  n++;
}
document.body.append(sheet);
await wait(100);
const name = `strip-${who.toLowerCase()}-${what}-${first}-${every}-${percent}`;
await shot(name);
return `shots/${name}.jpg`;
