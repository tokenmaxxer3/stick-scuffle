// The versus screen before every fight: each fighter slams in on a slanted slab, "VS" crashes between them, and the slabs fly apart to show the stage.
// It is the first part of the countdown (INTRO_FRAMES of it), so everybody online sees it at the same time.
import { INTRO_FRAMES } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import { STAGES } from '../sim/stages';
import type { GameState } from '../sim/types';
import type { HudInfo } from './hud';
import { shards } from './knockout';
import { burst, FONT, HALFTONE, INK, land, placard, slab, sprite, swift } from './lettering';
import { calm, canvas, darken, hash, poly, TAU, type Ctx } from './paint';
import { ART, colorsOf, drawElement, portrait, shadeOf, tint } from './portrait';
import { bolt } from './powers';
import { colorOf, type Renderer } from './renderer';

export const LEAVE = 15; // frames the slabs take to fly off
const REVEAL = 13; // frames a fighter stays a shadow
const SLOPE = 0.24; // how far the slabs lean: x per y, going up

/** When each slab lands and when "VS" does, in frames from the start. */
export function beats(n: number) {
  const gap = n <= 2 ? 38 : 24;
  const slams = Array.from({ length: n }, (_, i) => 18 + i * gap);
  return { slams, vs: slams[n - 1] + 32, leave: INTRO_FRAMES - LEAVE };
}

/** Fifteen rays of light, to turn slowly. */
const rays = (color: string) => sprite(`rays ${color}`, 1024, 1024, (c) => {
  c.fillStyle = color;
  for (let k = 0; k < 15; k++) { const a = (k / 15) * TAU; poly(c, [512, 512], [512 + Math.cos(a - 0.06) * 512, 512 + Math.sin(a - 0.06) * 512], [512 + Math.cos(a + 0.06) * 512, 512 + Math.sin(a + 0.06) * 512]); }
});

const SIDE = 80; // room left and right of the art for what flies around it
const layers: { c: Ctx; t: number; who: string }[] = [];
/** A fighter and what surrounds them, no larger than the art is and anew every other frame: on a large screen it is far too much to paint. */
function living(i: number, f: { char: number; color: number }, t: number, low: boolean, right: boolean): HTMLCanvasElement {
  const l = (layers[i] ??= { c: canvas(ART + SIDE * 2, ART)[1], t: 0, who: '' }), { c } = l, since = t - l.t, who = `${f.char} ${f.color} ${right}`;
  if (who === l.who && (since === 0 || (since === 1 && (t + i) % 2))) return c.canvas;
  l.t = t;
  l.who = who;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, c.canvas.width, ART);
  c.translate(SIDE, 0);
  drawElement(c, f.char, t + i * 50, 'back', low ? 0.4 : 1, right);
  c.drawImage(portrait(f.char, f.color, 'angry', right), 0, Math.sin(t * 0.07 + i) * 3);
  drawElement(c, f.char, t + i * 50, 'front', low ? 0.4 : 1, right);
  return c.canvas;
}

