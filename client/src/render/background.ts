// The scenery behind each stage, all drawn in code. Purely visual.
// Three views of the kingdom are here; every other place has a file of its own.
// Still scenery is painted once per screen size; only what moves is drawn every frame.

import { dot, gradient, hash, inked, poly, TAU, type Ctx, type Theme, type View } from './paint';
import { BLOSSOM } from './blossom';
import { CATNAP } from './catnap';
import { DOWNPOUR } from './downpour';
import { LAGOON } from './lagoon';
import { SINGULARITY } from './singularity';
import { UNDERTOW } from './undertow';

const FESTIVE = ['#ffd23f', '#ff5d8f', '#4de1ff', '#7dff8a', '#ff9a3d', '#c79bff'];

// ---------- scenery ----------

/** Lines in the scenery's own colors; the black ones belong to the stage and the fighters. */
const lined = (c: Ctx, w: number, draw: (c: Ctx) => void, ink = 'own') => inked(c, w, draw, ink);

const ridge = (x: number, seed: number, wave: number, amp: number) => amp * (Math.sin(x / wave + seed) + 0.5 * Math.sin(x / (wave * 0.43) + seed * 2.3));
function hills(on: Ctx, v: View, y: number, seed: number, wave: number, amp: number, fill: string | CanvasGradient, line: string) {
  lined(on, 2.2, (c) => {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(-v.hw, v.floor);
    for (let x = -v.hw; x <= v.hw + 12; x += 12) c.lineTo(x, y + ridge(x, seed, wave, amp));
    c.lineTo(v.hw, v.floor);
    c.fill();
  }, line);
}

function peaks(on: Ctx, v: View, y: number, color: string, snow: string) {
  for (let i = -9; i <= 9; i++) lined(on, 1.8, (c) => {
    const x = i * 130 + hash(i + 40) * 70;
    const h = 120 + hash(i + 7) * 130;
    const w = 130 + hash(i) * 50;
    c.fillStyle = color;
    poly(c, [x - w, v.floor], [x - w, y], [x, y - h], [x + w, y], [x + w, v.floor]);
    c.fillStyle = 'rgba(40,40,120,0.1)';
    poly(c, [x, y - h], [x + w, y], [x + w * 0.2, y]);
    c.fillStyle = snow;
    const k = 0.34;
    poly(c, [x, y - h], [x + w * k, y - h * (1 - k)], [x + w * 0.16, y - h * 0.74], [x, y - h * 0.6], [x - w * 0.14, y - h * 0.75], [x - w * k, y - h * (1 - k)]);
  });
}

interface Paint { wall: string; shade: string; roof: string; roofShade: string; glass: string }
/** Towers as [x, width, height, roof height]. */
const TOWERS: [number, number, number, number][] = [
  [-172, 42, 108, 58], [178, 42, 116, 60], [-118, 34, 168, 72], [130, 36, 178, 76], [-66, 52, 205, 88], [80, 46, 236, 92], [6, 78, 292, 126],
];
function castle(c: Ctx, x: number, y: number, s: number, p: Paint) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const merlons = (c: Ctx, l: number, r: number, top: number, w: number) => { for (let m = l; m < r - 1; m += w * 2) c.fillRect(m, top - w, w, w + 1); };
  const pane = (c: Ctx, px: number, py: number, w: number) => {
    c.fillStyle = p.glass;
    c.beginPath();
    c.arc(px, py, w / 2, Math.PI, 0);
    c.rect(px - w / 2, py, w, w * 1.1);
    c.fill();
  };
  for (const [tx, w, h, roof] of TOWERS) lined(c, 2, (c) => {
    c.fillStyle = p.wall;
    c.fillRect(tx - w / 2, -h, w, h + 40);
    c.fillRect(tx - w / 2 - 4, -h, w + 8, 12);
    c.fillStyle = p.shade;
    c.fillRect(tx + w * 0.14, -h, w * 0.36, h + 40);
    c.fillStyle = p.roof;
    poly(c, [tx - w / 2 - 8, -h], [tx - w * 0.2, -h - roof * 0.5], [tx, -h - roof], [tx + w * 0.2, -h - roof * 0.5], [tx + w / 2 + 8, -h]);
    c.fillStyle = p.roofShade;
    poly(c, [tx + w * 0.1, -h], [tx, -h - roof], [tx + w * 0.2, -h - roof * 0.5], [tx + w / 2 + 8, -h]);
    for (let wy = -h + 30; wy < -92; wy += 46) pane(c, tx, wy, w * 0.24);
  });
  lined(c, 2, (c) => { c.fillStyle = p.wall; c.fillRect(-196, -72, 396, 120); merlons(c, -196, 200, -72, 9); });
  c.fillStyle = p.shade;
  c.fillRect(-196, -60, 396, 5);
  c.beginPath();
  c.arc(6, -26, 24, Math.PI, 0);
  c.rect(-18, -26, 48, 70);
  c.fill();
  for (const wx of [-150, -105, -60, 72, 117, 162]) pane(c, wx, -36, 11);
  c.restore();
}
function banners(c: Ctx, x: number, y: number, s: number, t: number, colors: string[]) {
  TOWERS.forEach(([tx, , h, roof], i) => {
    const [px, py] = [x + tx * s, y - (h + roof) * s];
    c.strokeStyle = '#fff7e0';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(px, py + 4);
    c.lineTo(px, py - 24 * s);
    c.stroke();
    c.fillStyle = colors[i % colors.length];
    c.beginPath();
    c.moveTo(px, py - 24 * s);
    const wave = (k: number) => Math.sin(t * 0.13 - k * 0.8 + i) * k * 0.9 * s;
    for (let k = 1; k <= 5; k++) c.lineTo(px + k * 6 * s, py - 23 * s + wave(k));
    for (let k = 5; k >= 0; k--) c.lineTo(px + k * 6 * s, py - (11 - k * 0.6) * s + wave(k));
    c.fill();
  });
}

