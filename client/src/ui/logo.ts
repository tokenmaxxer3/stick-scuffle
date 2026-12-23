// The title: letters cut out of steel with a neon tube inside, bolted to the scaffold. The I is one of the fighters,
// and every few seconds he kicks the C off its hinge. No font, no image.
import { GLYPHS, man, NEON, POSES, sign, tube } from '../render/neon';
import { calm, hash, TAU, type Ctx } from '../render/paint';
import { h } from './dom';
import { animate, fit } from './pictures';

const W = 548, H = 256, MAN = 1.62;
interface Letter { ch: string; x: number; y: number; s: number; color: string }
const LETTERS: Letter[] = [
  ...[...'ST'].map((ch, i) => ({ ch, x: 42 + i * 92, y: 26, s: 7.3, color: NEON.red })),
  ...[...'CK'].map((ch, i) => ({ ch, x: 318 + i * 94, y: 26, s: 7.3, color: NEON.red })),
  ...[...'SCUFFLE'].map((ch, i) => ({ ch, x: 34 + i * 68, y: 157, s: 5, color: NEON.amber })),
];
const KICKED = 2, FEET: [number, number] = [262, 128];

const trace = (c: Ctx, l: Letter) => GLYPHS[l.ch].forEach((line) => { for (let k = 0; k < line.length; k += 2) c[k ? 'lineTo' : 'moveTo'](l.x + line[k] * l.s, l.y + line[k + 1] * l.s); });

/** A letter of sheet metal, thick enough to throw a shadow into itself. */
function steel(c: Ctx, l: Letter) {
  const w = l.s * 3.1, stroke = (color: string, width: number, dx = 0, dy = 0) => { c.save(); c.translate(dx, dy); c.strokeStyle = color; c.lineWidth = width; c.beginPath(); trace(c, l); c.stroke(); c.restore(); };
  c.lineJoin = 'miter'; c.miterLimit = 3; c.lineCap = 'square';
  c.save(); c.shadowColor = 'rgba(0,3,5,0.9)'; c.shadowBlur = 14; stroke('#05090b', w + 5, 7, 9); c.restore();
  for (let i = 8; i > 0; i--) stroke(i > 6 ? '#0a1012' : l.color === NEON.red ? '#3a1512' : '#3a240f', w + 2, i * 0.8, i);
  stroke('#a9c2bb', w + 2.4); stroke('#1b2527', w); stroke('#0d1315', w - 4, 0.8, 1.2);
}
const lit = (l: Letter, off = false) => sign(W, H, (c) => {
  if (!off) { c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = 0.2; c.strokeStyle = l.color; c.lineWidth = l.s * 2.6; c.beginPath(); trace(c, l); c.stroke(); c.restore(); tube(c, l.color, () => trace(c, l), l.s * 0.95); return; }
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = l.color; c.globalAlpha = 0.24; c.lineWidth = l.s * 0.95; c.beginPath(); trace(c, l); c.stroke();
});
const plain = (only: number | null) => sign(W, H, (c) => LETTERS.forEach((l, i) => { if (only === null ? i !== KICKED : i === only) steel(c, l); }));
const BODY = plain(null), LOOSE = plain(KICKED);
const TUBES = LETTERS.map((l) => lit(l)), DARK = LETTERS.map((l) => lit(l, true));
const figure = (p: readonly number[]) => sign(W, H, (c) => {
  c.lineCap = c.lineJoin = 'round';
  for (const [color, w, dx, dy] of [['#04080a', 21, 3, 4], ['#22302f', 17, 0, 0], ['#0c1315', 13.5, 0, 0]] as const) { c.save(); c.translate(dx, dy); c.strokeStyle = color; c.lineWidth = w; c.beginPath(); man(c, p, ...FEET, MAN, 1); c.stroke(); c.restore(); }
  tube(c, NEON.teal, () => man(c, p, ...FEET, MAN, 1), 6.6);
});
const MEN = { guard: figure(POSES.guard), bob: figure(POSES.bob), back: figure(POSES.back), kick: figure(POSES.kick), arms: figure(POSES.arms) };

/** Everything the C still does after the kick: where it swings to and how bright it is. */
const EVERY = 400, KICK = 214;

export function logoCanvas(): HTMLCanvasElement {
  const cv = h('canvas', { class: 'logo', role: 'img', 'aria-label': 'Stick Scuffle' });
  animate(cv, (t) => {
    const on = fit(cv);
    if (!on) return;
    const [c, w, hh] = on, k = Math.min(w / W, hh / H), at = calm ? 60 : t % EVERY, since = at - KICK;
    c.clearRect(0, 0, w, hh);
    c.setTransform(k, 0, 0, k, 0, 0);
    const put = (img: () => HTMLCanvasElement, a = 1) => { c.globalAlpha = a; c.drawImage(img(), 0, 0, W, H); };
    put(BODY);
    // The C hangs from its upper left bolt.
    const swing = since < 0 ? 0 : 0.42 * Math.exp(-since / 34) * Math.cos(since * 0.19), l = LETTERS[KICKED];
    c.save();
    c.translate(l.x, l.y); c.rotate(-Math.abs(since < 8 ? swing : 0) - (since >= 8 ? swing : 0)); c.translate(-l.x, -l.y);
    if (since >= 0 && since < 6) c.translate(6 - since, 0);
    put(LOOSE);
    const bad = since >= 0 && since < 90 && hash(Math.floor(since / 9) + Math.floor(t / EVERY)) < 0.5 * (1 - since / 90) + 0.12;
    put(bad ? DARK[KICKED] : TUBES[KICKED], 1);
    c.restore();
    LETTERS.forEach((_, i) => {
      if (i === KICKED) return;
      const born = calm ? 99 : t - 4 - i * 4; // they come on one after the other
      put(born < 0 || (born > 5 && born < 10) ? DARK[i] : TUBES[i], i === 9 && !calm && at > 90 && at < 96 ? 0.45 : 1);
    });
    const pose = since >= -26 && since < -2 ? 'back' : since >= -2 && since < 20 ? 'kick' : since >= 46 && since < 110 ? 'arms' : Math.floor(at / 22) % 2 ? 'bob' : 'guard';
    put(MEN[pose]);
    // Sparks where the tube broke loose.
    if (since >= 0 && since < 44) for (let i = 0; i < 14; i++) {
      const a = -2.4 + 3 * hash(i + 3), v = 2 + 5 * hash(i + 21), x = l.x + 4 + Math.cos(a) * v * since * 0.8, y = l.y + 46 + Math.sin(a) * v * since * 0.8 + 0.09 * since * since, q = 1 - since / (24 + 20 * hash(i + 60));
      if (q <= 0) continue;
      c.globalAlpha = q; c.fillStyle = i % 3 ? '#ffd98a' : '#ffffff'; c.beginPath(); c.arc(x, y, 1 + 1.6 * q, 0, TAU); c.fill();
    }
  });
  return cv;
}
