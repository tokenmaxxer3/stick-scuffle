// The title: fat letters painted like a sunset and like the sea, in front of palm leaves. The I is one of the fighters,
// and every few seconds he kicks the C off its nail. No font, no image.
import { GLYPHS, man, POSES, sign } from '../render/neon';
import { calm, canvas, dot, hash, INK, once, poly, TAU, type Ctx } from '../render/paint';
import { land } from '../render/lettering';
import { crown, FLOWERS, MONSTERA, PAINT, sprig } from '../render/tropics';
import { h } from './dom';
import { animate, fit } from './pictures';

const W = 548, H = 256, MAN = 1.62;
interface Letter { ch: string; x: number; y: number; s: number; tones: string[]; side: string }
/** Flat tones from the top of a letter to its foot, and what its side is painted with. */
const SUNSET = { tones: ['#fff0a0', '#ffd23a', '#ff9f2a', '#ff6440', '#f03a6a'], side: '#8c1d5c' };
const SURF = { tones: ['#ffffff', '#c9fbf0', '#6be9de', '#22c3d6', '#128fd0'], side: '#173f8c' };
const LETTERS: Letter[] = [
  ...[...'ST'].map((ch, i) => ({ ch, x: 42 + i * 92, y: 26, s: 7.3, ...SUNSET })),
  ...[...'CK'].map((ch, i) => ({ ch, x: 318 + i * 94, y: 26, s: 7.3, ...SUNSET })),
  ...[...'SCUFFLE'].map((ch, i) => ({ ch, x: 34 + i * 68, y: 157, s: 5, ...SURF })),
];
const KICKED = 2, FEET: [number, number] = [262, 128], ROOM = 40; // around each letter's own picture
const LEFT = 40, TOP = 40, ALL = { w: W + 160, h: H + 90 }; // room for the leaves around the words; the same in ui.css

/** One letter with its corner at (ROOM, ROOM): ink, a white rim, a thick side, and waves of color on the face. */
const letter = (l: Letter, seed: number) => once(() => {
  const [w, hh] = [l.s * 10 + ROOM * 2, l.s * 14 + ROOM * 2], [cv, c] = canvas(w * 2, hh * 2), [face, f] = canvas(w * 2, hh * 2), wide = l.s * 3.5, deep = l.s * 1.5;
  const trace = (c: Ctx) => { c.beginPath(); GLYPHS[l.ch].forEach((line) => { for (let k = 0; k < line.length; k += 2) c[k ? 'lineTo' : 'moveTo'](ROOM + line[k] * l.s, ROOM + line[k + 1] * l.s); }); c.stroke(); };
  for (const q of [c, f]) { q.scale(2, 2); q.lineJoin = 'round'; q.lineCap = 'round'; }
  const stroke = (color: string, width: number, dx = 0, dy = 0) => { c.save(); c.translate(dx, dy); c.strokeStyle = color; c.lineWidth = width; trace(c); c.restore(); };
  for (let i = 0; i <= 6; i++) stroke(INK, wide + 13, (i / 6) * deep * 0.55, (i / 6) * deep);
  stroke('#fff8e0', wide + 7.4);
  for (let i = 6; i >= 0; i--) stroke(l.side, wide + 1, (i / 6) * deep * 0.5 - 0.6, (i / 6) * deep * 0.9);
  stroke(INK, wide + 1.6);
  // The face: waves, one tone over the other. A light edge where the sun gets to it, a deep one on the far side.
  const [paint, p] = canvas(w * 2, hh * 2), top = ROOM - wide / 2, tall = l.s * 14 + wide;
  p.scale(2, 2); p.lineJoin = p.lineCap = 'round';
  p.strokeStyle = l.tones[0]; p.lineWidth = wide - 2.4; trace(p);
  p.globalCompositeOperation = 'source-atop';
  l.tones.slice(1).forEach((color, i) => {
    const y = top + tall * (0.2 + i * 0.2);
    p.fillStyle = color; p.beginPath(); p.moveTo(0, hh);
    for (let x = 0; x <= w; x += 3) p.lineTo(x, y + Math.sin(x * 0.29 + seed * 1.9 + i * 1.3) * l.s * 0.5);
    p.lineTo(w, hh); p.fill();
  });
  const rim = l.s * 0.3;
  f.strokeStyle = '#ffffff'; f.lineWidth = wide - 2.4; trace(f);
  f.globalCompositeOperation = 'source-atop'; f.setTransform(1, 0, 0, 1, 0, 0);
  f.drawImage(paint, rim * 2, rim * 2.4);
  f.globalAlpha = 0.3; f.globalCompositeOperation = 'source-over'; p.globalCompositeOperation = 'source-in'; p.fillStyle = l.side; p.fillRect(0, 0, w, hh);
  p.globalCompositeOperation = 'destination-out'; p.setTransform(1, 0, 0, 1, 0, 0); p.translate(-rim * 2.4, -rim * 2.8); p.scale(2, 2); p.lineWidth = wide - 2.4; trace(p);
  f.drawImage(paint, 0, 0); f.globalAlpha = 1;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(face, 0, 0);
  return cv;
});
const FACES = LETTERS.map(letter);
const figure = (p: readonly number[]) => sign(W, H, (c) => {
  c.lineCap = c.lineJoin = 'round';
  for (const [color, w, dx, dy] of [[INK, 27, 4, 7], [INK, 27, 0, 0], ['#fff8e0', 21, 0, 0], [INK, 16.4, 0, 0], [PAINT.leaf, 11, 0, 0], ['#a4ea5a', 3.4, -2, -2.4]] as const) { c.save(); c.translate(dx, dy); c.strokeStyle = color; c.lineWidth = w; c.beginPath(); man(c, p, ...FEET, MAN, 1); c.stroke(); c.restore(); }
  c.fillStyle = PAINT.leaf; dot(c, FEET[0] + p[0] * MAN, FEET[1] + p[1] * MAN, 8 * MAN);
  c.fillStyle = '#a4ea5a'; dot(c, FEET[0] + p[0] * MAN - 3, FEET[1] + p[1] * MAN - 4, 5);
});
const MEN = { guard: figure(POSES.guard), bob: figure(POSES.bob), back: figure(POSES.back), kick: figure(POSES.kick), arms: figure(POSES.arms) };
/** Leaves and flowers behind it all, and the few in front. */
const LEAVES = sign(ALL.w, ALL.h, (c) => {
  c.translate(LEFT, TOP);
  crown(c, 498, 112, 0.36, 0, 3); crown(c, 74, 150, 0.3, 0, 8);
  for (const [x, y, r, a] of [[214, 40, 84, -0.5], [262, 34, 92, 0], [312, 40, 84, 0.5], [520, 214, 96, 1.5], [508, 236, 80, 2.2], [20, 226, 90, -1.7], [28, 246, 74, -2.3]]) sprig(c, MONSTERA, x, y, r, a, true);
});
const FLOWER = sign(W, H, (c) => { for (const [n, x, y, r] of [[1, 508, 150, 52], [2, 532, 122, 36], [0, 14, 138, 44], [3, 34, 116, 30]]) sprig(c, FLOWERS[n], x, y, r, x); });