function house(on: Ctx, x: number, y: number, s: number, wall: string, roof: string, glass: string) {
  lined(on, 1.7, (c) => {
    c.fillStyle = wall;
    c.fillRect(x - 17 * s, y - 24 * s, 34 * s, 40 * s);
    c.fillStyle = roof;
    poly(c, [x - 23 * s, y - 23 * s], [x, y - 48 * s], [x + 23 * s, y - 23 * s]);
    c.fillRect(x + 8 * s, y - 48 * s, 5 * s, 16 * s);
    c.fillStyle = glass;
    c.fillRect(x - 10 * s, y - 16 * s, 7 * s, 8 * s);
    c.fillRect(x + 3 * s, y - 16 * s, 7 * s, 8 * s);
  });
}
function tree(on: Ctx, x: number, y: number, s: number, dark: string, light: string) {
  lined(on, 1.8, (c) => {
    c.fillStyle = '#9a6a45';
    c.fillRect(x - 3 * s, y - 16 * s, 6 * s, 24 * s);
    c.fillStyle = dark;
    for (const [dx, dy, r] of [[-11, -22, 14], [11, -22, 14], [0, -36, 17]]) dot(c, x + dx * s, y + dy * s, r * s);
    c.fillStyle = light;
    for (const [dx, dy, r] of [[-13, -25, 9], [6, -26, 9], [-4, -40, 11]]) dot(c, x + dx * s, y + dy * s, r * s);
  });
}
function windmill(on: Ctx, x: number, y: number, s: number) {
  lined(on, 1.8, (c) => {
    c.fillStyle = '#fff4dc';
    poly(c, [x - 20 * s, y + 20], [x - 12 * s, y - 72 * s], [x + 12 * s, y - 72 * s], [x + 20 * s, y + 20]);
    c.fillStyle = '#e8d3b4';
    poly(c, [x + 3 * s, y + 20], [x + 2 * s, y - 72 * s], [x + 12 * s, y - 72 * s], [x + 20 * s, y + 20]);
    c.fillStyle = '#ff6b5e';
    poly(c, [x - 16 * s, y - 70 * s], [x, y - 96 * s], [x + 16 * s, y - 70 * s]);
  });
}
function sails(on: Ctx, x: number, y: number, s: number, a: number) {
  lined(on, 1.5, (c) => {
    c.save();
    c.translate(x, y - 74 * s);
    c.rotate(a);
    for (let i = 0; i < 4; i++) {
      c.rotate(TAU / 4);
      c.fillStyle = '#ffffff';
      c.fillRect(2 * s, -58 * s, 13 * s, 48 * s);
      c.fillStyle = '#b98457';
      c.fillRect(-1.5 * s, -60 * s, 3 * s, 60 * s);
    }
    dot(c, 0, 0, 4 * s);
    c.restore();
  });
}

// ---------- things that move ----------

