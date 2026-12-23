// The main menu: a scaffold of neon signs across the street from the roof where the fight never ends. The sign you are on
// is switched on, and its stick figures get going; the others wait at half power.
import { box, glass, man, NEON, POSES, sign, tube, word } from '../render/neon';
import { calm, hash, TAU, type Ctx } from '../render/paint';
import { h } from './dom';
import { logoCanvas } from './logo';
import { animate, fit } from './pictures';

export type Path = [color: string, path: (c: Ctx) => void, width?: number];
export interface Art { w: number; h: number; color: string; text: string; x: number; y: number; s: number; dx: number; each: number; frames: Path[][]; bare?: boolean }
export interface Choice { id: keyof typeof ARTS; label: string; hint: string; run: () => void }

export const PAD = 26; // room for the light around a sign
const { red, teal, amber, cream, violet } = NEON;
const P = POSES;
export const star = (x: number, y: number, r: number) => (c: Ctx) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; c.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } };
const figure = (color: string, p: readonly number[], x: number, y: number, s: number, way = 1, w = 3.4): Path => [color, (c) => man(c, p, x, y, s, way), w];

/** A robot with a square head: somebody has to be the computer. */
const robot = (color: string, x: number, y: number, s: number, up: number): Path => [color, (c) => {
  const q = (dx: number, dy: number) => [x + dx * s, y + dy * s] as const;
  c.rect(...q(-10, -64), 20 * s, 15 * s); c.moveTo(...q(0, -64)); c.lineTo(...q(0, -71)); c.moveTo(...q(-5, -57)); c.lineTo(...q(-2, -57)); c.moveTo(...q(3, -57)); c.lineTo(...q(6, -57));
  c.rect(...q(-12, -46), 24 * s, 21 * s);
  c.moveTo(...q(-12, -42)); c.lineTo(...q(-22, -42 - up * 8)); c.lineTo(...q(-34, -42 - up * 12));
  c.moveTo(...q(12, -42)); c.lineTo(...q(20, -34)); c.lineTo(...q(16, -25));
  for (const d of [-1, 1]) { c.moveTo(...q(d * 7, -25)); c.lineTo(...q(d * 7, 0)); c.lineTo(...q(d * 13, 0)); }
}];
const bag = (color: string, x: number, top: number, a: number, s: number): Path => [color, (c) => {
  const q = (u: number, v: number) => [x + Math.cos(a) * u * s - Math.sin(a) * v * s, top + Math.sin(a) * u * s + Math.cos(a) * v * s] as const;
  c.moveTo(...q(0, 0)); c.lineTo(...q(0, 12)); c.moveTo(...q(-8, 14)); c.lineTo(...q(8, 14)); c.lineTo(...q(9, 50)); c.lineTo(...q(-9, 50)); c.closePath(); c.moveTo(...q(-8.6, 32)); c.lineTo(...q(8.6, 32));
}];
const key = (color: string, x: number, y: number, ch: string, down: boolean): Path => [color, (c) => { c.roundRect(x, y + (down ? 3 : 0), 17, 17, 3); word(c, ch, x + 5.2, y + 4 + (down ? 3 : 0), 0.66, 0, 0); }, 1.9];
const gear = (color: string, x: number, y: number, r: number, turn: number): Path => [color, (c) => {
  for (let i = 0; i <= 32; i++) { const a = turn + (i / 32) * TAU, k = r * (i % 4 < 2 ? 1 : 0.74); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); }
  c.moveTo(x + r * 0.32, y); c.arc(x, y, r * 0.32, 0, TAU);
}, 2.2];

