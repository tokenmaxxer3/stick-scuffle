// The ultimates: time stops for the fighter's glare, another world opens behind the stage, and something enormous happens in it.
// Like powers.ts, all of it is drawn from the move's frame, so a rollback corrects it by itself.
import { ST, ULT_FREEZE, ULT_HITSTOP } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import type { Fighter, GameState, MoveDef } from '../sim/types';
import { AMBER, canvas, field, glow, halo, NEAR_RAIN, once, rain, texture } from './downpour';
import { stamp } from './effects';
import { drawAccessory } from './figure';
import { FONT } from './lettering';
import { hash, poly, TAU, type Ctx } from './paint';
import { CUTSCENE_PARTS } from './cutscene';
import { ball, face, FIST_SPRITE, flare, LOOK, PINK_SPACE, SPEED } from './kj';
import { bolt, DASH, ELEMENT, flame, GRAVITY, silhouette, spike, thread, twinkle } from './powers';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const out = (t: number) => 1 - (1 - clamp(t)) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const VIOLET = halo('176,107,255'), CYAN = halo('110,220,255'), WHITE = halo('255,255,255'), MOONLIT = halo('150,190,255'), FIRE = halo('255,90,20'), PINK = halo('255,80,170'), GOLD = halo('255,215,110'), GREEN = halo('80,255,160'), ROSE = halo('255,80,115');
const GLOWS: Record<string, () => HTMLCanvasElement> = { ace: AMBER, brick: VIOLET, zip: CYAN, volt: CYAN, comet: PINK, twine: GREEN, kj: ROSE };

export interface Ult {
  f: Fighter;
  id: string; // whose it is
  mv: MoveDef;
  fr: number;
  blast: number; // the frame the last hit lands; never, for a dash that only grabs
  age: number; // frames since then, counting those everybody is frozen for
  alpha: number; // how far the other world has opened
  ox: number; oy: number; // where it started, for the one who flies off
  foes: Fighter[]; // everyone it has caught
}

/** Where the move's own speed has taken its user by frame `fr`, forward and down. */
function flown(mv: MoveDef, fr: number): [number, number] {
  const legs = [mv.lunge!].flat();
  let x = 0, y = 0;
  legs.forEach((l, i) => {
    const n = Math.max(0, Math.min(fr + 1, legs[i + 1]?.frame ?? Infinity) - l.frame);
    x += l.vx * n;
    y += l.vy * n;
  });
  return [x, y];
}

/** The ultimate going on right now, if any. */
export function ultOf(s: GameState): Ult | null {
  let best: Ult | null = null;
  for (const f of s.fighters) {
    const mv = f.state === ST.ATTACK ? ROSTER[f.char].moveList[f.move] : null;
    if (!mv?.ult || (best && !mv.cutscene && (best.mv.cutscene || best.fr < f.moveFrame))) continue;
    const fr = f.moveFrame;
    const [dx, dy] = flown(mv, fr);
    const blast = mv.hitboxes[mv.hitboxes.length - 1].start ?? Infinity;
    best = {
      f, mv, fr, blast, id: ROSTER[f.char].id, age: fr - blast + (fr >= blast && (f.hitMask || mv.cutscene) ? ULT_HITSTOP - f.hitstop : 0),
      alpha: clamp(mv.cutscene ? (mv.cutscene + 14 - fr) / 12 : Math.min(fr / 5, (mv.startup + mv.active + mv.recovery - fr) / 16)),
      ox: f.x - dx * f.facing, oy: f.y - dy,
      foes: s.fighters.filter((v) => v !== f && v.lastHitBy === f.slot && v.state === ST.HITSTUN),
    };
  }
  return best;
}

/** Turned into a bird, or too fast to see. */
export const vanished = (u: Ult) => (u.id === 'ace' ? u.fr > 56 && u.fr < 107 : u.id === 'zip' && u.fr > 55 && u.fr < 122);

/** Paints what the fighters in this match will need ahead of time, one piece at a time. */
export function prepare(s: GameState) {
  const todo = [...new Set(s.fighters.map((f) => ROSTER[f.char].id))].flatMap((id) => [WORLDS[id].still, ...WORLDS[id].parts, ...RUSH]);
  const [, warm] = canvas(1, 1);
  const next = () => {
    const made = todo.pop()?.();
    if (made instanceof HTMLCanvasElement) warm.drawImage(made, 0, 0, 1, 1); // browsers put off the painting until a picture is used
    if (todo.length) setTimeout(next, 30);
  };
  setTimeout(next, 400);
}

// ---------- the other world ----------

type Rgb = [number, number, number];
/** A bank of clouds lit from below by `lit`, over shadows of `dark`. */
const clouds = (dark: Rgb, lit: Rgb) => once(() => {
  const [w, h] = [512, 200];
  const mass = field(w, h, 4, 1.6), puffs = field(w, h, 8, 1.3, true);
  const at = (x: number, y: number) => { const i = Math.max(0, Math.min(h - 1, y)) * w + ((x + w) % w); return mass[i] * 0.6 + puffs[i] * 0.62; };
  return texture(w, h, (x, y) => {
    const here = at(x, y);
    const k = clamp(0.12 + (here - at(x - 3, y + 7)) * 4.2 + (here - at(x + 8, y + 12)) * 1.2);
    return [mix(dark[0], lit[0], k), mix(dark[1], lit[1], k), mix(dark[2], lit[2], k), clamp((here - 0.36) / 0.16) * clamp(Math.sin((y / h) * Math.PI) * 1.8) * 255];
  });
});
const SMOKE = clouds([26, 6, 10], [255, 128, 34]), DUST = clouds([34, 18, 44], [226, 138, 96]), NIGHT = clouds([5, 8, 24], [92, 122, 190]), STORM = clouds([6, 9, 30], [96, 150, 255]);

const [SW, SH] = [1280, 720];
/** A still 1280x720 picture: sky, then whatever `paint` adds. */
const picture = (sky: string[], paint: (c: Ctx) => void) => once(() => {
  const [cv, c] = canvas(SW, SH);
  const g = c.createLinearGradient(0, 0, 0, SH);
  sky.forEach((s, i) => g.addColorStop(i / (sky.length - 1), s));
  c.fillStyle = g;
  c.fillRect(0, 0, SW, SH);
  paint(c);
  return cv;
});
const bank = (c: Ctx, img: () => HTMLCanvasElement, x: number, y: number, w: number, h: number, a: number) => {
  c.globalAlpha = a;
  for (let k = x; k < SW; k += w) c.drawImage(img(), k, y, w + 1, h);
  c.globalAlpha = 1;
};
/** A ragged ridge from left to right, filled down to the bottom, with light along its edge. */
function ridge(c: Ctx, seed: number, y: number, rough: number, fill: string[], edge: string, step = 14, tooth = (k: number) => k) {
  const top = (x: number) => y - rough * (tooth(hash(Math.floor(x / 90) + seed)) * 1.1 + 0.35 * hash(Math.floor(x / 30) + seed * 3) + 0.16 * hash(x + seed));
  const g = c.createLinearGradient(0, y - rough * 1.5, 0, y + 160);
  fill.forEach((s, i) => g.addColorStop(i / (fill.length - 1), s));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, SH);
  for (let x = 0; x <= SW + step; x += step) c.lineTo(x, top(x));
  c.lineTo(SW, SH);
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 2;
  c.beginPath();
  for (let x = 0; x <= SW + step; x += step) c.lineTo(x, top(x));
  c.stroke();
}
/** Noise over everything, so no surface is one flat color. */
function grain(c: Ctx, a: number) {
  const g = once(() => { const d = field(256, 256, 16, 1); return texture(256, 256, (x, y) => { const v = (d[y * 256 + x] - 0.5) * 3; return v > 0 ? [255, 255, 255, v * 90] : [0, 0, 0, -v * 150]; }); })();
  c.save();
  c.globalAlpha = a;
  c.scale(2, 2);
  c.fillStyle = c.createPattern(g, 'repeat')!;
  c.fillRect(0, 0, SW / 2, SH / 2);
  c.restore();
}

