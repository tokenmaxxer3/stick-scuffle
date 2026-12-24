// The main menu: signs that somebody painted and tied to a bamboo rack, on the beach where the fight never ends. The sign you
// are on swings, gets a bright edge, and its stick figures get going.
import { man, POSES, sign, word } from '../render/neon';
import { calm, INK, TAU, type Ctx } from '../render/paint';
import { bamboo, board, brush, FLOWERS, lashing, MONSTERA, nail, outline, PAINT, sprig } from '../render/tropics';
import { h } from './dom';
import { logoCanvas } from './logo';
import { animate, fit } from './pictures';

/** One stroke of paint: its color, where it goes, how wide, and what is filled in. */
export type Path = [color: string, path: (c: Ctx) => void, width?: number, inside?: [color: string, path: (c: Ctx) => void]];
export interface Art { w: number; h: number; color: string; text: string; x: number; y: number; s: number; dx: number; each: number; frames: Path[][]; surf?: boolean; bare?: boolean }
export interface Choice { id: keyof typeof ARTS; label: string; hint: string; run: () => void }

export const PAD = 26; // room for the edge, the shadow and the flowers around a sign
const { coral, sea, sun, cream, orchid, leaf, ocean } = PAINT;
const P = POSES;
export const star = (x: number, y: number, r: number) => (c: Ctx) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; c.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } };
const figure = (color: string, p: readonly number[], x: number, y: number, s: number, way = 1, w = 4.4): Path => [color, (c) => man(c, p, x, y, s, way), w, [color, (c) => c.arc(x + p[0] * s * way, y + p[1] * s, 8 * s, 0, TAU)]];

/** A robot with a square head: somebody has to be the computer. */
const robot = (color: string, x: number, y: number, s: number, up: number): Path => {
  const q = (dx: number, dy: number) => [x + dx * s, y + dy * s] as const, tin = (c: Ctx) => { c.rect(...q(-10, -64), 20 * s, 15 * s); c.rect(...q(-12, -46), 24 * s, 21 * s); };
  return [color, (c) => {
    tin(c); c.moveTo(...q(0, -64)); c.lineTo(...q(0, -72)); c.moveTo(...q(-5, -57)); c.lineTo(...q(-3, -57)); c.moveTo(...q(4, -57)); c.lineTo(...q(6, -57));
    c.moveTo(...q(-12, -42)); c.lineTo(...q(-22, -42 - up * 8)); c.lineTo(...q(-34, -42 - up * 12));
    c.moveTo(...q(12, -42)); c.lineTo(...q(20, -34)); c.lineTo(...q(16, -25));
    for (const d of [-1, 1]) { c.moveTo(...q(d * 7, -25)); c.lineTo(...q(d * 7, 0)); c.lineTo(...q(d * 13, 0)); }
  }, 4, ['#8a4a12', tin]];
};
const bag = (color: string, x: number, top: number, a: number, s: number): Path => {
  const q = (u: number, v: number) => [x + Math.cos(a) * u * s - Math.sin(a) * v * s, top + Math.sin(a) * u * s + Math.cos(a) * v * s] as const, sack = (c: Ctx) => { c.moveTo(...q(-8, 14)); c.lineTo(...q(8, 14)); c.lineTo(...q(9, 50)); c.lineTo(...q(-9, 50)); c.closePath(); };
  return [color, (c) => { c.moveTo(...q(0, 0)); c.lineTo(...q(0, 12)); sack(c); }, 4.4, [color, sack]];
};
const key = (color: string, x: number, y: number, ch: string, down: boolean): Path[] => {
  const at = y + (down ? 3 : 0), cap = (c: Ctx) => c.roundRect(x, at, 17, 17, 3);
  return [[color, cap, 2.4, [color, cap]], [INK, (c) => word(c, ch, x + 5, at + 4, 0.7, 0, 0), 1.6]];
};
const gear = (color: string, x: number, y: number, r: number, turn: number): Path => {
  const teeth = (c: Ctx) => { for (let i = 0; i <= 32; i++) { const a = turn + (i / 32) * TAU, k = r * (i % 4 < 2 ? 1 : 0.74); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } };
  return [color, teeth, 2.4, [color, (c) => { teeth(c); c.moveTo(x + r * 0.36, y); c.arc(x, y, r * 0.36, 0, TAU, true); }]];
};