export const ARTS = {
  online: { w: 460, h: 128, color: red, text: 'PLAY ONLINE', x: 26, y: 50, s: 1.9, dx: 25.4, each: 13, frames: [
    [figure(red, P.guard, 336, 112, 1.28), figure(teal, P.guard, 418, 112, 1.28, -1)],
    [figure(red, P.jab, 336, 112, 1.28), figure(teal, P.hurt, 418, 112, 1.28, -1), [amber, star(388, 46, 15), 2.4]],
    [figure(red, P.bob, 336, 112, 1.28), figure(teal, P.back, 418, 112, 1.28, -1)],
    [figure(red, P.hurt, 336, 112, 1.28), figure(teal, P.kick, 418, 112, 1.28, -1), [amber, star(372, 44, 15), 2.4]],
  ] },
  cpu: { w: 224, h: 106, color: teal, text: 'VS CPU', x: 18, y: 26, s: 1.3, dx: 17.6, each: 17, frames: [
    [figure(teal, P.guard, 144, 92, 0.98), robot(amber, 196, 92, 0.98, 0)],
    [figure(teal, P.duck, 144, 92, 0.98), robot(amber, 196, 92, 0.98, 1)],
    [figure(teal, P.upper, 158, 92, 0.98), robot(amber, 198, 92, 0.98, -1), [red, star(181, 20, 11), 2]],
  ] },
  training: { w: 224, h: 106, color: amber, text: 'TRAINING', x: 18, y: 26, s: 1.12, dx: 15.4, each: 12, frames: [
    [figure(amber, P.guard, 158, 94, 0.94), bag(red, 198, 14, 0, 1.3)],
    [figure(amber, P.jab, 158, 94, 0.94), bag(red, 198, 14, -0.24, 1.3)],
    [figure(amber, P.bob, 158, 94, 0.94), bag(red, 198, 14, 0.12, 1.3)],
    [figure(amber, P.kick, 160, 94, 0.94), bag(red, 198, 14, -0.34, 1.3)],
  ] },
  fighters: { w: 146, h: 82, color: violet, text: 'FIGHTERS', x: 15, y: 60, s: 0.84, dx: 14.8, each: 20, frames: [
    [figure(violet, P.hips, 38, 52, 0.66, 1, 2.2), figure(cream, P.flex, 74, 52, 0.7, 1, 2.2), figure(violet, P.hips, 110, 52, 0.66, -1, 2.2)],
    [figure(violet, P.flex, 38, 52, 0.66, 1, 2.2), figure(cream, P.arms, 74, 52, 0.7, 1, 2.2), figure(violet, P.flex, 110, 52, 0.66, -1, 2.2)],
  ] },
  controls: { w: 146, h: 82, color: cream, text: 'CONTROLS', x: 15, y: 60, s: 0.84, dx: 14.8, each: 14, frames: [0, 1, 2, 3].map((n) => ([['W', 63, 10], ['A', 42, 31], ['S', 63, 31], ['D', 84, 31]] as const).map(([ch, x, y], i) => key(i === [1, 0, 3, 2][n] ? red : cream, x, y, ch, i === [1, 0, 3, 2][n]))) },
  settings: { w: 146, h: 82, color: teal, text: 'SETTINGS', x: 15, y: 60, s: 0.84, dx: 14.8, each: 12, frames: [0, 1].map((n) => [gear(teal, 62, 32, 20, n * 0.196), gear(amber, 92, 24, 13, 0.2 - n * 0.3)]) },
} satisfies Record<string, Art>;

/** One sign: its box with the power off, the lettering, each picture of its figures, and the tube around the edge. */
export function paint(a: Art, seed: number) {
  const all = (draw: (c: Ctx) => void) => sign(a.w + PAD * 2, a.h + PAD * 2, (c) => { c.translate(PAD, PAD); draw(c); });
  const letters = (c: Ctx) => word(c, a.text, a.x, a.y, a.s, a.dx, 0), wide = Math.max(1.8, a.s * 2.1);
  return {
    off: all((c) => { if (!a.bare) box(c, 0, 0, a.w, a.h, seed); for (const f of a.frames.slice(1)) for (const [color, path, w = 3.4] of f) glass(c, color, () => path(c), w, 0.1); glass(c, a.color, () => letters(c), wide, 0.5); }),
    text: all((c) => tube(c, a.color, () => letters(c), wide)),
    frames: a.frames.map((f) => all((c) => { for (const [color, path, w = 3.4] of f) tube(c, color, () => path(c), w); })),
    edge: all((c) => {
      const g = c.createRadialGradient(a.w / 2, a.h / 2, 10, a.w / 2, a.h / 2, a.w * 0.6);
      g.addColorStop(0, `${a.color}38`); g.addColorStop(1, `${a.color}0a`);
      c.fillStyle = g; c.fillRect(3, 3, a.w - 6, a.h - 6);
      tube(c, a.color, () => c.roundRect(6, 6, a.w - 12, a.h - 12, 6), 2.6);
    }),
  };
}
const painted = new Map<string, ReturnType<typeof paint>>();