const INFERNO = picture(['#1c0308', '#5a0d08', '#c43a0c', '#ff8a1e', '#ffd25a'], (c) => {
  for (const [r, a] of [[620, 0.5], [380, 0.75], [250, 1]]) glow(c, AMBER, 640, 452, r, a);
  c.drawImage(SUN(), 640 - 190, 440 - 190, 380, 380);
  bank(c, SMOKE, -120, -60, 760, 330, 0.95);
  bank(c, SMOKE, -420, 110, 620, 210, 0.75);
  ridge(c, 5, 560, 90, ['#7a1c08', '#3a0a06'], 'rgba(255,190,80,0.8)');
  ridge(c, 11, 640, 110, ['#3a0a06', '#120204'], 'rgba(255,120,30,0.7)', 10);
  grain(c, 0.35);
});
const CANYON = picture(['#0b0718', '#2b1540', '#6d3350', '#c9744c', '#f0b070'], (c) => {
  for (const [r, a] of [[640, 0.5], [330, 0.6]]) glow(c, VIOLET, 640, 250, r, a);
  bank(c, DUST, -200, -40, 820, 300, 0.45);
  bank(c, DUST, -60, 230, 560, 170, 0.35);
  const mesa = (k: number) => (k > 0.5 ? 1 : 0.25);
  ridge(c, 3, 500, 150, ['#8a4652', '#5a2c44'], 'rgba(255,190,130,0.55)', 14, mesa);
  ridge(c, 9, 590, 130, ['#5d2f3c', '#2a1428'], 'rgba(255,170,110,0.5)', 12, mesa);
  c.globalAlpha = 0.16; // layers of rock
  c.fillStyle = '#ffd9a8';
  for (let i = 0; i < 26; i++) c.fillRect(0, 440 + i * 11 + hash(i) * 6, SW, 1 + hash(i + 7) * 2);
  c.globalAlpha = 1;
  ridge(c, 21, 690, 80, ['#2a1428', '#0c0612'], 'rgba(190,120,255,0.55)', 8);
  grain(c, 0.45);
});
const MIDNIGHT = picture(['#02030a', '#060a20', '#101a40', '#24346e'], (c) => {
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(220,232,255,${0.15 + hash(i) * 0.7})`;
    const r = 0.6 + hash(i + 50) ** 6 * 2.4;
    c.fillRect(hash(i + 100) * SW, hash(i + 200) * 520, r, r);
  }
  glow(c, MOONLIT, 640, 290, 620, 0.55);
  bank(c, NIGHT, -300, 330, 700, 190, 0.6);
  ridge(c, 4, 590, 90, ['#131d42', '#0a1028'], 'rgba(140,170,240,0.35)');
  // Pines along the nearest hill.
  c.fillStyle = '#04060f';
  c.fillRect(0, 668, SW, 60);
  for (let i = 0; i < 74; i++) {
    const [x, h] = [i * 17.6 + hash(i) * 12, 50 + hash(i + 9) * 92];
    for (let k = 0; k < 5; k++) { const [y, w] = [682 - h + (h * k) / 5.6, 5 + k * 4.4]; poly(c, [x, y], [x + w, y + h * 0.3], [x - w, y + h * 0.3]); }
  }
  grain(c, 0.25);
});
const TEMPEST = picture(['#03040f', '#0a1236', '#1d2f74', '#4a6fc4'], (c) => {
  for (const [x, y, r, a] of [[640, 210, 560, 0.55], [260, 380, 300, 0.3], [1050, 330, 340, 0.35]]) glow(c, CYAN, x, y, r, a);
  bank(c, STORM, -100, 200, 700, 260, 0.8);
  ridge(c, 8, 610, 120, ['#111c48', '#080d24'], 'rgba(120,190,255,0.5)', 9);
  ridge(c, 15, 690, 90, ['#080d24', '#02040c'], 'rgba(80,140,255,0.4)', 9);
  grain(c, 0.3);
});

/** Gas lit from inside, folded over itself. */
const NEBULA = once(() => {
  const [w, h] = [640, 320];
  const warp = field(w, h, 3, 1), gas = field(w, h, 5, 1), dust = field(w, h, 9, 1, true);
  const at = (f: Float32Array | number[], x: number, y: number) => f[Math.max(0, Math.min(h - 1, Math.round(y))) * w + ((Math.round(x) % w) + w) % w];
  return texture(w, h, (x, y) => {
    const v = (at(warp, x, y) - 0.5) * 150, k = at(gas, x + v, y - v * 0.6), hot = clamp((k - 0.42) * 2.6 + (at(dust, x + v * 1.6, y) - 0.4) * 0.7);
    const belt = Math.exp(-(((y - 120 - (x - 320) * 0.16) / 92) ** 2)); // along one slanting belt
    return [70 + hot * 185, 26 + hot ** 2 * 120, 120 + hot * 86, clamp(hot * 1.15 + 0.12) * belt * 235];
  });
});
const EARTH = { x: 640, y: 1640, r: 1090 };
const ORBIT = picture(['#04030f', '#0b0826', '#221046', '#4a1c5e'], (c) => {
  for (let i = 0; i < 420; i++) {
    c.fillStyle = ['#ffffff', '#ffd9ec', '#cfe0ff'][i % 3];
    c.globalAlpha = 0.2 + hash(i) * 0.75;
    const r = 0.6 + hash(i + 50) ** 6 * 2.6;
    c.fillRect(hash(i + 100) * SW, hash(i + 200) * 600, r, r);
  }
  c.globalAlpha = 1;
  c.drawImage(NEBULA(), 0, 0, SW, 640);
  glow(c, PINK, 640, 150, 520, 0.35);
  // Curtains of light over the pole.
  c.globalCompositeOperation = 'lighter';
  for (let x = 0; x < SW; x += 3) {
    const w = Math.sin(x * 0.011) * 0.5 + Math.sin(x * 0.027 + 1) * 0.3 + Math.sin(x * 0.12) * 0.16, h = 90 + 120 * Math.max(0, w + 0.4), y = EARTH.y - Math.sqrt(EARTH.r ** 2 - (x - EARTH.x) ** 2) - 8 + w * 12;
    const g = c.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, 'rgba(255,70,190,0)'); g.addColorStop(0.55, 'rgba(180,80,255,0.16)'); g.addColorStop(1, 'rgba(80,255,190,0.34)');
    c.fillStyle = g;
    c.globalAlpha = clamp(0.35 + w * 0.8);
    c.fillRect(x, y - h, 3, h);
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  // The world, seen from orbit just before morning.
  c.save();
  c.beginPath();
  c.arc(EARTH.x, EARTH.y, EARTH.r, 0, TAU);
  const g = c.createRadialGradient(EARTH.x, EARTH.y, EARTH.r - 170, EARTH.x, EARTH.y, EARTH.r);
  g.addColorStop(0, '#050a22'); g.addColorStop(0.7, '#0d2148'); g.addColorStop(1, '#3a6fb0');
  c.fillStyle = g;
  c.fill();
  c.clip();
  bank(c, NIGHT, -200, 540, 620, 130, 0.55);
  bank(c, NIGHT, -80, 610, 480, 120, 0.45);
  for (let i = 0; i < 900; i++) { // cities, strung along their coasts
    const n = Math.floor(i / 45), a = hash(n + 3) * 6, k = (i % 45) / 45;
    const [x, y] = [hash(n) * SW + Math.cos(a) * k * 170 + (hash(i) - 0.5) * 24, 590 + hash(n + 9) * 130 + Math.sin(a * 3 + k * 5) * 16 + (hash(i + 7) - 0.5) * 11];
    c.fillStyle = hash(i + 5) > 0.3 ? '#ffc56e' : '#fff3d0';
    c.globalAlpha = 0.35 + hash(i + 2) * 0.65;
    c.fillRect(x, y, 1.7, 1.3);
    if (i % 45 === 20) glow(c, AMBER, x, y, 42, 0.45);
  }
  c.restore();
  c.globalAlpha = 1;
  for (const [w, s] of [[26, 'rgba(90,170,255,0.12)'], [13, 'rgba(120,200,255,0.24)'], [5, 'rgba(255,190,220,0.6)'], [1.8, '#ffffff']] as const) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(EARTH.x, EARTH.y, EARTH.r + 1, 0, TAU); c.stroke(); }
  grain(c, 0.2);
});
/** One half of the theatre's curtain, gathered in folds. */
const DRAPE = once(() => {
  const [cv, c] = canvas(700, 720);
  for (let x = 0; x < 700; x++) {
    const f = Math.sin(x * 0.115 + Math.sin(x * 0.021) * 2.4), l = clamp(0.42 + f * 0.36 + 0.16 * Math.sin(x * 0.43));
    c.fillStyle = `rgb(${36 + l * 172},${4 + l * 22},${14 + l * 30})`;
    c.fillRect(x, 0, 1, 690 + f * 7);
    c.fillStyle = `rgb(${110 + l * 145},${70 + l * 130},${20 + l * 70})`; // gold hem
    c.fillRect(x, 640 + f * 6, 1, 13);
    c.fillRect(x, 664 + f * 7, 1, x % 5 < 3 ? 27 : 12);
  }
  const g = c.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, 'rgba(6,0,8,0.8)'); g.addColorStop(0.4, 'rgba(6,0,8,0.12)'); g.addColorStop(1, 'rgba(6,0,8,0.45)');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = g;
  c.fillRect(0, 0, 700, 720);
  return cv;
});
const THEATRE = picture(['#0a0616', '#1b1038', '#33205a', '#4a2f66'], (c) => {
  // The painted scenery: a paper night over paper hills.
  glow(c, GOLD, 640, 250, 420, 0.5);
  c.fillStyle = '#f3dc9a';
  c.beginPath();
  c.arc(640, 236, 104, 0, TAU);
  c.fill();
  c.fillStyle = '#2a1a4c';
  c.beginPath();
  c.arc(690, 206, 92, 0, TAU);
  c.fill();
  for (let i = 0; i < 26; i++) { const [x, y] = [190 + hash(i) * 900, 80 + hash(i + 40) * 290]; c.strokeStyle = 'rgba(243,220,154,0.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke(); twinkle(c, x, y, 8 + hash(i + 9) * 13, 0, '#f3dc9a'); }
  for (const [y, h, s, e] of [[440, 60, '#2b3a6b', '#7f8fd0'], [500, 74, '#1f4a55', '#63b0a4'], [566, 60, '#163a35', '#4e9a7c']] as const) {
    c.fillStyle = s; c.strokeStyle = e; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-10, 720);
    for (let x = -10; x <= 1300; x += 10) c.lineTo(x, y + Math.sin(x * 0.012 + y) * h * 0.5 - Math.abs(Math.sin(x * 0.031 + y)) * h * 0.4);
    c.lineTo(1300, 720);
    c.fill();
    c.stroke();
  }
  // Boards running away from the lights.
  const g = c.createLinearGradient(0, 590, 0, 720);
  g.addColorStop(0, '#5a3420'); g.addColorStop(1, '#2a150e');
  c.fillStyle = g;
  c.fillRect(0, 594, SW, 126);
  c.strokeStyle = 'rgba(12,4,6,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = -22; i <= 22; i++) { c.moveTo(640 + i * 34, 594); c.lineTo(640 + i * 78, 720); }
  c.stroke();
  grain(c, 0.35);
});
const CHANDELIER = once(() => {
  const [cv, c] = canvas(260, 260);
  glow(c, GOLD, 130, 150, 128, 0.85);
  c.strokeStyle = '#c9923c';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(130, 0); c.lineTo(130, 150);
  for (const w of [104, 62]) { c.moveTo(130 - w, 142 - w * 0.2); c.quadraticCurveTo(130, 224 - w * 0.5, 130 + w, 142 - w * 0.2); }
  c.stroke();
  for (const w of [-104, -62, -24, 24, 62, 104]) {
    const y = 142 - Math.abs(w) * 0.2;
    c.fillStyle = '#fff6dc';
    c.fillRect(126 + w, y - 16, 8, 16);
    flame(c, 130 + w, y - 22, 5, -Math.PI / 2, w, ELEMENT.ace, 2.4);
    for (let k = 0; k < 4; k++) twinkle(c, 130 + w, y + 10 + k * 11, 6 - k, 0, k % 2 ? '#ffffff' : '#ffe6a0');
  }
  return cv;
});

/** A burning star: a boiling surface, white hot in the middle. */
const SUN = once(() => {
  const w = 256, d = field(w, w, 8, 1, true);
  return texture(w, w, (x, y) => {
    const r = Math.hypot(x - 128, y - 128) / 126;
    const heat = clamp(1.25 - r * 0.95 + (d[y * w + x] - 0.35) * 0.9);
    return [255, 70 + heat * 185, 10 + heat ** 3 * 215, clamp((1 - r) * 14) * 255];
  });
});
/** The same, made of other people's light. */
const STAR = once(() => {
  const w = 256, d = field(w, w, 7, 1, true);
  return texture(w, w, (x, y) => {
    const r = Math.hypot(x - 128, y - 128) / 126;
    const heat = clamp(1.45 - r * 1.15 + (d[y * w + x] - 0.35) * 0.9);
    return [255, 60 + heat * 195, 170 - Math.sin(heat * Math.PI) * 60 + heat ** 3 * 85, clamp((1 - r) * 14) * 255];
  });
});
const MOON = once(() => {
  const w = 320, seas = field(w, w, 4, 1), rough = field(w, w, 16, 1, true);
  return texture(w, w, (x, y) => {
    const [dx, dy] = [(x - 160) / 156, (y - 160) / 156], r = Math.hypot(dx, dy);
    const round = Math.sqrt(Math.max(0, 1 - r * r));
    const l = clamp(0.5 + round * 0.5 + (seas[y * w + x] - 0.5) * 1.5 - rough[y * w + x] * 0.32 + 0.1);
    return [118 + l * 132, 134 + l * 118, 170 + l * 84, clamp((1 - r) * 60) * 255];
  });
});

interface World { still: () => HTMLCanvasElement; parts: (() => unknown)[]; tint: string; live: (c: Ctx, hw: number, u: Ult, time: number, low: boolean) => void }
const WORLDS: Record<string, World> = {
  ace: {
    still: INFERNO, parts: [SMOKE, SUN], tint: '30,4,2',
    live: (c, hw, { fr }, time, low) => {
      if (!low) {
        // Rays wheel around behind the sun.
        c.fillStyle = 'rgba(255,214,110,0.13)';
        c.beginPath();
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + time * 0.004; c.moveTo(0, 440); c.lineTo(Math.cos(a) * 1100, 440 + Math.sin(a) * 1100); c.lineTo(Math.cos(a + 0.24) * 1100, 440 + Math.sin(a + 0.24) * 1100); }
        c.fill();
      }
      for (let i = 0; i < (low ? 6 : 13); i++) flame(c, -hw + ((i + 0.5) * 2 * hw) / (low ? 6 : 13), 745, (low ? 110 : 70) + 24 * hash(i), -Math.PI / 2, time * 0.4 + i * 3, ELEMENT.ace, 2.1);
      for (let i = 0; i < (low ? 20 : 60); i++) {
        const [x, y, r] = [hash(i) * 2 * hw - hw + Math.sin(time * 0.05 + i) * 24, 740 - ((time * (2 + hash(i + 3) * 5) + hash(i + 5) * 800) % 800), 2 + hash(i + 8) * 4];
        c.fillStyle = ELEMENT.ace[1 + (i % 2)];
        c.fillRect(x, y, r, r);
      }
      if (fr > 56) glow(c, FIRE, 0, 700, hw, 0.5);
    },
  },
  brick: {
    still: CANYON, parts: [DUST, () => BOULDERS.forEach((b) => b())], tint: '18,8,26',
    live: (c, hw, _, time, low) => {
      // Stones float up out of the ground, pulled by something above.
      for (let i = 0; i < (low ? 7 : 18); i++) {
        const [x, y, r] = [hash(i + 2) * 2 * hw - hw, 780 - ((time * (0.8 + hash(i) * 1.8) + hash(i + 5) * 900) % 900), 9 + hash(i + 8) ** 2 * 44];
        boulder(c, i, x, y, r, time * 0.01 * (hash(i + 4) - 0.5) * 4);
      }
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.012 + i / 3) % 1;
        c.globalAlpha = Math.sin(t * Math.PI) * 0.5;
        c.strokeStyle = GRAVITY[1];
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(0, 250, 620 * (1 - t) + 20, 190 * (1 - t) + 8, 0, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
  },
  zip: {
    still: MIDNIGHT, parts: [NIGHT, MOON], tint: '2,3,14',
    live: (c, hw, { fr, blast, age }, time, low) => {
      // The moon. The last cut goes through it as well.
      const split = out(age / 34);
      for (const side of [-1, 1]) {
        c.save();
        c.translate(side * split * 34, 282 + side * split * 30);
        c.rotate(-0.5);
        c.beginPath();
        c.rect(-300, side < 0 ? -300 : 0, 600, 300);
        c.clip();
        c.rotate(0.5);
        c.drawImage(MOON(), -200, -200, 400, 400);
        c.restore();
      }
      if (split > 0) { c.save(); c.translate(0, 282); c.rotate(-0.5); c.globalAlpha = 1 - split; c.fillStyle = '#ffffff'; c.fillRect(-hw * 1.6, -5, hw * 3.2, 10); c.restore(); }
      for (const [y, h, sp, a] of [[210, 150, 0.5, 0.75], [400, 170, 0.9, 0.85]]) {
        c.globalAlpha = a;
        for (let x = -hw - ((time * sp) % 640); x < hw; x += 640) c.drawImage(NIGHT(), x, y, 641, h);
      }
      c.globalAlpha = 1;
      // Leaves on the wind, which stops when he stops.
      const still = fr > 117 && fr < blast;
      const t = still ? 0 : time;
      for (let i = 0; i < (low ? 10 : 34); i++) {
        c.save();
        c.translate(((hash(i) * 2 * hw + t * (2 + hash(i + 3) * 3)) % (2 * hw)) - hw, (hash(i + 6) * 720 + t * (0.7 + hash(i + 2)) + Math.sin(t * 0.04 + i) * 20) % 720);
        c.rotate(t * 0.05 + i);
        c.fillStyle = i % 3 ? '#0c1330' : ELEMENT.zip[1];
        c.fillRect(-7, -2.5 * Math.abs(Math.sin(t * 0.07 + i)) - 0.6, 14, 5 * Math.abs(Math.sin(t * 0.07 + i)) + 1.2);
        c.restore();
      }
    },
  },
  volt: {
    still: TEMPEST, parts: [STORM, () => { SCALES(); HEAD(); FORKS.forEach((k) => k()); }], tint: '3,6,26',
    live: (c, hw, { fr }, time, low) => {
      const flicker = hash(Math.floor(time / 4)) > 0.72 ? 1 : 0;
      if (flicker) glow(c, CYAN, (hash(Math.floor(time / 4) + 3) - 0.5) * hw * 1.6, 130, 420, 0.8);
      for (const [y, h, sp, w] of [[-70, 260, 3, 760], [40, 190, 5.5, 560]]) {
        c.globalAlpha = 0.95;
        for (let x = -hw - ((time * sp) % w); x < hw; x += w) c.drawImage(STORM(), x, y, w + 1, h);
      }
      c.globalAlpha = 1;
      const n = Math.floor(time / 9);
      if (!low && hash(n + 40) > 0.45) for (let i = 0; i < 2; i++) { const x = (hash(n + i) - 0.5) * hw * 1.8; fork(c, x, 110, x + (hash(n + 9 + i) - 0.5) * 240, 600, 5 * (1 - (time % 9) / 9) + 1, n * 7 + i); }
      if (!low) rain(c, hw, 720, time, 26, NEAR_RAIN);
      if (fr > 56) glow(c, CYAN, 0, 60, 520, 0.35);
    },
  },
};

WORLDS.comet = {
  still: ORBIT, parts: [STAR], tint: '10,4,30',
  live: (c, hw, { fr, age }, time, low) => {
    // Everybody down there gives a little of their light.
    const n = low ? 26 : 80;
    for (let i = 0; i < n; i++) {
      const k = (time * 0.008 * (0.7 + hash(i) * 0.7) + hash(i + 5)) % 1, x0 = (hash(i + 9) * 2 - 1) * hw, bend = k * k;
      const [x, y] = [x0 * (1 - bend), 690 - 610 * k ** 1.4], r = (1.5 + hash(i + 3) * 3.5) * (1 - k * 0.5);
      c.globalAlpha = Math.min(1, k * 6, (1 - k) * 4) * clamp((fr - 10) / 30);
      c.fillStyle = i % 3 ? ELEMENT.comet[1] : i % 2 ? '#ffffff' : ELEMENT.comet[0];
      c.fillRect(x, y, r, r * (2 + k * 7));
    }
    for (let i = 0; i < 3; i++) { // and stars fall
      const k = (time * 0.011 + i * 0.37) % 1, seed = Math.floor(time * 0.011 + i * 0.37) * 7 + i, x = (hash(seed) * 2 - 1) * hw + k * 340, y = 40 + hash(seed + 1) * 220 + k * 130;
      c.globalAlpha = Math.sin(k * Math.PI);
      c.fillStyle = '#ffffff';
      poly(c, [x, y - 2], [x + 4, y], [x - 110, y - 42]);
    }
    c.globalAlpha = 1;
    if (age >= 0) { // morning
      const k = out(age / 26);
      glow(c, GOLD, 0, 560, 900 * k, 1);
      glow(c, WHITE, 0, 556, 260 * k, 1);
    }
  },
};
WORLDS.twine = {
  still: THEATRE, parts: [DRAPE, CHANDELIER], tint: '14,4,18',
  live: (c, hw, { fr, age }, time, low) => {
    for (const x of [-396, 396]) { c.save(); c.translate(x, 34); c.rotate(Math.sin(time * 0.02 + x) * 0.05); c.drawImage(CHANDELIER(), -110, 0, 220, 220); c.restore(); }
    // Spotlights look for the performers.
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const x0 = (i - 1.5) * hw * 0.5, x1 = Math.sin(time * 0.021 + i * 1.9) * hw * 0.42 * (fr > 56 ? 0.45 : 1);
      const g = c.createLinearGradient(x0, 0, x1, 660);
      g.addColorStop(0, 'rgba(255,246,206,0.4)'); g.addColorStop(1, i % 2 ? 'rgba(120,255,180,0.07)' : 'rgba(255,230,170,0.09)');
      c.fillStyle = g;
      poly(c, [x0 - 9, -4], [x0 + 9, -4], [x1 + 116, 660], [x1 - 116, 660]);
      c.beginPath();
      c.ellipse(x1, 660, 116, 20, 0, 0, TAU);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    // The curtain goes up as the name disappears.
    const open = out((fr - 26) / 34), wide = hw * 1.12;
    for (const side of [-1, 1]) { c.save(); c.scale(side, 1); c.drawImage(DRAPE(), hw - wide + wide * 0.78 * open + Math.sin(time * 0.03) * 3, -16, wide, 748); c.restore(); }
    c.drawImage(DRAPE(), 0, 420, 700, 300, -hw, -14, hw * 1.02, 118); // the pelmet
    c.save(); c.scale(-1, 1); c.drawImage(DRAPE(), 0, 420, 700, 300, -hw, -14, hw * 1.02, 118); c.restore();
    // The front row. None of them blink together.
    for (let i = 0; i < 15; i++) {
      const x = -hw + ((i + 0.5) / 15) * hw * 2, bob = Math.sin(time * 0.09 + i * 1.7) * (age >= 0 ? 9 : 2);
      c.fillStyle = '#07030c';
      c.beginPath();
      c.arc(x, 690 + bob, 27, 0, TAU);
      c.rect(x - 34, 706 + bob, 68, 50);
      c.fill();
      if (hash(i + Math.floor(time / 50 + i * 0.37)) > 0.2) for (const d of [-9, 9]) { c.fillStyle = ELEMENT.twine[1]; c.fillRect(x + d - 3, 684 + bob, 6, 4); }
    }
    if (age >= 0) for (let i = 0; i < (low ? 26 : 80); i++) { // roses for the maestro
      const y = -30 + ((age * (3 + hash(i) * 4) + hash(i + 5) * 500) % 800), x = (hash(i + 2) * 2 - 1) * hw + Math.sin(age * 0.06 + i) * 26;
      c.save();
      c.translate(x, y);
      c.rotate(age * 0.07 + i);
      c.fillStyle = i % 3 ? '#e0243f' : i % 2 ? '#ffd9df' : ELEMENT.twine[1];
      c.fillRect(-6, -3 * Math.abs(Math.sin(age * 0.09 + i)) - 1, 12, 6 * Math.abs(Math.sin(age * 0.09 + i)) + 2);
      c.restore();
    }
  },
};

WORLDS.kj = {
  still: PINK_SPACE, parts: [FIST_SPRITE, ...CUTSCENE_PARTS], tint: '26,2,16',
  live: (c, hw, { fr, mv }, time, low) => {
    // Nothing moves until he does. Then all of it does.
    const go = mv.grab ? clamp((fr - 48) / 6) : 1, seed = Math.floor(fr / 3);
    for (let i = 0; i < (low ? 14 : 34) * go; i++) {
      const l = 260 + hash(i) * 700, y = 720 * hash(i + 8), x = hw - ((time * (60 + hash(i + 3) * 60) + hash(i + 5) * 4000) % (2 * hw + l));
      c.globalAlpha = 0.2 + hash(i + 1) * 0.6;
      c.fillStyle = i % 3 ? '#ffffff' : '#ffb3d6';
      c.fillRect(x, y, l, 1 + hash(i + 2) ** 3 * 8);
    }
    c.globalAlpha = 1;
    if (fr > 26 && !low) for (let i = 0; i < 2; i++) flare(c, (hash(seed + i * 7) - 0.5) * hw * 1.8, 720 * hash(seed + i * 5), 5 + 9 * hash(seed + i));
  },
};

const FAR = once(() => canvas(1, 1));
/** Fills the screen behind the stage. It is drawn 720 high whatever the screen: being far away, it may be a little soft. */
export function drawWorld(screen: Ctx, W: number, H: number, u: Ult, time: number, low: boolean) {
  const { still, live } = WORLDS[u.id];
  const [cv, c] = FAR();
  const wide = Math.round((W / H) * SH), cover = Math.max(1, wide / SW);
  if (cv.width !== wide || cv.height !== SH) { cv.width = wide; cv.height = SH; }
  c.setTransform(1, 0, 0, 1, wide / 2, 0);
  c.globalAlpha = 1;
  c.drawImage(still(), (-SW / 2) * cover, SH - SH * cover, SW * cover, SH * cover);
  live(c, wide / 2, u, time, low);
  screen.globalAlpha = u.alpha;
  screen.drawImage(cv, 0, 0, W, H);
  screen.globalAlpha = 1;
}
/** The stage's own colors don't belong in the other world: this shades them. */
export const shade = (u: Ult) => `rgba(${WORLDS[u.id].tint},${0.55 * u.alpha})`;

// ---------- stone ----------

const BOULDERS = [0, 1, 2].map((seed) => once(() => {
  const w = 192, d = field(w, w, 8, 1), crack = field(w, w, 6, 1, true);
  const bump = (x: number, y: number) => d[(((y + seed * 40) % w) + w) % w * w + ((x + seed * 71) % w + w) % w];
  return texture(w, w, (x, y) => {
    const [dx, dy] = [(x - 96) / 90, (y - 96) / 90];
    const a = Math.atan2(dy, dx), n = 7;
    // A round thing with flat faces knocked off it.
    const face = Math.cos((((a + seed) % (TAU / n)) + TAU / n) % (TAU / n) - Math.PI / n);
    const r = (Math.hypot(dx, dy) * mix(1, face, 0.9)) / (0.88 + 0.12 * hash(Math.floor(((a + seed + TAU) % TAU) / (TAU / n)) + seed));
    if (r > 1) return [0, 0, 0, 0];
    const light = clamp(0.42 - dx * 0.34 - dy * 0.46 + (bump(x, y) - bump(x + 3, y + 4)) * 5 + (bump(x, y) - 0.5) * 0.7);
    const dark = (r > 0.93 ? 0.35 : 1) * (crack[y * w + x] < 0.13 ? 0.45 : 1);
    const rim = clamp((r - 0.72) * 3) * clamp(dx * 0.9 + dy * 0.6);
    return [(52 + light * 168) * dark + rim * 90, (34 + light * 118) * dark + rim * 40, (34 + light * 78) * dark + rim * 190, 255];
  });
}));
function boulder(c: Ctx, seed: number, x: number, y: number, r: number, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.drawImage(BOULDERS[Math.abs(seed) % 3](), -r * 1.07, -r * 1.07, r * 2.14, r * 2.14);
  c.restore();
}

type Pt = [number, number];
/** The giant's two hands over the move: [frame, left, right], measured from the middle of the giant's feet. */
const HANDS: [number, Pt, Pt][] = [
  [14, [-330, -40], [330, -40]], [50, [-300, -150], [300, -150]], [57, [-265, -205], [265, -205]], [84, [-285, -215], [285, -215]],
  [90, [-52, -125], [52, -125]], [95, [-56, -125], [56, -125]], [101, [-240, -190], [290, -360]], [106, [-255, -180], [6, -118]], [111, [-255, -180], [10, -118]],
  [121, [-70, -500], [70, -500]], [125, [-62, -510], [62, -510]], [128, [-58, -40], [58, -40]], [170, [-62, -36], [62, -36]],
];
const GIANT_X = 170;
function hands(fr: number): [Pt, Pt] {
  const i = Math.max(0, Math.min(HANDS.length - 2, HANDS.findIndex((h) => h[0] > fr) - 1));
  const [a, b] = [HANDS[i], HANDS[i + 1]];
  const t = clamp((fr - a[0]) / (b[0] - a[0]));
  const k = [90, 106, 128].includes(b[0]) ? t ** 3 : t * t * (3 - 2 * t); // blows speed up until they land
  return [[mix(a[1][0], b[1][0], k), mix(a[1][1], b[1][1], k)], [mix(a[2][0], b[2][0], k), mix(a[2][1], b[2][1], k)]];
}
function giant(c: Ctx, u: Ult, time: number, front: boolean) {
  const { fr, age } = u;
  if (fr < 14) return;
  const sunk = (1 - out((fr - 14) / 36)) * 640 + clamp((age - 28) / 18) ** 2 * 640;
  const near = fr > 85 && fr < 160; // the fists come out in front of the stage
  const sway = Math.sin(time * 0.05) * 5;
  const pair = hands(fr);
  c.save();
  c.translate(GIANT_X, sunk);
  if (!front) {
    glow(c, VIOLET, 0, -230, 520, 0.9);
    for (const [x, y, r, s] of [[-70, -40, 105, 0], [75, -40, 105, 1], [0, -130, 135, 2], [-100, -215, 98, 1], [100, -212, 98, 0], [0, -262, 108, 2], [-168, -296, 80, 2], [168, -296, 80, 1], [0, -338, 50, 0]]) boulder(c, s, x + sway * (y / -300), y, r, s * 2 + x * 0.01);
    // A heart of gravity between the stones.
    const beat = 1 + 0.12 * Math.sin(time * 0.3);
    glow(c, VIOLET, 0, -226, 120 * beat, 1);
    glow(c, WHITE, 0, -226, 46 * beat, 0.9);
    c.strokeStyle = GRAVITY[1];
    c.lineCap = 'round';
    c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; c.moveTo(Math.cos(a) * 30, -226 + Math.sin(a) * 30); c.lineTo(Math.cos(a + 0.25) * 66, -226 + Math.sin(a + 0.25) * 62); c.lineTo(Math.cos(a + 0.1) * 104, -226 + Math.sin(a + 0.1) * 92); }
    c.stroke();
    // Head: a heavy brow over two burning eyes, looking down at whoever it holds.
    const nod = fr > 121 ? 10 : 0;
    boulder(c, 1, sway, -398 + nod, 66, 0.2);
    boulder(c, 0, sway, -362 + nod, 44, 1.4);
    for (const side of [-1, 1]) {
      c.fillStyle = '#ffffff';
      poly(c, [sway + side * 10, -392 + nod], [sway + side * 40, -404 + nod], [sway + side * 36, -388 + nod], [sway + side * 14, -382 + nod]);
      glow(c, VIOLET, sway + side * 25, -392 + nod, 40, 1);
      boulder(c, 2, sway + side * 27, -416 + nod, 27, side * 0.3);
    }
  }
  if (front === near || (!front && near)) {
    pair.forEach(([hx, hy], i) => {
      const side = i ? 1 : -1;
      const [sx, sy] = [side * 168 + sway, -296];
      const len = Math.hypot(hx - sx, hy - sy) || 1;
      const reach = 200;
      const bend = Math.sqrt(Math.max(0, reach * reach - (len / 2) ** 2));
      const [ex, ey] = [(sx + hx) / 2 + side * Math.abs((hy - sy) / len) * bend, (sy + hy) / 2 + (Math.abs(hx - sx) / len) * bend * (hy < sy ? -0.4 : 0.6)];
      if (!front) for (const [t, r] of [[0.3, 58], [0.68, 52]]) boulder(c, i + 1, mix(sx, ex, t), mix(sy, ey, t), r, t * 3 + i);
      if (front !== near) return;
      boulder(c, i, ex, ey, 54, i);
      for (const [t, r] of [[0.36, 52], [0.7, 60]]) boulder(c, i + 2, mix(ex, hx, t), mix(ey, hy, t), r, t * 4 + i);
      glow(c, VIOLET, hx, hy, 130, 0.7);
      boulder(c, i + 1, hx, hy, 78, i * 2);
      for (let k = 0; k < 4; k++) boulder(c, k, hx - side * 52, hy - 42 + k * 28, 25, k + i); // knuckles
    });
  }
  c.restore();
}
const colossus = (c: Ctx, u: Ult, time: number, front: boolean) => {
  const { fr, f, blast, age } = u;
  giant(c, u, time, front);
  if (!front || fr < 40) return;
  if (fr < 90) {
    // Everything falls toward a point between its hands.
    const k = clamp((fr - 40) / 16);
    glow(c, VIOLET, GIANT_X, -140, 200 * k, 0.9);
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.03 + i / 5) % 1;
      c.globalAlpha = k * Math.sin(t * Math.PI);
      c.strokeStyle = GRAVITY[i % 3];
      c.lineWidth = 2 + t * 5;
      c.beginPath();
      c.ellipse(GIANT_X, -140, 340 * (1 - t), 180 * (1 - t), time * 0.02 + i, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + time * 0.07, d = (90 + 40 * Math.sin(i * 2 + time * 0.05)) * (1.6 - 0.6 * k); boulder(c, i, GIANT_X + Math.cos(a) * d * 1.3, -140 + Math.sin(a) * d * 0.7, 9 + (i % 4) * 4, a * 2); }
  }
  for (const [at, y, r] of [[90, -122, 230], [106, -118, 250], [blast, -20, 460]]) {
    const t = at === blast ? age / 26 : (fr - at) / 16;
    if (t < 0 || t > 1) continue;
    c.globalAlpha = 1 - t;
    for (const [col, w] of [[GRAVITY[1], 16], ['#ffffff', 6]] as const) { c.strokeStyle = col; c.lineWidth = w * (1 - t); c.beginPath(); c.ellipse(GIANT_X, y, r * out(t), r * out(t) * (at === blast ? 0.22 : 0.8), 0, 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  }
  if (fr >= blast && f.grounded) for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1, far = i >> 1;
    spike(c, GIANT_X + side * (96 + far * 44), 0, 52 - far * 7, (150 - far * 28) * out((age - far * 2) / 5) * clamp((46 - age) / 12), side * 0.7, i);
  }
};

// ---------- fire ----------

/** A burning wing lying along +x, its feathers trailing toward +y. */
function wing(c: Ctx, len: number, time: number) {
  ELEMENT.ace.forEach((col, i) => {
    const k = [1, 0.8, 0.52][i], L = len * k;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-8, 4);
    c.quadraticCurveTo(L * 0.42, -L * 0.3, L, -L * 0.05);
    for (let j = 0; j < 9; j++) {
      const t = 1 - j / 9;
      const hang = L * (0.2 + 0.36 * Math.sin((1 - t) * 2.3 + 0.35)) * (1 + 0.14 * Math.sin(time * 0.7 + j * 1.9 + i));
      c.quadraticCurveTo(L * t * 0.97, hang * 0.55, L * (t - 0.09) - L * 0.05, hang);
      c.lineTo(L * (t - 0.1), hang * 0.42);
    }
    c.closePath();
    c.fill();
  });
}
function firebird(c: Ctx, u: Ult, time: number) {
  const { fr, mv } = u;
  const [x, y] = flown(mv, fr);
  const at = (k: number): Pt => { const [px, py] = flown(mv, Math.max(56, fr - k)); return [px - x, py - y - 44]; };
  // What he has already flown through still burns.
  for (let k = 26; k > 0; k -= 2) { const [px, py] = at(k); if (k % 6 === 2) glow(c, FIRE, px, py, 120 * (1 - k / 32), 0.8); flame(c, px, py, 46 * (1 - k / 30), -Math.PI / 2, time + k * 3, ELEMENT.ace, 1.8); }
  const [bx, by] = at(2.5);
  const dir = Math.atan2(-44 - by, -bx || 0.01);
  c.save();
  c.translate(0, -44);
  glow(c, AMBER, 0, 0, 240, 0.95);
  c.rotate(dir);
  if (Math.cos(dir) < 0) c.scale(1, -1); // belly down
  const flap = Math.sin(fr * 0.42);
  c.lineCap = 'round';
  ELEMENT.ace.forEach((col, j) => { // tail feathers: long, and widest near the end like a peacock's
    c.fillStyle = col;
    c.beginPath();
    for (let i = -2; i <= 2; i++) {
      const w = [17, 11, 5][j], k = [1, 0.9, 0.78][j], sway = Math.sin(time * 0.3 + i);
      const [tx, ty] = [(-290 + Math.abs(i) * 34) * k, (i * 44 + 26 * sway) * k];
      c.moveTo(-40, i * 5 - 3);
      c.bezierCurveTo(-120, i * 20 + 14 * sway, tx * 0.72, ty * 0.8 - w * 1.8, tx, ty);
      c.bezierCurveTo(tx * 0.72, ty * 0.8 + w * 1.8, -120, i * 20 + 14 * sway + w * 0.6, -40, i * 5 + 3);
    }
    c.fill();
  });
  for (const [side, a] of [[1, -1.05], [-1, -1.75]]) { c.save(); c.translate(side * 6, -14); c.rotate(a + flap * 0.62 * side - 0.25); if (side < 0) c.scale(1, -1); wing(c, side > 0 ? 232 : 250, time + side * 7); c.restore(); }
  ELEMENT.ace.forEach((col, i) => { // body, neck and head in one stroke of fire
    const k = [1, 0.74, 0.44][i];
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-74 * k, 6);
    c.bezierCurveTo(-30, -44 * k, 30, -40 * k, 66, -34 * k - 6);
    c.bezierCurveTo(84, -52 * k - 6, 112 * mix(1, k, 0.3), -40 * k - 4, 116 * mix(1, k, 0.35), -16);
    c.lineTo(146 * mix(1, k, 0.35), -6);
    c.lineTo(112 * mix(1, k, 0.3), 2);
    c.bezierCurveTo(84, 10 * k, 54, 40 * k, -10, 38 * k);
    c.closePath();
    c.fill();
  });
  for (let i = 0; i < 4; i++) flame(c, 78 - i * 13, -36 + i * 2, 11 - i, Math.PI + 0.5 - i * 0.12, time + i * 5, ELEMENT.ace, 4.4); // crest
  c.fillStyle = '#5a0a04';
  poly(c, [92, -26], [108, -20], [94, -17]);
  c.fillStyle = '#ffffff';
  c.fillRect(97, -22.5, 5, 3.5);
  c.restore();
}
const phoenix = (c: Ctx, u: Ult, time: number, front: boolean) => {
  const { fr, age } = u;
  if (fr > 56 && fr < 108) return front ? undefined : firebird(c, u, time);
  if (fr <= 56) {
    if (front) { for (let i = 0; i < 10; i++) { const a = i * 0.63 + time * 0.22, t = (time * 0.03 + i / 10) % 1; flame(c, Math.cos(a) * 70 * (1 - t * 0.6), -t * 130, 11 * (1 - t), -Math.PI / 2, time + i, ELEMENT.ace, 2.6); } return; }
    // The wings unfold behind him.
    const open = out((fr - 6) / 40);
    glow(c, AMBER, 0, -50, 190 * open, 0.9);
    for (const side of [-1, 1]) { c.save(); c.translate(side * 6, -52); c.scale(side, 1); c.rotate(mix(0.9, -0.62, open) + Math.sin(time * 0.3) * 0.07); wing(c, 30 + 120 * open, time); c.restore(); }
    return;
  }
  // He lands and becomes the sun.
  if (age < 0) { if (front) glow(c, WHITE, 0, -40, 60 + 40 * hash(fr), 1); return; }
  const r = 224 * out(age / 7), gone = clamp((age - 16) / 26);
  if (front || gone >= 1) return;
  c.globalAlpha = 1 - gone;
  glow(c, AMBER, 0, -40, r * 1.6, 1);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + age * 0.03; flame(c, Math.cos(a) * r * 0.86, -40 + Math.sin(a) * r * 0.86, 40 * (1 - gone * 0.5), a, time + i * 3, ELEMENT.ace, 3); }
  c.save();
  c.translate(0, -40);
  c.rotate(age * 0.02);
  c.drawImage(SUN(), -r, -r, r * 2, r * 2);
  c.restore();
  for (const k of [1.35, 1.9]) { const R = r * k * out(age / 14); c.drawImage(stamp('ring', ELEMENT.ace[2]), -R, -40 - R, R * 2, R * 2); }
  c.globalAlpha = 1;
};

// ---------- shadow ----------

const CUTS = Array.from({ length: 30 }, (_, i) => {
  const a = (i % 3) * 1.05 + hash(i + 70) * 0.9 - 0.4, off = (hash(i + 20) - 0.5) * 330;
  const [cx, cy] = [130 - Math.sin(a) * off, -80 + Math.cos(a) * off], len = 300 + hash(i + 5) * 120, dir = hash(i + 33) > 0.5 ? 1 : -1;
  return { at: 57 + Math.floor(i / 3) * 6 + (i % 3) * 2, a, x0: cx - Math.cos(a) * len * dir, y0: cy - Math.sin(a) * len * dir, x1: cx + Math.cos(a) * len * dir, y1: cy + Math.sin(a) * len * dir, dir };
});
const midnight = (c: Ctx, u: Ult, time: number, front: boolean) => {
  const { fr, f, blast, age: open } = u;
  const b = ROSTER[f.char].body;
  if (!front) {
    if (fr < 56) for (let i = 0; i < 7; i++) { // shadows rise around him like smoke
      const t = (time * 0.02 + i / 7) % 1;
      silhouette(c, b, DASH, Math.sin(i * 2.4 + time * 0.03) * 46 * t, -t * 46, i % 2 ? 1 : -1, i % 3 ? ELEMENT.zip[0] : ELEMENT.zip[1], (1 - t) * 0.5 * clamp(fr / 20));
    }
    return;
  }
  if (fr > 116 && fr < blast) { c.fillStyle = `rgba(1,2,10,${0.62 * clamp((fr - 116) / 6)})`; c.fillRect(-2400, -2400, 4800, 4800); }
  for (const q of CUTS) {
    const age = fr - q.at;
    if (age < 0 || open > 20) continue;
    const go = out((age + 1) / 4);
    const w = open >= 0 ? 34 * (1 - open / 20) ** 2 : age < 6 ? 15 - age * 2 : 2.4;
    const [x, y] = [mix(q.x0, q.x1, go), mix(q.y0, q.y1, go)];
    // A sliver, widest in the middle.
    const [nx, ny, mx, my] = [-Math.sin(q.a), Math.cos(q.a), (q.x0 + x) / 2, (q.y0 + y) / 2];
    for (const [col, k] of [[ELEMENT.zip[1], 1], ['#ffffff', 0.5]] as const) {
      c.globalAlpha = open >= 0 || age < 6 ? 1 : 0.75;
      c.fillStyle = col;
      poly(c, [q.x0, q.y0], [mx + nx * w * k, my + ny * w * k], [x, y], [mx - nx * w * k, my - ny * w * k]);
    }
    c.globalAlpha = 1;
    if (age < 5) for (let k = 2; k >= 0; k--) silhouette(c, b, DASH, mix(q.x0, x, 1 - k * 0.12), mix(q.y0, y, 1 - k * 0.12) + 34, Math.cos(q.a) * q.dir > 0 ? 1 : -1, k ? ELEMENT.zip[1] : ELEMENT.zip[0], k ? 0.35 : 0.95);
  }
  if (open >= 0 && open < 16) { glow(c, CYAN, 130, -80, 420 * out(open / 5), 1 - open / 16); glow(c, WHITE, 130, -80, 240 * out(open / 4), 1 - open / 16); }
};

// ---------- the dragon ----------

const FORKS = [0, 1, 2, 3].map((n) => once(() => {
  const [cv, c] = canvas(128, 768);
  bolt(c, 64, 6, 64, 762, 15, n * 31 + 5);
  return cv;
}));
/** Like bolt(), for the long ones: stamped from a few drawn ahead of time. */
function fork(c: Ctx, x0: number, y0: number, x1: number, y1: number, width: number, seed: number) {
  const len = Math.hypot(x1 - x0, y1 - y0), k = width / 15 + 0.35;
  c.save();
  c.translate(x0, y0);
  c.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2);
  if (seed % 2) c.scale(-1, 1);
  c.drawImage(FORKS[(seed >> 1) % 4](), -64 * k, 0, 128 * k, len);
  c.restore();
}

const COIL: Pt = [210, -110];
/** Its way: down out of the clouds, along the ground, around and around the people it caught, and up again. Even steps of 8. */
const ROUTE = (() => {
  const pts: Pt[] = [[-1150, -820], [-820, -560], [-520, -240], [-260, -70], [-90, -56], [60, -60], [210, -66], [340, -80]];
  for (let i = 1; i <= 30; i++) { const a = 0.35 - (i / 30) * TAU * 2.6 + Math.PI * 2; pts.push([COIL[0] + Math.cos(a) * (165 - i), COIL[1] + 56 - i * 6.6 + Math.sin(a) * 46]); }
  const [ex, ey] = pts[pts.length - 1];
  pts.push([ex + 30, ey - 160], [ex - 70, ey - 420], [ex + 40, ey - 760], [ex, ey - 1300], [ex, ey - 2200]);
  const even: { x: number; y: number; back: boolean }[] = [];
  let left = 0;
  const p = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  let [px, py] = pts[0];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 1; k <= 24; k++) {
    const t = k / 24, [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const at = (j: 0 | 1) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3);
    const [x, y] = [at(0), at(1)];
    left += Math.hypot(x - px, y - py);
    // The far side of each coil runs right to left behind them.
    while (left >= 8) { left -= 8; even.push({ x, y, back: i > 7 && i < 38 && x < px }); }
    [px, py] = [x, y];
  }
  return even;
})();
const nearest = (x: number, y: number) => ROUTE.reduce((best, q, i) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(ROUTE[best].x - x, ROUTE[best].y - y) ? i : best), 0);
/** Where along the route its head is, by frame. */
const PACE: [number, number][] = [[30, 0], [57, nearest(-90, -56)], [61, nearest(60, -60)], [65, nearest(210, -66)], [70, nearest(340, -80)], [112, ROUTE.length - 300], [130, ROUTE.length + 40]];
function headAt(fr: number) {
  const i = Math.max(0, Math.min(PACE.length - 2, PACE.findIndex((q) => q[0] > fr) - 1));
  return mix(PACE[i][1], PACE[i + 1][1], clamp((fr - PACE[i][0]) / (PACE[i + 1][0] - PACE[i][0])));
}
/** One ring of its body, lying along +x: shingled scales, a pale belly, a glowing seam. */
const SCALES = once(() => {
  const [cv, c] = canvas(120, 160);
  const g = c.createLinearGradient(0, 16, 0, 144);
  for (const [k, col] of [[0, '#c8f6ff'], [0.16, '#4f9dff'], [0.5, '#1b3fb8'], [0.78, '#13246e'], [0.8, '#a8dcff'], [1, '#3f63b8']] as const) g.addColorStop(k, col);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(60, 80, 56, 64, 0, 0, TAU);
  c.fill();
  c.save();
  c.clip();
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    c.fillStyle = `rgba(${y % 2 ? '10,24,90' : '20,50,160'},0.55)`;
    c.strokeStyle = 'rgba(150,226,255,0.6)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(x * 24 + (y % 2) * 12 - 6, 24 + y * 18, 13, -Math.PI / 2, Math.PI / 2);
    c.fill();
    c.stroke();
  }
  c.fillStyle = 'rgba(210,240,255,0.9)';
  for (let x = 0; x < 6; x++) c.fillRect(x * 22, 122, 18, 30);
  c.restore();
  c.fillStyle = '#e8fbff'; // fin
  poly(c, [30, 26], [18, 0], [84, 22]);
  c.fillStyle = '#6df0ff';
  poly(c, [38, 25], [28, 6], [76, 22]);
  return cv;
});
/** The head, looking along +x, mouth wide open. */
const HEAD = once(() => {
  const [cv, c] = canvas(420, 300);
  c.translate(150, 150);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const fill = (g: string[], y0: number, y1: number, ...pts: Pt[]) => {
    const l = c.createLinearGradient(0, y0, 0, y1);
    g.forEach((s, i) => l.addColorStop(i / (g.length - 1), s));
    c.fillStyle = l;
    c.strokeStyle = '#060d33';
    c.lineWidth = 5;
    poly(c, ...pts);
    c.stroke();
  };
  for (let i = 0; i < 9; i++) { // mane
    const a = Math.PI - 1.25 + i * 0.31, l = 92 + (i % 2) * 40;
    fill(['#e6fbff', '#58a8ff', '#1c3fae'], -90, 90, [-20 + Math.cos(a - 0.16) * 40, Math.sin(a - 0.16) * 46], [-20 + Math.cos(a) * l, Math.sin(a) * l], [-20 + Math.cos(a + 0.2) * 40, Math.sin(a + 0.2) * 46]);
  }
  for (const [dx, dy] of [[0, 0], [22, 8]]) { // antlers
    c.strokeStyle = '#060d33';
    for (const [w, col] of [[15, '#060d33'], [9, '#ffe9b0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.beginPath();
      c.moveTo(-6 + dx, -44 + dy); c.quadraticCurveTo(-46 + dx, -84 + dy, -112 + dx, -98 + dy);
      c.moveTo(-50 + dx, -80 + dy); c.lineTo(-62 + dx, -122 + dy);
      c.stroke();
    }
  }
  fill(['#2a56c8', '#0f1f66'], 10, 90, [-30, 30], [24, 26], [96, 62], [168, 60], [150, 82], [84, 92], [10, 76]); // jaw
  fill(['#c01e4a', '#5a0a2c'], 0, 70, [10, 24], [120, 10], [156, 58], [90, 62], [30, 44]); // mouth
  fill(['#d8f8ff', '#4f9dff', '#1b3fb8'], -66, 26, [-60, -6], [-34, -50], [22, -64], [70, -48], [128, -40], [172, -48], [196, -26], [190, 4], [120, 14], [60, 22], [0, 34], [-44, 30]); // skull and snout
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) { poly(c, [74 + i * 17, 14 - i * 1.5], [90 + i * 17, 13 - i * 1.5], [80 + i * 17, 34 + (i % 3) * 7 - i]); if (i < 5) poly(c, [92 + i * 15, 64], [104 + i * 15, 63], [100 + i * 15, 44 + (i % 2) * 6]); }
  c.strokeStyle = 'rgba(214,246,255,0.75)';
  c.lineWidth = 3;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-26 + i * 24, -22 + (i % 2) * 12, 12, -1.4, 1.2); c.stroke(); }
  fill(['#7fc4ff', '#2450c0'], -60, -20, [30, -56], [86, -52], [76, -34], [48, -30]); // brow
  c.shadowColor = '#fff6a0';
  c.shadowBlur = 24;
  c.fillStyle = '#fffbe0';
  poly(c, [44, -34], [80, -36], [66, -22]);
  c.shadowBlur = 0;
  c.fillStyle = '#081040';
  c.fillRect(63, -35, 4, 12);
  c.beginPath();
  c.arc(176, -30, 5, 0, TAU);
  c.fill();
  return cv;
});
const RINGS = 62;
function dragon(c: Ctx, u: Ult, time: number, front: boolean) {
  const head = headAt(u.fr);
  const size = (i: number) => 44 * (i < 4 ? 0.8 + i * 0.05 : 1) * Math.min(1, (RINGS - i) / 26);
  for (let i = RINGS - 1; i >= 0; i--) {
    const at = Math.round(head - i * 3.1 - 5), q = ROUTE[at], n = ROUTE[at + 3];
    if (!q || !n || q.back === front) continue;
    const r = size(i);
    c.save();
    c.translate(q.x, q.y + Math.sin(i * 0.4 - time * 0.3) * 5);
    if (i % 5 === 0) glow(c, CYAN, 0, 0, r * 2.6, 0.55);
    c.rotate(Math.atan2(n.y - q.y, n.x - q.x));
    if (n.x < q.x) c.scale(1, -1);
    c.drawImage(SCALES(), -r * 0.75, -r * 1.02, r * 1.5, r * 2);
    c.restore();
  }
  const i = Math.max(0, Math.round(head)), q = ROUTE[Math.min(i, ROUTE.length - 5)], n = ROUTE[Math.min(i + 4, ROUTE.length - 1)];
  if (i >= ROUTE.length - 5 || u.fr < 30 || q.back === front) return;
  c.save();
  c.translate(q.x, q.y);
  glow(c, CYAN, 0, 0, 190, 0.9);
  c.rotate(Math.atan2(n.y - q.y, n.x - q.x));
  if (n.x < q.x) c.scale(1, -1);
  c.drawImage(HEAD(), -108, -108, 302, 216);
  for (const side of [-1, 1]) for (const [w, col] of [[6, ELEMENT.volt[0]], [2.5, '#ffffff']] as const) { // whiskers
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(122, 2);
    c.bezierCurveTo(90, side * 70, 0, side * 60 + 20 * Math.sin(time * 0.3), -110, side * 90 + 30 * Math.sin(time * 0.25 + side));
    c.stroke();
  }
  c.restore();
}
const storm = (c: Ctx, u: Ult, time: number, front: boolean) => {
  const { fr, blast, age } = u;
  const seed = Math.floor(time / 2) * 23;
  if (fr < 58) {
    // He calls it down.
    if (front) { fork(c, 14, -90, 30 + (hash(seed) - 0.5) * 60, -760, 3 + 9 * clamp(fr / 50), seed); glow(c, CYAN, 14, -92, 40 + 60 * clamp(fr / 50), 1); } else glow(c, CYAN, 0, -40, 150, 0.8);
  }
  dragon(c, u, time, front);
  if (!front) return;
  if (fr > 72 && fr < blast) for (let i = 0; i < 4; i++) { const a = hash(seed + i) * TAU, b = a + 2 + hash(seed + i + 9); fork(c, COIL[0] + Math.cos(a) * 130, COIL[1] + Math.sin(a) * 90, COIL[0] + Math.cos(b) * 130, COIL[1] + Math.sin(b) * 90, 6, seed + i); }
  if (fr > 112 && fr < blast) { const k = (fr - 112) / 14; c.globalAlpha = k; c.fillStyle = 'rgba(200,244,255,0.5)'; c.fillRect(COIL[0] - 90 * (1 - k) - 3, -1400, 180 * (1 - k) + 6, 1400); c.globalAlpha = 1; }
  // The sky comes down.
  if (age < 0 || age > 34) return;
  const k = age < 18 ? 1 : 1 - (age - 18) / 16, w = 118 * k * (0.9 + 0.2 * hash(seed));
  glow(c, CYAN, COIL[0], -60, 520 * k, 1);
  for (const [col, m] of [['rgba(47,123,255,0.55)', 1.5], [ELEMENT.volt[1], 1], ['#ffffff', 0.62]] as const) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 16; i++) c.lineTo(COIL[0] - w * m * (0.75 + 0.4 * hash(seed + i)), -1500 + i * 94); for (let i = 16; i >= 0; i--) c.lineTo(COIL[0] + w * m * (0.75 + 0.4 * hash(seed + i + 40)), -1500 + i * 94); c.fill(); }
  for (let i = 0; i < 7; i++) fork(c, COIL[0] + (hash(seed + i) - 0.5) * 120, -1100 + i * 40, COIL[0] + (i - 3) * 120, -4, 13 * k + 1, seed + i);
  for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1; fork(c, COIL[0], -8, COIL[0] + d * (140 + i * 46) * out(age / 6), -8 - hash(seed + i) * 40, 9 * k + 1, seed + i * 3); }
};

// ---------- the star ----------

const LAND: Pt = [165, 196]; // where it comes down, from the height he throws it at
const newStar = (c: Ctx, u: Ult, time: number, front: boolean) => {
  const { fr, blast, age } = u;
  if (fr <= 58) {
    if (front) return;
    const k = clamp(fr / 46);
    glow(c, PINK, 0, -40, 70 + 110 * k, 0.9);
    for (let i = 0; i < 9; i++) { const t = (time * 0.03 + i / 9) % 1, a = i * 0.7 + time * 0.12; flame(c, Math.cos(a) * 58 * (1 - t * 0.5), -t * 150, 12 * (1 - t) * k, -Math.PI / 2, time + i, ELEMENT.comet, 3); }
    return;
  }
  if (age < 0) {
    const full = clamp((fr - 58) / 58), go = clamp((fr - blast + 9) / 9) ** 1.6;
    const r = 14 + 128 * full ** 0.8 + Math.sin(time * 0.5) * 3, [x, y] = [mix(0, LAND[0], go), mix(-104 - r, LAND[1] - r * 0.4, go)];
    if (front === !go) return; // over his head behind him, then in front of everyone
    glow(c, PINK, x, y, r * 3, 1);
    // Light comes in from every side, on long curves.
    if (!go) for (let i = 0; i < 46; i++) {
      const t = 1 - ((time * 0.021 * (0.7 + hash(i) * 0.6) + hash(i + 4)) % 1), a = hash(i + 8) * TAU + t * 0.9, d = r * 0.8 + t * t * 900, w = 2 + 5 * (1 - t);
      const b = a + 0.05 + t * 0.05, e = d + 30 + t * 110;
      c.fillStyle = ELEMENT.comet[i % 3];
      c.globalAlpha = Math.min(1, (1 - t) * 3);
      poly(c, [x + Math.cos(a) * d - w / 2, y + Math.sin(a) * d], [x + Math.cos(a) * d + w / 2, y + Math.sin(a) * d], [x + Math.cos(b) * e, y + Math.sin(b) * e]);
    }
    else for (let i = -1; i <= 1; i++) flame(c, x + i * r * 0.5, y - r * 0.2, r * (0.8 - Math.abs(i) * 0.24), Math.atan2(-300 - r, -LAND[0]), time + i * 9, ELEMENT.comet, 4.4);
    c.globalAlpha = 1;
    for (let i = 0; i < 12; i++) flame(c, x + Math.cos(i * 0.524 + time * 0.03) * r * 0.86, y + Math.sin(i * 0.524 + time * 0.03) * r * 0.86, r * 0.24, i * 0.524 + time * 0.03, time + i * 5, ELEMENT.comet, 2.6);
    c.save();
    c.translate(x, y);
    c.rotate(time * 0.02);
    c.drawImage(STAR(), -r, -r, r * 2, r * 2);
    c.restore();
    twinkle(c, x, y, r * 2.1, time * 0.01, 'rgba(255,255,255,0.75)');
    return;
  }
  const gone = clamp((age - 22) / 26), r = 300 * out(age / 9), [x, y] = [LAND[0], u.oy - u.f.y];
  if (front || gone >= 1) return;
  c.globalAlpha = 1 - gone;
  const w = 190 * out(age / 6) * (1 - gone * 0.7); // a pillar up to where it came from
  for (const [col, k] of [[ELEMENT.comet[0], 1], [ELEMENT.comet[1], 0.72], ['#ffffff', 0.42]] as const) { c.fillStyle = col; poly(c, [x - w * k, y], [x - w * k * 0.6, -1700], [x + w * k * 0.6, -1700], [x + w * k, y]); }
  glow(c, PINK, x, y - 40, r * 2, 1);
  for (let i = 0; i < 15; i++) { const a = -Math.PI + (i / 14) * Math.PI; flame(c, x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84, 52 * (1 - gone * 0.5), a, time + i * 3, ELEMENT.comet, 3); }
  c.save();
  c.beginPath();
  c.rect(x - r, y - r, r * 2, r);
  c.clip();
  c.translate(x, y);
  c.rotate(age * 0.015);
  c.drawImage(STAR(), -r, -r, r * 2, r * 2);
  c.restore();
  for (const [i, k] of [1.3, 1.9, 2.6].entries()) { const R = r * k * out(age / 16); c.drawImage(stamp('ring', ELEMENT.comet[2 - i]), x - R, y - R * 0.4, R * 2, R * 0.8); }
  twinkle(c, x, y - 60, 620 * out(age / 7) * (1 - gone), 0, '#ffffff');
  c.globalAlpha = 1;
};

// ---------- the theatre ----------

/** Where the puppeteer's hands hang while they make everyone dance, frame by frame. */
const DANCE: [number, number, number][] = [[50, 180, -760], [64, 180, -430], [72, 200, -420], [82, 300, -440], [88, 280, -400], [98, 70, -440], [104, 90, -390], [113, 300, -340], [120, 180, -440], [140, 180, -460], [168, 180, -860]];
function wrist(fr: number): Pt {
  const i = Math.max(1, DANCE.findIndex((d) => d[0] > fr)), [a, b] = [DANCE[i - 1], DANCE[i]], k = clamp((fr - a[0]) / (b[0] - a[0]));
  const e = k * k * (3 - 2 * k);
  return [mix(a[1], b[1], e), mix(a[2], b[2], e)];
}
/** A white glove as big as a house. Returns where its fingers end. */
function glove(c: Ctx, x: number, y: number, side: number, time: number, tense: number): Pt[] {
  const tips: Pt[] = [];
  c.save();
  c.lineCap = c.lineJoin = 'round';
  const fingers = [-2, -1, 0, 1, 2].map((i) => {
    const sway = Math.sin(time * 0.24 + i * 1.3 + side) * 15 * tense, root: Pt = [x + i * 25, y + 22 - Math.abs(i) * 4];
    const knee: Pt = [x + i * 38 + sway * 0.4, y + 62 - Math.abs(i) * 9 - (i === 2 * side ? 26 : 0)], tip: Pt = [x + i * 41 + sway, y + 112 - Math.abs(i) * 13 + Math.cos(time * 0.24 + i) * 11 * tense - (i === 2 * side ? 34 : 0)];
    tips.push(tip);
    return [root, knee, tip];
  });
  for (const [s, w, off] of [['#1c1526', 33, 0], ['#8d86a8', 27, 0], ['#efeaf8', 17, -4]] as const) {
    c.strokeStyle = s;
    c.lineWidth = w;
    c.beginPath();
    for (const [a, b, t] of fingers) { c.moveTo(a[0] + off, a[1]); c.quadraticCurveTo(b[0] + off, b[1], t[0] + off, t[1]); }
    c.stroke();
    c.fillStyle = s;
    c.beginPath();
    c.ellipse(x + off, y - 6 + off, 74 - (33 - w) * 0.5, 50 - (33 - w) * 0.5, 0, 0, TAU);
    c.fill();
  }
  c.strokeStyle = '#a49dc0'; // the seams on its back
  c.lineWidth = 3;
  c.beginPath();
  for (const i of [-1, 0, 1]) { c.moveTo(x + i * 25, y - 32); c.lineTo(x + i * 26, y + 8); }
  c.stroke();
  // Cuff, button and a sleeve that goes on forever.
  const g = c.createLinearGradient(x - 90, 0, x + 90, 0);
  g.addColorStop(0, '#08160f'); g.addColorStop(0.4, '#1f6b47'); g.addColorStop(1, '#06100b');
  c.fillStyle = g;
  poly(c, [x - 66, y - 62], [x + 66, y - 62], [x + 128 + side * 60, y - 900], [x - 128 + side * 60, y - 900]);
  c.fillStyle = '#f7f3ff';
  c.beginPath(); c.roundRect(x - 78, y - 82, 156, 36, 10); c.fill();
  c.fillStyle = '#c9c3dd';
  c.fillRect(x - 78, y - 56, 156, 8);
  c.fillStyle = '#ffd35c';
  c.beginPath(); c.arc(x + 48 * side, y - 66, 9, 0, TAU); c.fill();
  c.restore();
  return tips;
}
/** Golden shears, `open` radians wide. */
function shears(c: Ctx, x: number, y: number, open: number) {
  c.save();
  c.translate(x, y);
  for (const way of [1, -1]) {
    c.save();
    c.rotate(way * open);
    const g = c.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#b9c4dc'); g.addColorStop(1, '#5d6680');
    c.fillStyle = '#12101e';
    poly(c, [40, -way * 6 - 24], [40, -way * 6 + 24], [-480, 5], [-486, -5]);
    c.fillStyle = g;
    poly(c, [34, -way * 5 - 18], [34, -way * 5 + 18], [-466, 2], [-470, -3]);
    c.strokeStyle = '#12101e'; c.lineWidth = 34;
    const grip = () => { c.beginPath(); c.moveTo(30, 0); c.lineTo(130, way * 26); c.moveTo(262, way * 58); c.ellipse(196, way * 58, 66, 44, 0, 0, TAU); c.stroke(); };
    grip();
    c.strokeStyle = '#e2a93c'; c.lineWidth = 24;
    grip();
    c.restore();
  }
  c.fillStyle = '#ffe9a8';
  c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill();
  c.restore();
}
const curtainCall = (c: Ctx, u: Ult, time: number, front: boolean) => {
  const { fr, f, blast, age, foes } = u;
  if (fr <= 56) {
    if (front) return;
    glow(c, GREEN, 0, -40, 90 + 70 * clamp(fr / 46), 0.8);
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + time * 0.03, k = clamp(fr / 40 - i * 0.05); thread(c, Math.cos(a) * 30, -46, Math.cos(a) * 60, -46 - 900 * k, 0, 1.1); } // sewn to the sky
    return;
  }
  const [hx, hy] = wrist(fr), cut = age >= 0;
  if (!front) {
    if (age > 30) return;
    const tips = [-1, 1].flatMap((side) => glove(c, hx + side * 150, hy + side * Math.sin(time * 0.1) * 14, side, time, cut ? 0.2 : 1));
    if (cut) return;
    foes.forEach((v, n) => {
      const [x, y] = [(v.x - f.x) * f.facing, v.y - f.y], sit = 0.4 + clamp((fr - 57) / 10);
      [[-17, -40], [-12, -10], [0, -62], [0, -62], [17, -40], [12, -10], [0, -36]].forEach(([dx, dy], i) => { const t = tips[(i + 1 + n) % 10]; thread(c, t[0], t[1], x + dx, y + dy, Math.sin(time * 0.5 + i) * 7, sit); });
    });
    return;
  }
  const close = clamp((fr - blast + 20) / 20);
  if (close > 0 && age < 26) { // the shears come in, and shut
    const bite = clamp((fr - blast + 5) / 5);
    c.globalAlpha = age < 0 ? 1 : 1 - clamp((age - 12) / 14);
    shears(c, mix(1100, 520, out(close)), -272, 0.42 * (1 - bite * bite) + 0.02);
    c.globalAlpha = 1;
  }
  if (!cut || age > 40) return;
  const k = out(age / 8), gone = clamp((age - 10) / 28);
  c.globalAlpha = 1 - gone;
  glow(c, GREEN, 180, -110, 480 * k, 1);
  glow(c, WHITE, 180, -110, 260 * k, 1);
  c.fillStyle = '#ffffff'; // where the blades met
  poly(c, [180 - 900 * k, -272], [180, -272 - 16 * (1 - gone)], [180 + 900 * k, -272], [180, -272 + 16 * (1 - gone)]);
  for (let i = 0; i < 34; i++) { // every thread flies loose
    const a = hash(i) * TAU, d = (90 + hash(i + 3) * 420) * k, l = 60 + hash(i + 6) * 110, b = a + (hash(i + 9) - 0.5) * 2.2;
    const [x, y] = [180 + Math.cos(a) * d, -110 + Math.sin(a) * d + age * age * 0.16];
    thread(c, x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, 24 * Math.sin(age * 0.2 + i), 1.4 * (1 - gone) + 0.1);
  }
  for (const m of [1, 1.7]) { const R = 260 * m * k; c.drawImage(stamp('ring', ELEMENT.twine[m > 1 ? 2 : 1]), 180 - R, -110 - R, R * 2, R * 2); }
  twinkle(c, 180, -110, 520 * k * (1 - gone), 0.3, '#ffffff');
  c.globalAlpha = 1;
};

// ---------- the twenty-first ----------

const flex = (c: Ctx, u: Ult, time: number, front: boolean) => {
  const { fr, age, mv, f } = u;
  if (mv.grab) {
    if (fr <= 52) {
      const k = clamp(fr / 40);
      if (!front) { glow(c, ROSE, 0, -40, 90 + 130 * k, 0.9); flare(c, 0, -44, 3 + 12 * k, 90 + 380 * k); return; }
      for (let i = 0; i < 14; i++) { // ink runs up off him
        const t = (time * 0.035 + hash(i)) % 1;
        c.fillStyle = i % 3 ? ELEMENT.kj[i % 2] : '#12060a';
        c.globalAlpha = Math.sin(t * Math.PI) * k;
        c.fillRect(Math.sin(i * 2.4) * 34 * (1 - t * 0.5), -10 - t * 130, 2.5, 14 + 34 * t);
      }
      c.globalAlpha = 1;
      return;
    }
    // Faster than the light he leaves behind.
    const far = Math.abs(f.x - u.ox) + 60, gone = clamp((fr - 66) / 26), top = -76, foot = 2;
    if (gone >= 1) return;
    c.globalAlpha = 1 - gone;
    if (!front) {
      glow(c, ROSE, -far * 0.4, -40, 60 + far * 0.8, 0.8);
      const g = c.createLinearGradient(-far, 0, 10, 0);
      g.addColorStop(0, 'rgba(255,120,190,0)'); g.addColorStop(0.35, 'rgba(255,170,220,0.7)'); g.addColorStop(0.75, '#ffffff'); g.addColorStop(1, '#ffffff');
      c.fillStyle = g;
      c.fillRect(-far, top, far + 6, foot - top);
      for (let i = 0; i < 12; i++) { const l = 60 + hash(i + 3) * 240; c.fillStyle = i % 2 ? '#ffffff' : ELEMENT.kj[1]; poly(c, [-far * 0.3, top + i * 6.6], [-far * 0.3 - l, top + i * 6.6 + 2], [-far * 0.3, top + i * 6.6 + 4]); }
    } else for (let i = 0; i < 18; i++) { // his back frays into red threads
      const y = top + 6 + i * 4, l = 12 + hash(i + Math.floor(time / 2) * 5) * 54;
      c.fillStyle = i % 4 ? ELEMENT.kj[0] : '#12060a';
      poly(c, [2, y - 2], [-l, y], [2, y + 2]);
    }
    c.globalAlpha = 1;
    return;
  }
  // Back in the world, with his fist where the fight used to be.
  if (age < 0 || age > 46) return;
  const x = 52, y = -42, k = out(age / 7), gone = clamp((age - 14) / 30);
  c.globalAlpha = 1 - gone;
  if (!front) {
    const w = 210 * (1 - gone * 0.8), seed = Math.floor(time / 2);
    glow(c, ROSE, x + 100, y, 620 * k, 1);
    for (const [col, m] of [[ELEMENT.kj[0], 1], ['#12060a', 0.76], [ELEMENT.kj[1], 0.56], ['#ffffff', 0.42]] as const) { // it goes on to the edge of the world
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - 30, y);
      for (let i = 1; i <= 12; i++) c.lineTo(x + i * 190 * k, y - w * m * (0.35 + 0.16 * i ** 0.7 + 0.3 * hash(seed + i)));
      for (let i = 12; i >= 1; i--) c.lineTo(x + i * 190 * k, y + w * m * (0.35 + 0.16 * i ** 0.7 + 0.3 * hash(seed + i + 40)));
      c.fill();
    }
    return;
  }
  for (const [i, m] of [1, 1.8, 3].entries()) { const R = 240 * m * k; c.drawImage(stamp('ring', ['#ffffff', ELEMENT.kj[1], '#ffffff'][i]), x + i * 130 * k - R * 0.32, y - R, R * 0.64, R * 2); }
  if (age < 22) { const R = 700 + age * 40; c.globalAlpha = 1 - age / 22; c.drawImage(SPEED[Math.floor(age / 3) % 3](), x - R, y - R, R * 2, R * 2); }
  c.globalAlpha = 1 - gone;
  flare(c, x, y, 60 * (1 - gone), 1500 * k);
  c.globalAlpha = 1;
};

const SETS: Record<string, (c: Ctx, u: Ult, time: number, front: boolean) => void> = { kj: flex, comet: newStar, twine: curtainCall,  ace: phoenix, brick: colossus, zip: midnight, volt: storm };
/** What happens around the stage, drawn from the fighter's feet: `front` covers the fighters. */
export function drawUlt(c: Ctx, u: Ult, time: number, front: boolean) {
  c.save();
  c.translate(u.f.x, u.f.y);
  c.scale(u.f.facing, 1);
  SETS[u.id](c, u, time, front);
  c.restore();
}

// ---------- the glare ----------

/** Lines rushing in from all sides. */
const RUSH = [0, 1, 2].map((n) => once(() => {
  const [cv, c] = canvas(1200, 1200);
  c.translate(600, 600);
  c.fillStyle = 'rgba(255,255,255,0.32)';
  for (let i = 0; i < 46; i++) {
    const a = hash(i + n * 50) * TAU, near = 78 + hash(i + 9) * 72, w = 0.006 + hash(i + 4) * 0.02;
    poly(c, [Math.cos(a) * near, Math.sin(a) * near], [Math.cos(a - w) * 600, Math.sin(a - w) * 600], [Math.cos(a + w) * 600, Math.sin(a + w) * 600]);
  }
  return cv;
}));
/** While time stands still: a flash, lines rushing at the fighter, and their face across the screen. `at` is where they are on it. */
export function drawCutIn(c: Ctx, W: number, H: number, u: Ult, color: string, dark: string, at: Pt) {
  const { fr, id, f, mv, age } = u;
  const k = H / 720, [deep, mid, hot] = id === 'brick' ? GRAVITY : ELEMENT[id];
  c.save();
  if (fr <= ULT_FREEZE) {
    const far = Math.hypot(W, H);
    c.drawImage(RUSH[Math.floor(fr / 3) % 3](), at[0] - far, at[1] - far, far * 2, far * 2);
    const inn = out((fr - 5) / 8), gone = clamp((fr - 41) / 8) ** 2;
    const tall = 118 * k * inn * (1 - gone);
    if (tall > 1) {
      c.save();
      c.translate(W / 2, H * 0.73);
      c.rotate(-0.09);
      const w = W * 0.62;
      c.beginPath();
      c.rect(-w, -tall, w * 2, tall * 2);
      c.clip();
      const g = c.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, '#07040f');
      g.addColorStop(0.45, deep);
      g.addColorStop(1, '#07040f');
      c.fillStyle = g;
      c.fillRect(-w, -tall, w * 2, tall * 2);
      for (let i = 0; i < 44; i++) { // rushing past
        const len = (160 + hash(i) * 420) * k, y = (hash(i + 30) * 2 - 1) * 118 * k;
        const x = w - (((fr * (34 + hash(i + 7) * 40) + hash(i + 11) * 3000) * k) % (w * 2 + len));
        c.fillStyle = i % 4 ? mid : hot;
        c.globalAlpha = 0.16 + hash(i + 3) * 0.5;
        c.fillRect(x, y, len, (1 + hash(i + 5) * 4.5) * k);
      }
      c.globalAlpha = 1;
      const face = f.facing, slide = (1 - inn) * 500 * k + fr * 0.7 * k - gone * 700 * k;
      glare(c, -W * 0.19 * face + slide * -face, 26 * k, 172 * k, u, color, dark, mid, fr);
      c.fillStyle = '#ffffff';
      c.fillRect(-w, -tall, w * 2, 5 * k);
      c.fillRect(-w, tall - 5 * k, w * 2, 5 * k);
      // Its name.
      c.transform(1, 0, -0.22, 1, 0, 0);
      c.font = `900 ${104 * k}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      const wide = Math.min(1, (W * 0.42) / c.measureText(mv.name).width);
      c.translate(W * 0.2 * face + slide * face, 4 * k);
      c.scale(wide, wide);
      c.lineWidth = 20 * k;
      c.strokeStyle = '#07040f';
      c.strokeText(mv.name, 0, 0);
      c.fillStyle = mid;
      c.fillText(mv.name, 6 * k, 7 * k);
      c.fillStyle = '#ffffff';
      c.fillText(mv.name, 0, 0);
      c.restore();
    }
  }
  // White at the start, at the change of scene and at the end.
  const white = Math.max(0.95 - fr * 0.16, 0.75 - Math.abs(fr - 55) * 0.2, age >= 0 ? 0.8 - age * 0.16 : 0);
  if (white > 0) { c.globalAlpha = white; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); }
  c.restore();
}