export const ARTS = {
  online: { w: 460, h: 128, color: coral, surf: true, text: 'PLAY ONLINE', x: 45, y: 48, s: 1.86, dx: 24.6, each: 13, frames: [
    [figure(cream, P.guard, 350, 112, 1.24), figure(sun, P.guard, 428, 112, 1.24, -1)],
    [figure(cream, P.jab, 350, 112, 1.24), figure(sun, P.hurt, 428, 112, 1.24, -1), ['#ffffff', star(400, 46, 15), 3]],
    [figure(cream, P.bob, 350, 112, 1.24), figure(sun, P.back, 428, 112, 1.24, -1)],
    [figure(cream, P.hurt, 350, 112, 1.24), figure(sun, P.kick, 428, 112, 1.24, -1), ['#ffffff', star(384, 44, 15), 3]],
  ] },
  cpu: { w: 224, h: 106, color: sea, text: 'VS CPU', x: 18, y: 20, s: 1.36, dx: 18.4, each: 17, frames: [
    [figure(cream, P.guard, 144, 94, 0.98), robot(sun, 194, 94, 0.98, 0)],
    [figure(cream, P.duck, 144, 94, 0.98), robot(sun, 194, 94, 0.98, 1)],
    [figure(cream, P.upper, 158, 94, 0.98), robot(sun, 196, 94, 0.98, -1), ['#ffffff', star(181, 20, 11), 2.6]],
  ] },
  training: { w: 224, h: 106, color: sun, text: 'TRAINING', x: 18, y: 20, s: 1.14, dx: 15.6, each: 12, frames: [
    [figure(cream, P.guard, 156, 96, 0.94), bag(coral, 196, 14, 0, 1.3)],
    [figure(cream, P.jab, 156, 96, 0.94), bag(coral, 196, 14, -0.24, 1.3)],
    [figure(cream, P.bob, 156, 96, 0.94), bag(coral, 196, 14, 0.12, 1.3)],
    [figure(cream, P.kick, 158, 96, 0.94), bag(coral, 196, 14, -0.34, 1.3)],
  ] },
  fighters: { w: 146, h: 82, color: orchid, text: 'FIGHTERS', x: 14, y: 59, s: 0.86, dx: 15, each: 20, frames: [
    [figure(sun, P.hips, 38, 51, 0.66, 1, 3), figure(cream, P.flex, 74, 51, 0.7, 1, 3), figure(sun, P.hips, 110, 51, 0.66, -1, 3)],
    [figure(sun, P.flex, 38, 51, 0.66, 1, 3), figure(cream, P.arms, 74, 51, 0.7, 1, 3), figure(sun, P.flex, 110, 51, 0.66, -1, 3)],
  ] },
  controls: { w: 146, h: 82, color: ocean, text: 'CONTROLS', x: 14, y: 59, s: 0.86, dx: 15, each: 14, frames: [0, 1, 2, 3].map((n) => ([['W', 63, 8], ['A', 42, 29], ['S', 63, 29], ['D', 84, 29]] as const).flatMap(([ch, x, y], i) => key(i === [1, 0, 3, 2][n] ? sun : cream, x, y, ch, i === [1, 0, 3, 2][n]))) },
  settings: { w: 146, h: 82, color: leaf, text: 'SETTINGS', x: 14, y: 59, s: 0.86, dx: 15, each: 12, frames: [0, 1].map((n) => [gear(cream, 62, 31, 20, n * 0.196), gear(sun, 92, 23, 13, 0.2 - n * 0.3)]) },
} satisfies Record<string, Art>;