function cloud(on: Ctx, x: number, y: number, s: number, color: string, under: string) {
  lined(on, 2.2, (c) => { for (const [fill, dy] of [[under, 7], [color, 0]] as const) {
    c.fillStyle = fill;
    c.beginPath();
    for (const [dx, cy, r] of [[-46, 4, 19], [-20, -9, 27], [14, -14, 31], [44, 0, 22]]) {
      c.moveTo(x + (dx + r) * s, y + (cy + dy) * s);
      c.arc(x + dx * s, y + (cy + dy) * s, r * s, 0, TAU);
    }
    c.rect(x - 48 * s, y + (2 + dy) * s, 94 * s, 21 * s);
    c.fill();
  } });
}
function clouds(c: Ctx, v: View, n: number, top: number, bottom: number, color: string, under: string) {
  const span = v.hw * 2 + 300;
  for (let i = 0; i < n; i++) {
    const s = 0.6 + hash(i + 3) * 0.9;
    const x = ((hash(i) * span + v.t * (0.12 + s * 0.16)) % span) - span / 2;
    cloud(c, x, top + hash(i + 60) * (bottom - top) + Math.sin(v.t * 0.01 + i) * 4, s, color, under);
  }
}
/** Rays turning slowly around a warm disc. */
function sun(c: Ctx, x: number, y: number, r: number, t: number, core: string, ray: string) {
  c.save();
  c.translate(x, y);
  c.rotate(t * 0.002);
  c.fillStyle = ray;
  for (let i = 0; i < 12; i++) {
    c.rotate(TAU / 12);
    const len = r * (4.6 + Math.sin(t * 0.03 + i * 2) * 0.35);
    poly(c, [0, 0], [-r * 0.55, -len], [r * 0.55, -len]);
  }
  c.fillStyle = ray;
  dot(c, 0, 0, r * 1.45);
  lined(c, 2, (c) => { c.fillStyle = core; dot(c, 0, 0, r); });
  c.restore();
}
function balloon(on: Ctx, x: number, y: number, s: number, a: string, b: string) {
  lined(on, 2, (c) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.strokeStyle = 'rgba(90,60,40,0.7)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-15, 26); c.lineTo(-7, 48); c.moveTo(15, 26); c.lineTo(7, 48);
    c.stroke();
    c.fillStyle = a;
    c.beginPath();
    c.arc(0, 0, 32, Math.PI * 0.86, Math.PI * 0.14);
    c.quadraticCurveTo(18, 26, 9, 34);
    c.lineTo(-9, 34);
    c.quadraticCurveTo(-18, 26, -29, 13);
    c.fill();
    c.fillStyle = b;
    for (const w of [22, 8]) {
      c.beginPath();
      c.ellipse(0, 1, w, 32, 0, 0, TAU);
      c.fill();
      c.fillStyle = a;
    }
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.ellipse(-15, -12, 6, 11, 0.5, 0, TAU);
    c.fill();
    c.fillStyle = '#a86b3c';
    c.fillRect(-8, 46, 16, 12);
    c.restore();
  });
}
function birds(c: Ctx, v: View, n: number, y: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  const span = v.hw * 2 + 260;
  const lead = span / 2 - ((v.t * 1.1) % span);
  for (let i = 0; i < n; i++) {
    const row = Math.ceil(i / 2);
    const x = lead + row * 24;
    const by = y + (i % 2 ? row : -row) * 13 + Math.sin(v.t * 0.03 + i) * 5;
    const flap = Math.sin(v.t * 0.22 + i * 0.9) * 7;
    c.beginPath();
    c.moveTo(x - 11, by - flap);
    c.quadraticCurveTo(x - 4, by - 3, x, by + 2);
    c.quadraticCurveTo(x + 4, by - 3, x + 11, by - flap);
    c.stroke();
  }
}
/** A long friendly dragon that swims across the sky. */
function dragon(on: Ctx, v: View, y: number) {
  lined(on, 2.4, (c) => {
    const span = v.hw * 2 + 900;
    const x0 = ((v.t * 1.5) % span) - span / 2;
    const at = (i: number): [number, number] => [x0 - i * 11, y + Math.sin(v.t * 0.045 - i * 0.24) * 26 + Math.sin(v.t * 0.011) * 40];
    const wing = (side: number) => {
      const [wx, wy] = at(8);
      const f = Math.sin(v.t * 0.12) * 46;
      c.fillStyle = side ? '#ffb27a' : '#e9604d';
      poly(c, [wx + 14, wy], [wx - 14 - side * 8, wy - 44 - f], [wx - 58, wy - 34 - f * 1.25], [wx - 46, wy - 12 - f * 0.5], [wx - 62, wy - 2 - f * 0.35], [wx - 26, wy + 4]);
    };
    wing(0);
    for (let i = 30; i >= 0; i--) {
      const [x, by] = at(i);
      const r = i < 9 ? 11 + i * 0.7 : 17 * (1 - (i - 9) / 24);
      if (i % 3 === 1) {
        c.fillStyle = '#ffe27a';
        poly(c, [x - 6, by - r * 0.7], [x, by - r - 9], [x + 6, by - r * 0.7]);
      }
      c.fillStyle = '#ff7a5c';
      dot(c, x, by, Math.max(2.5, r));
      c.fillStyle = '#ffe9bd';
      dot(c, x, by + r * 0.42, Math.max(1, r * 0.55));
    }
    wing(1);
    const [hx, hy] = at(-1);
    c.fillStyle = '#ffe27a';
    poly(c, [hx - 4, hy - 10], [hx - 24, hy - 32], [hx + 5, hy - 13]);
    c.fillStyle = '#ff7a5c';
    dot(c, hx + 3, hy, 15);
    c.beginPath();
    c.ellipse(hx + 20, hy + 4, 16, 9.5, 0.1, 0, TAU);
    c.fill();
    c.fillStyle = '#fff';
    dot(c, hx + 8, hy - 5, 5);
    c.fillStyle = '#2b1b3d';
    dot(c, hx + 9.5, hy - 5, 2.4);
    dot(c, hx + 31, hy + 1, 1.6);
  });
}
/** `n` launchers keep firing; each burst's place and color follow from the time alone. */
function fireworks(c: Ctx, v: View, n: number, top: number, bottom: number) {
  c.lineCap = 'round';
  for (let j = 0; j < n; j++) {
    const clock = v.t + j * 61;
    const seed = Math.floor(clock / 130) * 13 + j;
    const age = (clock % 130) - 24;
    const x = (hash(seed) - 0.5) * 1150;
    const y = top + hash(seed + 5) * (bottom - top);
    const color = FESTIVE[Math.floor(hash(seed + 9) * FESTIVE.length)];
    c.strokeStyle = color;
    if (age < 0) {
      const fy = y + age * -14;
      c.globalAlpha = 0.8;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, fy + 26);
      c.lineTo(x, fy);
      c.stroke();
    } else if (age < 72) {
      const reach = (62 + hash(seed + 3) * 58) * (1 - Math.exp(-age / 13));
      c.globalAlpha = 1 - age / 72;
      c.lineWidth = 3.4;
      for (const [rays, k] of [[18, 1], [10, 0.55]]) {
        c.strokeStyle = k === 1 ? color : '#ffffff';
        c.beginPath();
        for (let i = 0; i < rays; i++) {
          const a = (i / rays) * TAU + seed;
          const [dx, dy] = [Math.cos(a) * reach * k, Math.sin(a) * reach * k + age * age * 0.008];
          c.moveTo(x + dx * 0.8, y + dy * 0.8);
          c.lineTo(x + dx, y + dy);
        }
        c.stroke();
      }
    }
  }
  c.globalAlpha = 1;
}
function ferrisWheel(c: Ctx, x: number, y: number, r: number, t: number) {
  c.strokeStyle = '#6b2f8f';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(x - r * 0.55, y + r * 1.35); c.lineTo(x, y); c.lineTo(x + r * 0.55, y + r * 1.35);
  c.stroke();
  c.strokeStyle = '#fff0c4';
  c.lineWidth = 3;
  for (const k of [1, 0.86]) {
    c.beginPath();
    c.arc(x, y, r * k, 0, TAU);
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + t * 0.006;
    const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(px, py);
    c.stroke();
    c.fillStyle = FESTIVE[i % FESTIVE.length];
    c.beginPath();
    c.arc(px, py + 6, 9, 0, Math.PI);
    c.rect(px - 9, py, 18, 6);
    c.fill();
    c.fillStyle = Math.floor(t / 14 + i) % 3 ? '#ffffff' : FESTIVE[(i + 2) % FESTIVE.length];
    dot(c, x + Math.cos(a + 0.26) * r, y + Math.sin(a + 0.26) * r, 3);
  }
}
function lanterns(c: Ctx, v: View, n: number) {
  for (let i = 0; i < n; i++) {
    const rise = (v.t * (0.3 + hash(i + 2) * 0.35) + hash(i) * v.h) % (v.h * 0.8);
    const x = (hash(i + 20) - 0.5) * v.hw * 1.9 + Math.sin(v.t * 0.012 + i) * 16;
    const y = v.h * 0.76 - rise;
    const s = 0.6 + hash(i + 30) * 0.7;
    c.globalAlpha = Math.min(1, rise / 60, (v.h * 0.8 - rise) / 60);
    c.fillStyle = 'rgba(255,225,140,0.28)';
    dot(c, x, y, 19 * s);
    c.fillStyle = i % 2 ? '#ffb84d' : '#ff8f6b';
    c.beginPath();
    c.roundRect(x - 8 * s, y - 11 * s, 16 * s, 21 * s, 6 * s);
    c.fill();
    c.fillStyle = '#fff3b8';
    dot(c, x, y + 2 * s, 4.5 * s);
  }
  c.globalAlpha = 1;
}
/** A string of lit bulbs and paper flags hanging between two points. */
function garland(c: Ctx, x0: number, x1: number, y: number, sag: number, t: number) {
  const at = (k: number): [number, number] => [x0 + (x1 - x0) * k, y + sag * 4 * k * (1 - k) + Math.sin(t * 0.03 + k * 9 + x0) * 2];
  c.strokeStyle = 'rgba(80,30,90,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  for (let k = 0; k <= 20; k++) c.lineTo(...at(k / 20));
  c.stroke();
  for (let k = 1; k < 14; k++) {
    const [px, py] = at(k / 14);
    c.fillStyle = FESTIVE[k % FESTIVE.length];
    poly(c, [px - 8, py], [px + 8, py], [px + Math.sin(t * 0.07 + k) * 2.5, py + 17]);
  }
}
function waterfall(c: Ctx, x: number, y: number, w: number, len: number, t: number) {
  c.fillStyle = gradient(c, y, y + len, '#d8fbff', 'rgba(190,245,255,0)');
  c.fillRect(x - w / 2, y, w, len);
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 9; i++) {
    const k = ((t * 0.011 * (1 + (i % 3) * 0.2) + hash(i + x) * 1) % 1);
    c.globalAlpha = (1 - k) * 0.8;
    c.fillRect(x - w / 2 + (i / 9) * w, y + k * len * 0.9, w / 14, 24);
  }
  c.globalAlpha = 1;
}
/** Rock hanging under a floating island's grass. */
function island(on: Ctx, x: number, y: number, w: number, d: number, grass: string, rock: string, shade: string) {
  lined(on, 2, (c) => {
    c.fillStyle = rock;
    poly(c, [x - w / 2, y], [x - w * 0.36, y + d * 0.45], [x - w * 0.18, y + d * 0.6], [x - w * 0.04, y + d], [x + w * 0.12, y + d * 0.66], [x + w * 0.33, y + d * 0.42], [x + w / 2, y]);
    c.fillStyle = shade;
    poly(c, [x + w * 0.05, y], [x - w * 0.04, y + d], [x + w * 0.12, y + d * 0.66], [x + w * 0.33, y + d * 0.42], [x + w / 2, y]);
    c.fillStyle = grass;
    c.beginPath();
    c.ellipse(x, y, w / 2 + 5, Math.min(15, w * 0.06), 0, 0, TAU);
    c.fill();
  });
}