/** Their face up close, lit from the front by what is coming. */
function glare(c: Ctx, x: number, y: number, r: number, u: Ult, color: string, dark: string, mid: string, fr: number) {
  const b = { ...ROSTER[u.f.char].body }, way = u.f.facing;
  c.save();
  c.translate(x, y);
  if (u.id === 'kj') { // he looks at them, and opens his eyes
    const awake = out((fr - 14) / 6);
    ball(c, 0, 0, r, 1, [dark, color, color]);
    glow(c, ROSE, 0, r * 0.15, r * 1.5, 0.55 * awake);
    face(c, 0, 0, r, { ...LOOK, yaw: way * 14, pitch: 8, brow: [0.2, -0.16, 0.03], eye: [0.19 - 0.2 * awake, 0.25 + 0.1 * awake], frown: 1, under: awake, mouth: [0, 0.64, 0.44, 0.1 * awake, 0.03], teeth: 1 }, '#c3142a', Math.floor(fr / 5), 1.5);
    c.restore();
    return;
  }
  c.save();
  c.scale(r / b.headR, r / b.headR);
  c.strokeStyle = dark;
  c.lineWidth = 1.6;
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, 0, b.headR, 0, TAU);
  c.fill();
  c.stroke();
  c.restore();
  const g = c.createRadialGradient(way * r * 0.5, -r * 0.4, r * 0.2, 0, 0, r);
  g.addColorStop(0, 'rgba(255,255,255,0.35)');
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(4,2,14,0.8)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.save();
  c.scale(r / b.headR, r / b.headR);
  drawAccessory(c, b, 0, 0, way, dark, color);
  c.restore();
  const wake = out((fr - 9) / 6);
  for (const [ex, w] of [[0.52, 0.27], [-0.12, 0.34]]) {
    const [cx, cy, l, t] = [way * ex * r, -r * 0.02, w * r, 0.2 * r * wake];
    c.fillStyle = 'rgba(4,2,14,0.85)';
    poly(c, [cx - way * l * 1.25, cy - t * 1.9], [cx + way * l * 1.2, cy - t * 0.3], [cx + way * l * 0.7, cy + t * 1.05], [cx - way * l * 0.9, cy + t * 0.9]);
    glow(c, GLOWS[u.id], cx, cy, l * 2.6, 0.9 * wake);
    c.fillStyle = '#ffffff';
    poly(c, [cx - way * l, cy - t * 1.1], [cx + way * l, cy], [cx + way * l * 0.5, cy + t * 0.72], [cx - way * l * 0.75, cy + t * 0.55]);
    c.fillStyle = mid;
    c.beginPath();
    c.arc(cx + way * l * 0.12, cy - t * 0.05, t * 0.52, 0, TAU);
    c.fill();
    c.fillStyle = '#07040f';
    c.fillRect(cx + way * l * 0.12 - t * 0.12, cy - t * 0.42, t * 0.24, t * 0.76);
    c.strokeStyle = dark; // brow
    c.lineWidth = r * 0.085;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - way * l * 1.15, cy - t * 2.1);
    c.lineTo(cx + way * l * 1.1, cy - t * 0.62);
    c.stroke();
  }
  c.restore();
}