/** One sign: its board with the lettering, each picture of its figures, and the bright edge it gets when you are on it. */
export function paint(a: Art, seed: number) {
  const all = (draw: (c: Ctx) => void) => sign(a.w + PAD * 2, a.h + PAD * 2, (c) => { c.translate(PAD, PAD); draw(c); });
  return {
    wood: all((c) => {
      if (!a.bare) {
        board(c, a.w, a.h, a.color, { seed, surf: a.surf, rows: a.surf ? 1 : a.h > 60 ? 2 : 1, stripes: a.surf ? [sun, cream, sea] : [], thick: a.h > 60 ? 6 : 4 });
        if (!a.surf) for (const x of [9, a.w - 9]) for (const y of a.h > 60 ? [10, a.h - 10] : [a.h / 2]) nail(c, x, y);
      }
      brush(c, cream, (c) => word(c, a.text, a.x, a.y, a.s, a.dx, 0), Math.max(2.8, a.s * 3.3), Math.max(1.7, a.s * 1.3));
    }),
    frames: a.frames.map((f: Path[]) => all((c) => { for (const [color, path, w = 4.4, inside] of f) brush(c, color, path, w, color === INK ? 0 : Math.max(1.7, w * 0.56), inside); })),
    edge: all((c) => {
      for (const [color, w] of [[INK, 21], ['#fff6d2', 15], [sun, 8]] as const) { c.strokeStyle = color; c.lineWidth = w; c.lineJoin = 'round'; for (const dy of [0, 6]) { c.save(); c.translate(0, dy); outline(c, a.w, a.h, seed, !!a.surf); c.stroke(); c.restore(); } }
    }),
    bloom: all((c) => { if (a.h < 60) return; const [x, y] = a.surf ? [34, 6] : [4, 6]; sprig(c, MONSTERA, x, y, 40, -2.2, true); sprig(c, MONSTERA, x, y, 34, -1, true); sprig(c, FLOWERS[seed % 4], x, y, a.w > 200 ? 38 : 30, seed); }),
  };
}
const painted = new Map<string, ReturnType<typeof paint>>();

/** A sign to press. `key` names its painting, so that two of them never share one by accident. */
export function plank(a: Art, key: string, label: string, run: () => void, n: number, area = '') {
  const cv = h('canvas', { 'aria-hidden': 'true' });
  let art = painted.get(key);
  if (!art) painted.set(key, (art = paint(a, n * 13 + 5)));
  const el = h('button', { class: 'nav plank', style: `${area && `grid-area:${area};`}--n:${n};--w:${a.w};--h:${a.h};--pad:${PAD};--accent:${a.color}`, 'aria-label': label, 'data-sign': a.text, onclick: () => run(), onpointerenter: () => el.focus({ preventScroll: true }) }, cv);
  let since = -1, before = '';
  const draw = (t: number, start: number) => {
    const on = document.activeElement === el, born = calm ? 1 : Math.min(1, (t - start - 4 - n * 4) / 20);
    if (on && since < 0) since = t; else if (!on) since = -1;
    const age = on ? t - since : 0, frame = on && !calm ? Math.floor(age / a.each) % a.frames.length : 0, bloom = on ? (calm ? 1 : Math.min(1, age / 9)) : 0;
    const now = `${on} ${frame} ${born} ${bloom} ${cv.clientWidth}`;
    if (now === before) return;
    const page = fit(cv);
    if (!page) return;
    before = now;
    const [c, w, hh] = page, put = (img: () => HTMLCanvasElement) => c.drawImage(img(), 0, 0, w, hh);
    c.clearRect(0, 0, w, hh);
    if (born <= 0) return;
    c.globalAlpha = Math.min(1, born * 3); c.translate(0, -hh * 0.3 * (1 - born) ** 2); // let down from above
    if (on) put(art!.edge);
    put(art!.wood);
    if (a.frames[frame].length) put(art!.frames[frame]);
    if (bloom) { const x = ((a.surf ? 34 : 4) + PAD) * (w / (a.w + PAD * 2)), y = (6 + PAD) * (hh / (a.h + PAD * 2)), k = bloom * (1.7 - 0.7 * bloom); c.translate(x, y); c.rotate((1 - bloom) * -1.4); c.scale(k, k); c.translate(-x, -y); put(art!.bloom); }
  };
  return { el, draw };
}