/** A sign to press. `key` names its painting, so that two of them never share one by accident. */
export function neonSign(a: Art, key: string, label: string, run: () => void, n: number, area = '') {
  const cv = h('canvas', { 'aria-hidden': 'true' });
  let art = painted.get(key);
  if (!art) painted.set(key, (art = paint(a, n * 13 + 5)));
  const el = h('button', { class: 'nav neon', style: `${area && `grid-area:${area};`}--n:${n};--w:${a.w};--h:${a.h};--pad:${PAD};--accent:${a.color}`, 'aria-label': label, onclick: () => run(), onpointerenter: () => el.focus({ preventScroll: true }) }, cv);
  let lit = -1, before = '';
  const draw = (t: number, start: number) => {
    const on = document.activeElement === el, born = calm ? 99 : t - start - 10 - n * 5;
    if (on && lit < 0) lit = t; else if (!on) lit = -1;
    const age = on ? t - lit : -1, dead = born < 0 || (born > 4 && born < 9) || (on && !calm && lit > 40 && age >= 4 && age < 8);
    const frame = on && !calm ? Math.floor(age / a.each) % a.frames.length : 0, power = dead ? 0 : on ? 1 : 0.5 + 0.03 * Math.sin(t * 0.05 + n);
    const now = `${on} ${frame} ${dead} ${on ? 1 : Math.round(power * 40)} ${cv.clientWidth}`;
    if (now === before) return;
    const page = fit(cv);
    if (!page) return;
    before = now;
    const [c, w, hh] = page, put = (img: () => HTMLCanvasElement, alpha: number) => { if (alpha <= 0) return; c.globalAlpha = alpha; c.drawImage(img(), 0, 0, w, hh); };
    c.clearRect(0, 0, w, hh);
    put(art!.off, 1);
    if (on && !dead) put(art!.edge, 1);
    put(art!.text, dead ? 0 : on ? 1 : power + 0.22);
    put(art!.frames[frame], power);
  };
  return { el, draw };
}

/** Pipes, clamps and cables: what holds the signs up. In units of the menu's own height of 720. */
export function scaffold(c: Ctx, H: number, R = 512) {
  const W = R + 148, g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(3,8,11,0.9)'); g.addColorStop(0.7, 'rgba(3,8,11,0.58)'); g.addColorStop(1, 'rgba(3,8,11,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const pipe = (x1: number, y1: number, x2: number, y2: number, w: number, rim = true) => {
    c.lineCap = 'butt';
    for (const [color, k, off] of [['#04090b', 1.35, 0], ['#18262a', 1, 0], ...(rim ? [['#4c6964', 0.24, -0.3], ['#0b1417', 0.3, 0.32]] : [])] as [string, number, number][]) {
      const l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
      c.strokeStyle = color; c.lineWidth = w * k;
      c.beginPath(); c.moveTo(x1 - nx * off * w, y1 - ny * off * w); c.lineTo(x2 - nx * off * w, y2 - ny * off * w); c.stroke();
    }
  };
  const clamp = (x: number, y: number) => { c.fillStyle = '#05090b'; c.fillRect(x - 11, y - 9, 22, 18); c.fillStyle = '#31474a'; c.fillRect(x - 9, y - 7, 18, 14); c.fillStyle = '#86a59d'; c.fillRect(x - 9, y - 7, 18, 1.6); c.fillStyle = '#0a1214'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); };
  pipe(18, H, R, 250, 7, false); pipe(18, 250, R, H, 7, false);
  for (const y of [40, 146, 268, 424, 548, 640]) pipe(0, y, R + 24, y, 8);
  for (const x of [18, R]) pipe(x, 0, x, H, 13);
  for (const y of [40, 146, 268, 424, 548, 640]) for (const x of [18, R]) clamp(x, y);
  c.save(); c.translate(R - 512, 0);
  // Cables: from the junction box to every row, tied up by somebody in a hurry.
  const cable = (pts: number[], w = 3) => { for (const [color, k] of [['#030708', 1], ['#24383a', 0.34]] as const) { c.strokeStyle = color; c.lineWidth = w * k; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 6) c.bezierCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]); c.stroke(); } };
  cable([528, 0, 540, 80, 530, 150, 526, 214]); cable([540, 0, 556, 70, 548, 160, 534, 214], 4);
  cable([520, 250, 505, 270, 490, 268, 470, 278]); cable([526, 254, 540, 330, 520, 400, 500, 420]); cable([532, 254, 556, 380, 540, 500, 496, 540]);
  cable([538, 254, 580, 420, 552, 600, 560, H]);
  c.fillStyle = '#05090b'; c.fillRect(510, 208, 40, 50); c.fillStyle = '#263a3c'; c.fillRect(512, 210, 36, 46); c.fillStyle = '#7f9c95'; c.fillRect(512, 210, 36, 1.8);
  c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(530, 219); c.lineTo(541, 239); c.lineTo(519, 239); c.fill(); c.fillStyle = '#10181a'; c.beginPath(); c.moveTo(531, 224); c.lineTo(526, 232); c.lineTo(530, 232); c.lineTo(528, 237); c.lineTo(534, 230); c.lineTo(530, 230); c.fill();
  c.restore();
  for (let i = 0; i < 26; i++) { const x = hash(i) < 0.5 ? 12 + 12 * hash(i + 9) : R - 6 + 12 * hash(i + 9), y = hash(i + 40) * H; c.fillStyle = `rgba(150,78,38,${0.2 + 0.3 * hash(i + 70)})`; c.fillRect(x, y, 1.5 + 2 * hash(i + 5), 6 + 26 * hash(i + 80)); }
}