export function drawIntro(c: Ctx, r: Pick<Renderer, 'W' | 'H' | 'scale' | 'low'>, s: GameState, t: number, info: HudInfo) {
  const { W, H, scale: u, low } = r, n = s.fighters.length, { slams, vs, leave } = beats(n);
  const out = Math.max(0, (t - leave) / LEAVE), since = t - vs;
  c.save();
  if (!out) { // darkness, with something burning below
    c.fillStyle = '#050208';
    c.fillRect(0, 0, W, H);
    if (t < slams[n - 1] + 2) {
      const g = c.createRadialGradient(W / 2, H * 1.15, 0, W / 2, H * 1.15, W * 0.7);
      g.addColorStop(0, `rgba(190,30,50,${0.75 * swift(t / 16)})`); g.addColorStop(1, 'rgba(60,8,30,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
  }
  const jolt = calm ? 0 : Math.max(0, ...slams.map((at) => (t >= at ? 1 - (t - at) / 9 : 0)), since >= 0 ? 1.9 * (1 - since / 13) : 0) * 15 * u;
  c.translate((hash(t) - 0.5) * jolt * 2, (hash(t + 7) - 0.5) * jolt * 2);

  const seam = (j: number, y: number) => (W * j) / n + (H / 2 - y) * SLOPE;
  s.fighters.forEach((f, i) => {
    const age = t - slams[i] + 6; // it lands 6 frames after it sets off
    if (age <= 0) return;
    const from = i % 2 ? 1 : -1, away = (1 - swift(age / 6)) * from + out ** 3 * -from, dy = away * H * 1.15, dx = -dy * SLOPE;
    const [l0, l1, r0, r1] = [i ? seam(i, 0) : -W, i ? seam(i, H) : -W, i < n - 1 ? seam(i + 1, 0) : W * 2, i < n - 1 ? seam(i + 1, H) : W * 2];
    const color = colorOf(f), [deep, mid, hot] = colorsOf(f.char), shadow = age - 6 < REVEAL, flash = Math.max(0, 1 - (age - 6 - REVEAL) / 10);
    const cx = seam(i + 0.5, H * 0.42), right = i >= n / 2;
    const x0 = Math.max(-H * 0.3, l1), x1 = Math.min(W + H * 0.3, r0), wide = x1 - x0, far = Math.hypot(Math.max(cx - x0, x1 - cx), H * 0.6); // no larger than can be seen
    c.save();
    c.translate(dx, dy);
    c.beginPath(); c.moveTo(l0, -4); c.lineTo(r0, -4); c.lineTo(r1, H + 4); c.lineTo(l1, H + 4); c.closePath();
    c.save();
    c.clip();
    const g = c.createLinearGradient(cx, 0, cx - H * SLOPE, H);
    if (shadow) { g.addColorStop(0, tint(color, 0.35)); g.addColorStop(0.45, '#ffffff'); g.addColorStop(1, color); }
    else { g.addColorStop(0, darken(deep, 0.45)); g.addColorStop(0.5, deep); g.addColorStop(1, mid); }
    c.fillStyle = g;
    c.fillRect(x0, 0, wide, H);
    c.globalAlpha = shadow ? 0.5 : 0.3;
    c.save();
    c.translate(cx, H * 0.42);
    c.rotate(age * 0.006 * (right ? -1 : 1));
    c.drawImage(rays(shadow ? color : hot), -far, -far, far * 2, far * 2);
    c.restore();
    c.globalAlpha = 1;
    // Looking at the others, closer all the time, and with a jerk when "VS" lands.
    const size = H * [0, 1.15, 1.15, 1, 0.9][n] * (1 + age * 0.0007) * (1 + 0.05 * (since >= 0 ? land(since / 8) : 0)), k = size / ART, slide = (1 - swift((age - 2) / 16)) * 220 * u - age * 0.22 * u;
    c.save();
    c.translate(cx + (n === 2 ? (right ? 44 : -44) * u : 0), H * 0.42);
    if (right) c.scale(-1, 1);
    c.translate(-344 * k - slide, -310 * k);
    c.scale(k, k);
    if (shadow) c.drawImage(shadeOf(f.char), 0, 0);
    else c.drawImage(living(i, f, t, low, right), -SIDE, 0);
    c.restore();
    const foot = c.createLinearGradient(0, H * 0.55, 0, H); // for the name to stand on
    foot.addColorStop(0, 'rgba(11,7,20,0)'); foot.addColorStop(1, 'rgba(11,7,20,0.88)');
    c.fillStyle = foot;
    c.fillRect(x0, H * 0.55, wide, H * 0.45);
    c.globalAlpha = 0.35;
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x += 300 * u) c.drawImage(HALFTONE(), x, H - 300 * u, 300 * u, 300 * u);
    if (!shadow && flash > 0) { c.globalAlpha = flash * (calm ? 0.25 : 1); c.fillStyle = '#ffffff'; c.fillRect(x0, 0, wide, H); }
    c.globalAlpha = 1;
    c.restore();
    // Edges
    if (i) edge(c, l0, l1, H, u, color, 1);
    if (i < n - 1) edge(c, r0, r1, H, u, color, -1);

    const said = age - 6 - REVEAL + 3;
    if (said > 0) nameplate(c, u, seam(i + 0.5, H - 100 * u), H, (W / n) * 0.94, n, f, info.names[i] ?? '', said, right);
    c.restore();
  });

  if (since >= -3 && !out) {
    const live = c.globalAlpha;
    for (let j = 1; j < n; j++) { // the gap between them crackles
      const seed = Math.floor(t / 3) * 7 + j;
      if (since >= 0) bolt(c, seam(j, -20), -20, seam(j, H + 20), H + 20, (since < 6 ? 34 : 13) * u, seed, ['#ff3b1c', '#ffd23f', '#ffffff']);
    }
    c.globalAlpha = live;
  }
  if (since >= -5) for (const j of n === 3 ? [1, 2] : [n / 2]) versus(c, u, seam(j, H * [0, 0.6, 0.6, 0.6, 0.57][n]), H * [0, 0.6, 0.6, 0.6, 0.57][n], since, out, [0, 0.88, 0.88, 0.6, 0.62][n], low);
  if (since > 14) stageStrip(c, W, u, s, since - 14, out);

  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (low ? 22 : 60); i++) { // sparks from the fire
    const a = (t * (0.006 + 0.012 * hash(i)) + hash(i + 60)) % 1, x = (hash(i + 120) + Math.sin(t * 0.03 + i) * 0.02) * W, y = H * (1.05 - a * 1.1);
    c.globalAlpha = Math.sin(Math.PI * a) * 0.9 * (1 - out);
    c.fillStyle = i % 3 ? '#ff7a2c' : '#ffd98a';
    const d = (2 + 5 * hash(i + 180) ** 2) * u;
    c.fillRect(x, y, d, d * 1.5);
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  if (!calm && since >= 0 && since < 7) { c.globalAlpha = 0.75 * (1 - since / 7); c.fillStyle = '#ffffff'; c.fillRect(-40, -40, W + 80, H + 80); c.globalAlpha = 1; }
  if (info.skip && t > 20 && !out) {
    c.font = `600 ${15 * u}px ${FONT}`;
    c.textAlign = 'right';
    c.textBaseline = 'alphabetic';
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillText(`${info.skip} to skip`, W - 18 * u, 28 * u);
  }
  c.restore();
}

function edge(c: Ctx, top: number, bottom: number, H: number, u: number, color: string, side: number) {
  for (const [style, w, off] of [[INK, 20, 0], [color, 7, 8], ['#ffffff', 2.5, 5]] as const) {
    const [a, b] = [(off * side - w * 0.52) * u, (off * side + w * 0.52) * u];
    c.fillStyle = style;
    poly(c, [top + a, -8], [top + b, -8], [bottom + b, H + 8], [bottom + a, H + 8]);
  }
}

/** Who this is: the name slams in, then a strip of ink with who is playing them. */
function nameplate(c: Ctx, u: number, x: number, H: number, w: number, n: number, f: { char: number; color: number }, who: string, age: number, right: boolean) {
  const ch = ROSTER[f.char], color = colorOf(f), size = [0, 150, 150, 118, 96][n] * u, come = Math.min(1, age / 6), k = 1 + 1.6 * (1 - come) ** 2, open = swift((age - 5) / 8);
  const drift = (right ? -1 : 1) * age * 0.12 * u, y = H - 104 * u;
  c.save();
  c.translate(x + drift, y);
  c.rotate(-0.035);
  c.globalAlpha = come;
  placard(c, ch.name, 0, 6 * u, size, { align: 'center', fill: ['#ffffff', tint(color, 0.45)], depth: 0.085, max: w * 0.95 }, k);
  if (open > 0) {
    const [h, half] = [34 * u, Math.min(w, 460 * u) * 0.5 * open];
    c.fillStyle = INK;
    slab(c, -half, 58 * u, half * 2, h, 0.24); c.fill();
    c.fillStyle = color;
    slab(c, -half, 63 * u, half * 2, 5 * u, 0.24); c.fill();
    if (open > 0.9) placard(c, ch.title, 0, 50 * u, 21 * u, { align: 'center', depth: 0, max: w * 0.84 });
    c.font = `700 ${17 * u}px ${FONT}`;
    const tag = Math.min(w * 0.6, c.measureText(who).width) + 26 * u;
    if (who) { c.fillStyle = color; slab(c, -tag / 2, 91 * u, tag * open, 24 * u, 0.24); c.fill(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; if (open > 0.9) c.fillText(who, 2 * u, 85 * u, tag - 14 * u); }
  }
  c.restore();
}

function versus(c: Ctx, u: number, x: number, y: number, since: number, out: number, size: number, low: boolean) {
  const come = Math.min(1, (since + 5) / 5), s = 230 * u * size;
  if (out >= 1) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha = 1 - out;
  c.scale(1 + out * 1.5, 1 + out * 1.5);
  if (since >= 0) {
    const grow = land(since / 9), spin = Math.floor(since / 4);
    c.fillStyle = INK; burst(c, 0, 0, s * 1.16 * grow, 3 + spin, 13, 0.56);
    c.fillStyle = '#d3122a'; burst(c, 0, 0, s * 1.02 * grow, 3 + spin, 13, 0.54);
    c.fillStyle = '#ffb12e'; burst(c, 0, 0, s * 0.76 * grow, 9 + spin, 12, 0.52);
    shards(c, u, since, low ? 10 : 30, -Math.PI / 2, 6.3, '#ffd98a', 12);
  }
  c.globalAlpha = come * (1 - out);
  c.rotate(-0.08);
  // One letter from each side.
  for (const [ch, side] of [['V', -1], ['S', 1]] as const) {
    const off = (1 - come) ** 2 * 700 * u, k = 1 + 1.4 * (1 - come);
    placard(c, ch, side * (s * 0.27 + off), s * 0.34 + side * off * 0.8, s, { align: 'center', fill: ['#ffffff', '#ffe9b8'], edge: '#d3122a', depth: 0.08 }, k);
  }
  c.restore();
}

function stageStrip(c: Ctx, W: number, u: number, s: GameState, age: number, out: number) {
  const x = W / 2 + (1 - swift(age / 9)) * W - out ** 2 * W * 1.2, name = STAGES[s.stage].name, rule = s.stocks ? `${s.stocks} ${s.stocks > 1 ? 'stocks' : 'stock'} each` : 'No limit';
  c.save();
  c.translate(x, 62 * u);
  c.rotate(-0.035);
  c.fillStyle = INK;
  slab(c, -210 * u, 26 * u, 420 * u, 62 * u, 0.24); c.fill();
  c.fillStyle = '#ffd23f';
  slab(c, -214 * u, 31 * u, 420 * u, 5 * u, 0.24); c.fill();
  placard(c, name, 0, 3 * u, 36 * u, { align: 'center', depth: 0, max: 380 * u });
  c.font = `600 ${15 * u}px ${FONT}`;
  c.textAlign = 'center';
  c.fillStyle = '#ffd98a';
  c.fillText(rule, 0, 20 * u);
  c.restore();
}