/** Bamboo tied together: what holds the signs up. From `top` down to `H`, the right post at `R`; in units of the menu's own height of 720. */
export function rack(c: Ctx, H: number, R: number, top: number, rows: number[]) {
  const L = 20, late = 'rgba(16,10,50,0.24)';
  c.save(); c.translate(8, 9); c.strokeStyle = late; c.lineWidth = 13; c.beginPath(); for (const x of [L, R]) { c.moveTo(x, top); c.lineTo(x, H); } for (const y of rows) { c.moveTo(0, y); c.lineTo(R + 26, y); } c.stroke(); c.restore();
  bamboo(c, L, H, R, rows[0], 8, 3, ['#b98f3c', '#d9b95c', '#8a6524']); bamboo(c, L, rows[0], R, H, 8, 5, ['#b98f3c', '#d9b95c', '#8a6524']);
  for (const [i, x] of [L, R].entries()) bamboo(c, x, H + 10, x, top, 17, i + 3);
  rows.forEach((y, i) => bamboo(c, -10, y, R + 24, y, 12, i * 3 + 2));
  for (const y of rows) for (const x of [L, R]) lashing(c, x, y, 13, x + y);
}

/** How many went down on the beach while you were looking, on a board somebody keeps repainting. */
function tally(dead: () => number) {
  const cv = h('canvas', { class: 'tally', 'aria-hidden': 'true' }), W = 200, H = 78;
  const digit = [...'0123456789'].map((d) => sign(40, 44, (c) => brush(c, sun, () => word(c, d, 12, 10, 1.6, 0, 0), 4.6, 2.2)));
  const back = sign(W, H, (c) => { c.save(); c.translate(6, 8); board(c, W - 16, H - 22, '#c9803e', { seed: 77, rows: 2, bare: true }); c.restore(); for (const x of [15, W - 19]) nail(c, x, H / 2 - 3); brush(c, cream, () => word(c, 'KO', 26, 25, 1.4, 20, 0), 4, 2); });
  let before = '';
  return { cv, draw: () => {
    const s = String(dead() % 10000).padStart(4, ' '), on = `${s} ${cv.clientWidth}` === before ? null : fit(cv);
    if (!on) return;
    const [c, w, hh] = on;
    before = `${s} ${cv.clientWidth}`;
    c.clearRect(0, 0, w, hh); c.setTransform(w / W, 0, 0, hh / H, 0, 0);
    c.drawImage(back(), 0, 0, W, H);
    [...s].forEach((d, i) => { if (d !== ' ') c.drawImage(digit[Number(d)](), 66 + i * 27, 14, 40, 44); });
  } };
}

/** What grows around the foot of the rack. */
function garden(c: Ctx, H: number) {
  for (const [x, y, r, a] of [[0, 20, 150, 0.5], [40, 24, 120, 0.95], [470, 26, 120, -0.5], [520, 26, 136, 0.35], [566, 30, 100, 0.95], [90, 34, 90, 1.2]]) sprig(c, MONSTERA, x, H + y, r, a, true);
  for (const [n, x, y, r] of [[0, 24, -20, 52], [2, 66, -4, 40], [1, 500, -14, 50], [3, 542, 0, 38]]) sprig(c, FLOWERS[n], x, H + y, r, x);
}

export function titleScreen(items: Choice[], dead: () => number): HTMLElement {
  const frame = h('canvas', { class: 'title-frame', 'aria-hidden': 'true' }), hint = h('p', { class: 'title-hint', 'aria-live': 'polite' });
  const signs = items.map((it, i) => plank(ARTS[it.id], it.id, it.label, it.run, i, it.id));
  const score = tally(dead);
  const el = h('div', { class: 'title', 'data-view': 'menu' }, frame, logoCanvas(), h('nav', { class: 'signs', 'aria-label': 'Main menu' }, ...signs.map((s) => s.el)), hint, score.cv);
  let size = '', start = -1, told = -1;
  animate(el, (t) => {
    if (start < 0) start = t;
    const now = `${frame.clientWidth} ${frame.clientHeight}`;
    if (now !== size) { const on = fit(frame); if (on) { size = now; const [c, w, hh] = on, k = w / 660; c.clearRect(0, 0, w, hh); c.setTransform(k, 0, 0, k, 0, 0); rack(c, hh / k, 512, 258, [280, 418, 536, 636]); garden(c, hh / k); } }
    for (const s of signs) s.draw(t, start);
    const at = signs.findIndex((s) => s.el === document.activeElement);
    if (at >= 0 && at !== told) { told = at; hint.replaceChildren(h('span', {}, items[at].hint)); }
    score.draw();
  });
  return el;
}