// ---------- the three views of the kingdom ----------

const DAY: Paint = { wall: '#fff3e2', shade: '#ecd2cf', roof: '#ff5f7e', roofShade: '#d9406a', glass: '#5b7fd6' };
const DUSK: Paint = { wall: '#c25fae', shade: '#a2469c', roof: '#7a3bb8', roofShade: '#5f2a9c', glass: '#ffe27a' };
const SKY: Paint = { wall: '#ffffff', shade: '#dfe0fb', roof: '#ffc53d', roofShade: '#f29a2e', glass: '#6bb8f0' };

const DAY_MILLS: [number, number, number][] = [[330, 0.62, 0.95], [452, 0.645, 0.72], [-560, 0.655, 0.8]];
const DAY_CASTLE = [-262, 0.63, 1.02] as const;
const DUSK_CASTLE = [292, 0.68, 1.06] as const;

const THEMES: Theme[] = [
  { // Plateau: a sunny day in the kingdom
    sky: ['#2fa8ff', '#7fd4ff', '#d9f6ff', '#fff2c4'],
    layers: [
      { depth: 0.02, live: (c, v) => {
        sun(c, 330, 120, 46, v.t, '#fff3a6', 'rgba(255,250,200,0.28)');
        ['#ff7d7d', '#ffb45e', '#ffe75e', '#7fe08a', '#6cb8ff', '#b48cff'].forEach((color, i) => {
          c.strokeStyle = color;
          c.globalAlpha = 0.4;
          c.lineWidth = 13;
          c.beginPath();
          c.arc(-90, v.h * 0.72, 470 - i * 13, Math.PI, 0);
          c.stroke();
        });
        c.globalAlpha = 1;
        clouds(c, v, 9, 50, v.h * 0.42, '#ffffff', '#cfeaff');
      } },
      { depth: 0.05, paint: (c, v) => peaks(c, v, v.h * 0.63, '#93b8f2', '#ffffff') },
      { depth: 0.09,
        paint: (c, v) => {
          hills(c, v, v.h * 0.64, 1.2, 210, 16, gradient(c, v.h * 0.56, v.h, '#a6e87c', '#57c46a'), '#4c9a52');
          castle(c, DAY_CASTLE[0], v.h * DAY_CASTLE[1], DAY_CASTLE[2], DAY);
          for (const [x, y, s] of DAY_MILLS) windmill(c, x, v.h * y, s);
          const roofs = ['#ff7a5c', '#4d9bff', '#ffb52e', '#b06cf0', '#2fc4a0'];
          for (let i = 0; i < 17; i++) house(c, -40 + i * 26 + hash(i) * 10, v.h * 0.665 + hash(i + 4) * 26, 0.62 + hash(i + 8) * 0.3, '#fff6e6', roofs[i % 5], '#6b8fdc');
        },
        live: (c, v) => {
          banners(c, DAY_CASTLE[0], v.h * DAY_CASTLE[1], DAY_CASTLE[2], v.t, ['#ffd23f', '#4d9bff', '#7fe08a']);
          for (const [x, y, s] of DAY_MILLS) sails(c, x, v.h * y, s, v.t * 0.018 + x);
          if (v.cheer) fireworks(c, v, 5, 60, v.h * 0.4);
          for (const [i, a, b] of [[0, '#ff5d8f', '#ffe27a'], [1, '#4d9bff', '#ffffff'], [2, '#ff9a3d', '#fff0c4']] as const) {
            const span = v.hw * 2 + 200;
            const x = ((hash(i + 80) * span + v.t * (0.18 + i * 0.05)) % span) - span / 2;
            balloon(c, x, 120 + i * 62 + Math.sin(v.t * 0.014 + i * 2) * 13, 1 - i * 0.17, a, b);
          }
          birds(c, v, 7, 180, '#4a6fa5');
        } },
      { depth: 0.2, paint: (c, v) => {
        hills(c, v, v.h * 0.83, 3.4, 170, 18, gradient(c, v.h * 0.76, v.h, '#5fd06a', '#2fa35c'), '#2b8048');
        for (let i = -11; i <= 11; i++) {
          const x = i * 92 + hash(i + 90) * 50;
          tree(c, x, v.h * 0.83 + ridge(x, 3.4, 170, 18), 0.9 + hash(i + 70) * 0.6, i % 4 === 1 ? '#ff8fb6' : '#2f9e58', i % 4 === 1 ? '#ffc2d8' : '#6fd66f');
        }
        for (let i = 0; i < 170; i++) {
          const x = (hash(i + 300) - 0.5) * 2 * v.hw;
          c.fillStyle = ['#ffffff', '#ffe75e', '#ff9ec4'][i % 3];
          dot(c, x, v.h * 0.83 + ridge(x, 3.4, 170, 18) + 14 + hash(i + 500) * 130, 2.6);
        }
      } },
    ],
  },
  { // Flatline: the festival at sunset
    sky: ['#5a48e0', '#b655dc', '#ff6f9f', '#ffb066', '#ffe39a'],
    layers: [
      { depth: 0.02, live: (c, v) => {
        for (let i = 0; i < 46; i++) {
          c.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * Math.sin(v.t * 0.05 + i * 1.9)})`;
          dot(c, (hash(i + 100) - 0.5) * 2 * v.hw, hash(i + 200) * v.h * 0.36, 1.2 + hash(i) * 1.4);
        }
        sun(c, -120, v.h * 0.6, 78, v.t, '#fff2b0', 'rgba(255,235,150,0.16)');
        clouds(c, v, 7, v.h * 0.2, v.h * 0.5, '#ffc2cf', '#f08bb8');
        fireworks(c, v, v.cheer ? 8 : 3, 70, v.h * 0.4);
      } },
      { depth: 0.05, paint: (c, v) => peaks(c, v, v.h * 0.66, '#d36bb5', '#ffc9b8') },
      { depth: 0.09,
        paint: (c, v) => {
          hills(c, v, v.h * 0.68, 0.4, 230, 14, gradient(c, v.h * 0.6, v.h, '#b04fae', '#7a3aa8'), '#6a2f80');
          castle(c, DUSK_CASTLE[0], v.h * DUSK_CASTLE[1], DUSK_CASTLE[2], DUSK);
          const roofs = ['#6a35ad', '#8a3fae', '#5430a0'];
          for (let i = 0; i < 26; i++) house(c, -640 + i * 29 + hash(i) * 12, v.h * 0.7 + hash(i + 4) * 26, 0.7 + hash(i + 8) * 0.4, '#d670b4', roofs[i % 3], '#ffe98f');
        },
        live: (c, v) => {
          banners(c, DUSK_CASTLE[0], v.h * DUSK_CASTLE[1], DUSK_CASTLE[2], v.t, ['#ffd23f', '#4de1ff', '#ff8fb0']);
          ferrisWheel(c, -390, v.h * 0.45, 122, v.t);
          lanterns(c, v, 22);
        } },
      { depth: 0.2,
        paint: (c, v) => {
          hills(c, v, v.h * 0.86, 2.1, 190, 10, gradient(c, v.h * 0.8, v.h, '#8a3fb0', '#5a2a94'), '#4a1f70');
          for (let i = -8; i <= 8; i++) house(c, i * 118 + hash(i + 9) * 40, v.h * 0.87, 1.5 + hash(i + 30) * 0.5, i % 2 ? '#ff8f8a' : '#ffb27a', i % 2 ? '#7d3cc0' : '#c2417f', '#fff2a8');
        },
        live: (c, v) => { for (let i = -4; i < 4; i++) garland(c, i * 236, (i + 1) * 236, v.h * 0.72, 34, v.t); } },
    ],
  },
  { // Drift: the kingdom in the clouds
    sky: ['#1fb5e0', '#6fe0e4', '#c9fbee', '#fff0f7'],
    layers: [
      { depth: 0.02, live: (c, v) => {
        sun(c, -350, 125, 44, v.t, '#fffbe0', 'rgba(255,255,255,0.22)');
        clouds(c, v, 8, 60, v.h * 0.5, '#ffffff', '#c8ecf5');
      } },
      { depth: 0.05,
        paint: (c, v) => {
          for (const [x, y, w] of [[-470, 0.3, 120], [-120, 0.2, 90], [480, 0.25, 150], [120, 0.52, 100]]) {
            island(c, x, v.h * y, w, w * 0.6, '#9be8b0', '#b9b4e6', '#a19bd8');
            tree(c, x - w * 0.2, v.h * y, 0.6, '#ff9cc2', '#ffc9de');
            tree(c, x + w * 0.16, v.h * y, 0.8, '#4fc48a', '#8fe6a8');
          }
        },
        live: (c, v) => { for (const [x, y, w] of [[-430, 0.305, 14], [520, 0.255, 18]]) waterfall(c, x, v.h * y, w, 190, v.t); } },
      { depth: 0.09,
        paint: (c, v) => {
          const y = v.h * 0.56;
          island(c, 250, y, 520, 190, '#7fe08f', '#a79be0', '#8d80cf');
          castle(c, 250, y - 2, 0.98, SKY);
          for (const [x, s] of [[20, 1.1], [54, 0.8], [468, 1], [496, 0.7]]) tree(c, x, y, s, '#ff8fb6', '#ffc2d8');
          island(c, -390, v.h * 0.6, 250, 120, '#8fe89a', '#a79be0', '#8d80cf');
          for (let i = 0; i < 6; i++) house(c, -470 + i * 32, v.h * 0.6, 0.8 + hash(i) * 0.3, '#ffffff', ['#ff7a9c', '#ffb52e', '#4fb0ff'][i % 3], '#6bb8f0');
        },
        live: (c, v) => {
          waterfall(c, 452, v.h * 0.565, 30, 330, v.t);
          waterfall(c, -292, v.h * 0.605, 18, 260, v.t);
          banners(c, 250, v.h * 0.56 - 2, 0.98, v.t, ['#ff5d8f', '#4de1ff', '#ff9a3d']);
          if (v.cheer) fireworks(c, v, 5, 60, v.h * 0.4);
          dragon(c, v, v.h * 0.3);
          birds(c, v, 5, v.h * 0.18, '#4a8fae');
        } },
      { depth: 0.2, live: (c, v) => {
        for (const [y, color, speed] of [[0.86, '#e6f7ff', 0.35], [0.93, '#ffffff', 0.7]] as const) {
          c.fillStyle = color;
          c.beginPath();
          c.rect(-v.hw, v.h * y, v.hw * 2, v.h);
          const step = 74;
          const drift = (v.t * speed) % (step * 4);
          for (let i = -Math.ceil(v.hw / step) - 5; i <= v.hw / step + 1; i++) {
            const x = i * step + drift;
            const r = 40 + hash(((i % 4) + 4) % 4 + y * 10) * 26;
            c.moveTo(x + r, v.h * y);
            c.arc(x, v.h * y + 6, r, 0, TAU);
          }
          c.fill();
        }
      } },
    ],
  },
  DOWNPOUR,
  UNDERTOW,
  SINGULARITY,
  LAGOON,
  BLOSSOM,
  CATNAP,
];

// ---------- drawing ----------

const BELOW = 1.15; // scenery reaches this far down, for when the camera looks lower
const REACH = 1250; // how far the camera can get from the middle of the stage
interface Painted { key: string; images: (HTMLCanvasElement | null)[] }
const painted: Painted[] = []; // the last two screens (the test page shows two at once)

const STILL = 0.07; // how much the low detail picture follows the camera

function paintLayers(stage: number, W: number, H: number, u: number, low: boolean): Painted {
  const key = `${stage} ${W} ${H} ${low}`;
  const have = painted.find((p) => p.key === key);
  if (have) return have;
  const q = Math.min(1, 1920 / W); // far scenery needn't be sharper than this
  let images = THEMES[stage].layers.map((l) => {
    if (!l.paint) return null;
    const hw = W / u / 2 + REACH * l.depth;
    const img = document.createElement('canvas');
    img.width = Math.ceil(hw * 2 * u * q);
    img.height = Math.ceil(H * BELOW * q);
    const c = img.getContext('2d')!;
    c.setTransform(u * q, 0, 0, u * q, img.width / 2, 0);
    l.paint(c, { hw, h: H / u, floor: (H / u) * BELOW, t: 0, cheer: 0 });
    return img;
  });
  if (low) images = [flatten(stage, W, H, u, images)];
  if (painted.length > 1) painted.shift();
  const p = { key, images };
  painted.push(p);
  return p;
}

/** For a picture of its own: what it paints doesn't push out what the game keeps. */
export function apart(draw: () => void) {
  const keep = [...painted];
  draw();
  painted.splice(0, painted.length, ...keep);
}

/** Low detail: the whole view as one still picture, so a frame only has to copy it. */
function flatten(stage: number, W: number, H: number, u: number, images: (HTMLCanvasElement | null)[]): HTMLCanvasElement {
  const theme = THEMES[stage];
  const hw = W / u / 2 + REACH * STILL;
  const img = document.createElement('canvas');
  img.width = Math.ceil(hw * 2 * u);
  img.height = Math.ceil(H * BELOW);
  const c = img.getContext('2d')!;
  c.fillStyle = gradient(c, 0, H * 0.8, ...theme.sky);
  c.fillRect(0, 0, img.width, img.height);
  c.setTransform(u, 0, 0, u, img.width / 2, 0);
  theme.layers.forEach((l, i) => {
    const w = W / u / 2 + REACH * l.depth;
    if (images[i]) c.drawImage(images[i]!, -w, 0, w * 2, (H * BELOW) / u);
    l.live?.(c, { hw: Math.max(hw, w), h: H / u, floor: (H / u) * BELOW, t: 200, cheer: 0 });
  });
  return img;
}

/** `cheer` > 0 just after a KO: the kingdom celebrates. */
export function drawBackground(
  ctx: Ctx, stage: number, W: number, H: number,
  cam: { x: number; y: number }, u: number, time: number, cheer: number, low = false,
) {
  const theme = THEMES[stage];
  const { images } = paintLayers(stage, W, H, u, low);
  if (low) {
    const { width, height } = images[0]!;
    ctx.drawImage(images[0]!, Math.max(W - width, Math.min(0, (W - width) / 2 - cam.x * STILL * u)), Math.max(H - height, Math.min(0, -(cam.y + 100) * STILL * 0.5 * u)));
    return;
  }
  ctx.fillStyle = gradient(ctx, 0, H * 0.8, ...theme.sky);
  ctx.fillRect(0, 0, W, H);
  theme.layers.forEach((l, i) => {
    const hw = W / u / 2 + REACH * l.depth;
    ctx.setTransform(u, 0, 0, u, W / 2 - cam.x * l.depth * u, -(cam.y + 100) * l.depth * 0.5 * u);
    const img = images[i];
    if (img) ctx.drawImage(img, -hw, 0, hw * 2, (H * BELOW) / u);
    l.live?.(ctx, { hw, h: H / u, floor: (H / u) * BELOW, t: time, cheer });
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