/** How many went down on the roof while you were looking, counted in light. */
function tally(dead: () => number) {
  const cv = h('canvas', { class: 'tally', 'aria-hidden': 'true' }), W = 190, H = 74;
  const digit = [...'0123456789'].map((d) => sign(40, 44, (c) => tube(c, red, () => word(c, d, 12, 10, 1.5, 0, 0), 3))), blank = sign(40, 44, (c) => glass(c, red, () => word(c, '8', 12, 10, 1.5, 0, 0), 3, 0.12));
  const back = sign(W, H, (c) => { box(c, 6, 6, W - 12, H - 12, 77); tube(c, cream, () => word(c, 'KO', 22, 27, 1.35, 19, 0), 2.8); });
  let before = '';
  return { cv, draw: () => {
    const s = String(dead() % 10000).padStart(4, ' '), on = `${s} ${cv.clientWidth}` === before ? null : fit(cv);
    if (!on) return;
    const [c, w, hh] = on;
    before = `${s} ${cv.clientWidth}`;
    c.clearRect(0, 0, w, hh); c.setTransform(w / W, 0, 0, hh / H, 0, 0);
    c.drawImage(back(), 0, 0, W, H);
    [...s].forEach((d, i) => c.drawImage((d === ' ' ? blank : digit[Number(d)])(), 62 + i * 26, 16, 40, 44));
  } };
}

export function titleScreen(items: Choice[], dead: () => number): HTMLElement {
  const frame = h('canvas', { class: 'title-frame', 'aria-hidden': 'true' }), hint = h('p', { class: 'title-hint', 'aria-live': 'polite' });
  const signs = items.map((it, i) => neonSign(ARTS[it.id], it.id, it.label, it.run, i, it.id));
  const score = tally(dead);
  const el = h('div', { class: 'title', 'data-view': 'menu' }, frame, logoCanvas(), h('nav', { class: 'signs', 'aria-label': 'Main menu' }, ...signs.map((s) => s.el)), hint, score.cv);
  let size = '', start = -1, told = -1;
  animate(el, (t) => {
    if (start < 0) start = t;
    const now = `${frame.clientWidth} ${frame.clientHeight}`;
    if (now !== size) { const on = fit(frame); if (on) { size = now; const [c, w, hh] = on, k = w / 660; c.clearRect(0, 0, w, hh); c.setTransform(k, 0, 0, k, 0, 0); scaffold(c, hh / k); } }
    for (const s of signs) s.draw(t, start);
    const at = signs.findIndex((s) => s.el === document.activeElement);
    if (at >= 0 && at !== told) { told = at; hint.replaceChildren(h('span', {}, items[at].hint)); }
    score.draw();
  });
  return el;
}