// ---------- the orb ----------

const HUES = Object.values(ELEMENT).map((e) => e[1]);
/** A bubble with every element chasing the others inside. */
export function drawOrb(c: Ctx, x: number, y: number, r: number, time: number) {
  const beat = 1 + 0.06 * Math.sin(time * 0.12);
  c.save();
  c.translate(x, y);
  glow(c, WHITE, 0, 0, r * 3.4 * beat, 0.5);
  HUES.forEach((h, i) => {
    const a = time * 0.06 + (i / HUES.length) * TAU;
    c.fillStyle = h;
    c.globalAlpha = 0.85;
    c.beginPath(); // a comma of color curling into the middle
    c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.46, a, a + Math.PI);
    c.quadraticCurveTo(Math.cos(a + 1) * r * 0.2, Math.sin(a + 1) * r * 0.2, 0, 0);
    c.fill();
  });
  c.globalAlpha = 1;
  glow(c, WHITE, 0, 0, r * 0.95 * beat, 0.95);
  const g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(0.86, 'rgba(190,240,255,0.12)');
  g.addColorStop(1, 'rgba(235,250,255,0.95)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.strokeStyle = '#ffffff';
  c.lineWidth = r * 0.09;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, r * 0.76, -2.7, -1.75);
  c.stroke();
  for (let i = 0; i < 3; i++) { // sparks on tilted orbits
    const a = time * 0.09 + i * 2.1;
    const [ox, oy] = [Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.5];
    c.fillStyle = HUES[i];
    c.save();
    c.rotate(i * 1.05);
    c.fillRect(ox - 2, oy - 2, 4, 4);
    c.restore();
  }
  c.restore();
}

/** Someone who holds an ultimate burns with it. */
export function drawCharged(c: Ctx, f: Fighter, time: number) {
  const id = ROSTER[f.char].id, el = id === 'brick' ? GRAVITY : ELEMENT[id];
  glow(c, GLOWS[id], f.x, f.y - 36, 82 + 8 * Math.sin(time * 0.2), 0.8);
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.028 + hash(i)) % 1;
    flame(c, f.x + Math.sin(i * 2.4) * 25, f.y - 6 - t * 74, 9 * Math.sin(t * Math.PI), -Math.PI / 2, time + i * 4, el, 3);
  }
}