/** Everything the C still does after the kick. */
const EVERY = 400, KICK = 214;

export function logoCanvas(): HTMLCanvasElement {
  const cv = h('canvas', { class: 'logo', role: 'img', 'aria-label': 'Stick Scuffle' });
  let start = -1;
  animate(cv, (t) => {
    const on = fit(cv);
    if (!on) return;
    if (start < 0) start = t;
    const [c, w, hh] = on, k = Math.min(w / ALL.w, hh / ALL.h), at = calm ? 60 : (t - start) % EVERY, since = at - KICK, age = calm ? 999 : t - start;
    c.clearRect(0, 0, w, hh);
    c.setTransform(k, 0, 0, k, LEFT * k, TOP * k);
    c.save(); const open = calm ? 1 : land(age / 20); c.translate(W / 2, H / 2); c.scale(open, open); c.translate(-W / 2, -H / 2); c.drawImage(LEAVES(), -LEFT, -TOP, ALL.w, ALL.h); c.restore();
    LETTERS.forEach((l, i) => {
      const born = (age - 6 - i * 3) / 18; // they drop in one after the other, and then ride on the swell
      if (born <= 0) return;
      const up = calm ? 0 : -190 * (1 - land(born)) + 2.2 * Math.sin(t * 0.045 - i * 0.7), wide = l.s * 10 + ROOM * 2, tall = l.s * 14 + ROOM * 2;
      c.save();
      c.translate(0, up);
      if (i === KICKED && since >= 0) { // it hangs from its upper left nail
        const swing = 0.46 * Math.exp(-since / 40) * Math.cos(since * 0.17);
        c.translate(l.x, l.y); c.rotate(-(since < 8 ? Math.abs(swing) : swing)); c.translate(-l.x, -l.y);
        if (since < 6) c.translate(6 - since, 0);
      } else { c.translate(l.x + l.s * 5, l.y + l.s * 7); c.rotate(calm ? 0 : 0.018 * Math.sin(t * 0.037 + i * 1.9)); c.translate(-l.x - l.s * 5, -l.y - l.s * 7); }
      c.drawImage(FACES[i](), l.x - ROOM, l.y - ROOM, wide, tall);
      c.restore();
    });
    const pose = since >= -26 && since < -2 ? 'back' : since >= -2 && since < 20 ? 'kick' : since >= 46 && since < 110 ? 'arms' : Math.floor(at / 22) % 2 ? 'bob' : 'guard';
    if (age > 12) c.drawImage(MEN[pose](), 0, 0, W, H);
    c.drawImage(FLOWER(), 0, 0, W, H);
    // Splinters and chips of paint where the nail came out.
    const l = LETTERS[KICKED];
    if (since >= 0 && since < 50) for (let i = 0; i < 18; i++) {
      const a = -2.6 + 3.2 * hash(i + 3), v = 2 + 5 * hash(i + 21), x = l.x + 2 + Math.cos(a) * v * since * 0.8, y = l.y + 46 + Math.sin(a) * v * since * 0.8 + 0.09 * since * since, q = 1 - since / (28 + 22 * hash(i + 60)), r = 7 * q, spin = since * 0.2 * (i % 2 ? 1 : -1) + i;
      if (q <= 0) continue;
      const at = (b: number, d: number): [number, number] => [x + Math.cos(spin + b) * d, y + Math.sin(spin + b) * d];
      c.fillStyle = INK; poly(c, at(0, r + 2), at(2.2, r + 1), at(3.9, r + 1));
      c.fillStyle = [PAINT.sun, PAINT.coral, '#fff8e0'][i % 3]; poly(c, at(0, r), at(2.2, r * 0.7), at(3.9, r * 0.7));
    }
    if (since >= 0 && since < 9) { c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, d = (i % 2 ? 11 : 30) * (1 - since / 12); c.lineTo(l.x - 4 + Math.cos(a) * d, l.y + 46 + Math.sin(a) * d); } c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
  });
  return cv;
}
