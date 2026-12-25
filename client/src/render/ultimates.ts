// The ultimates: time stops for the fighter's glare, another world opens behind the stage, and something enormous happens in it.
// Like powers.ts, all of it is drawn from the move's frame, so a rollback corrects it by itself.
import { COLORS } from '@stick/shared';
import { ST, ULT_FREEZE, ULT_HITSTOP } from '../sim/constants';
import { drawHeld, HUE, LIGHT, type Arm } from './armory';
import { DAWN, FIELD, FROST, planted, snowfall } from './field';
import { ROSTER } from '../sim/characters';
import { starOf } from '../sim/sim';
import type { Fighter, GameState, MoveDef } from '../sim/types';
import { AMBER, canvas, glow, NEAR_RAIN, once, rain } from './downpour';
import { stamp } from './effects';
import { FONT } from './lettering';
import { hash, poly, TAU, type Ctx } from './paint';
import { SCENES, rehearsal } from './cutscene';
import { crescent, cut, rays, wave } from './cinema';
import { DAWN as LAKE, ring, rings, splash } from './lake';
import { blackSun, DAY, ECLIPSE, NOON } from './noon';
import { AFTERGLOW, dial, EVEN, flakes, gloam, SHADE } from './vesper';
import { EDGE, LIME, MIST } from './sen';
import { ASH, boulder, BOULDERS, CANYON, CHANDELIER, CYAN, DRAPE, DUST, FIRE, firebird, fork, FORKS, GOLD, GREEN, INFERNO, MIDNIGHT, MOON, NIGHT, ORBIT, picture, PINK, ROSE, RUINS, SCALES, SH, SMOKE, STAR, STORM, SUN, SW, TEMPEST, THEATRE, VIOLET, WASTES, WHITE } from './sets';
import { EMBER, glyph, INK, puff, RAGGED, RING } from './jun';
import { ball, face, FIST_SPRITE, flare, LOOK, PINK_SPACE, SPEED, type Pt } from './kj';
import { prepareBackdrop } from './backdrops';
import { blaze as wall, kindling } from './fire';
import { SPRITES } from './moves';
import { blasts } from './knockout';
import { head, paintFor, portrait } from './portrait';
import { POOL } from './gore';
import { ANIMS, STANCE } from './poses';
import { CYAN as BOLT, FIRE as BLAZE, ICE, NIGHT as VOID, HEAT, PALE, SPARK, surge as lightning } from './shinji';
import { DASH, ELEMENT, flame, GRAVITY, lurker, silhouette, spike, thread, twinkle } from './powers';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const out = (t: number) => 1 - (1 - clamp(t)) ** 3;
const GLOWS: Record<string, () => HTMLCanvasElement> = { ace: AMBER, brick: VIOLET, zip: CYAN, volt: CYAN, comet: PINK, twine: GREEN, kj: ROSE, jun: EMBER, shinji: SPARK, arsen: DAWN, sen: LIME, vesper: AFTERGLOW };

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

/** True while a cutscene fills the whole picture. */
export const filming = (s: GameState) => !!starOf(s);

/** Paints what the fighters in this match will need ahead of time, one piece at a time. */
export function prepare(s: GameState, more: Record<string, (() => unknown)[]>) {
  const todo = [...new Set(s.fighters.map((f) => ROSTER[f.char].id))].flatMap((id) => [WORLDS[id].still, ...WORLDS[id].parts, ...SCENES[id].parts, ...RUSH, ...SPRITES[id], ...(more[id] ?? [])]);
  const last = s.fighters.flatMap((f, i) => rehearsal(f, s.fighters[(i + 1) % s.fighters.length]));
  const hurt = s.fighters.flatMap(({ char, color }) => [...(['hurt', 'out'] as const).map((mood) => () => portrait(char, color, mood)), ...blasts(COLORS[color % COLORS.length])]); // or the first knockout stutters
  paintAhead([...last, ...hurt, ...todo]); // from the end to the start: the pictures come when what they are made of is there
}
/** The same for the menus: everybody's own place, while the player is still looking at the title. */
export const prepareMenus = () => paintAhead(ROSTER.flatMap(({ id }) => [() => prepareBackdrop(id), WORLDS[id].still]), 1200);

function paintAhead(todo: (() => unknown)[], wait = 300) {
  const [, warm] = canvas(1, 1);
  const next = () => {
    const until = performance.now() + 7; // no more than half a frame at a time
    if (kindling(7)) while (todo.length && performance.now() < until) {
      const made = todo.pop()?.();
      if (made instanceof HTMLCanvasElement) warm.drawImage(made, 0, 0, 1, 1); // browsers put off the painting until a picture is used
    }
    if (todo.length) setTimeout(next, 24);
  };
  setTimeout(next, wait);
}

// ---------- the other world ----------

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
    still: TEMPEST, parts: [STORM, () => { SCALES(); FORKS.forEach((k) => k()); }], tint: '3,6,26',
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
  still: PINK_SPACE, parts: [FIST_SPRITE], tint: '26,2,16',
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

WORLDS.jun = {
  still: RUINS, parts: [RAGGED, EMBER], tint: '12,4,8',
  live: (c, hw, { fr, f }, time, low) => {
    // More and more of him come over the dunes.
    const b = ROSTER[f.char].body;
    for (let i = 0; i < (low ? 9 : 19); i++) {
      const k = clamp((fr - 16 - i * 2.2) / 9), side = i % 2 ? 1 : -1, far = hash(i + 4);
      if (!k) continue;
      c.save();
      c.translate(side * hw * (0.14 + 0.82 * hash(i + 11)), 652 + far * 56 + 46 * (1 - out(k)));
      c.scale(0.9 + far, 0.9 + far);
      lurker(c, b, STANCE.jun, 0, 0, -side, k);
      c.restore();
    }
    for (let i = 0; i < (low ? 14 : 46); i++) { // sand on the wind
      const l = 60 + hash(i) * 260, y = 420 + 300 * hash(i + 8) ** 0.6, x = hw - ((time * (9 + hash(i + 3) * 22) + hash(i + 5) * 4000) % (2 * hw + l));
      c.fillStyle = `rgba(255,206,150,${0.08 + 0.2 * hash(i + 1)})`;
      c.fillRect(x, y + Math.sin(time * 0.05 + i) * 6, l, 1 + hash(i + 2) ** 3 * 4);
    }
  },
};

WORLDS.arsen = {
  still: FIELD, parts: [FROST, DAWN], tint: '16,14,52',
  live: (c, hw, { fr }, time, low) => {
    if (fr > 14 && fr < 60) { const k = Math.min(1, (fr - 14) / 20) * Math.min(1, (60 - fr) / 8); glow(c, DAWN, 0, 620, 900, 0.7 * k); } // they all feel that he has called
    snowfall(c, -hw, hw, 720, time, low ? 40 : 130);
  },
};
/** The lake his cutscene is on, seen from the stage: the shore is half way up. */
const SHORE = 380, WATER = picture(['#2a5b72', '#2a5b72'], (c) => c.drawImage(LAKE(), SW / 2 - 640 * (SH / 390), 0, 1200 * (SH / 390), SH));
WORLDS.sen = {
  still: WATER, parts: [MIST], tint: '8,40,56',
  live: (c, hw, { fr, age }, time, low) => {
    const pull = fr > 60 ? 0.6 : 0.6 * clamp((fr - 6) / 40) ** 2; // he breathes in, and the mist goes with it
    for (let i = 0; i < (low ? 5 : 12); i++) { const x = (((hash(i) * 2.6 * hw + time * (0.3 + 0.5 * hash(i + 4))) % (2.6 * hw)) - 1.3 * hw) * (1 - pull), r = 190 + 200 * hash(i + 8); c.globalAlpha = 0.34 * (1 - pull * 0.5); c.drawImage(MIST(), x - r, SHORE + 20 + 60 * hash(i + 12) - r * 0.2, r * 2, r * 0.4); }
    c.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const q = (time * 0.006 + i / 4) % 1; ring(c, (hash(i + 20) - 0.5) * hw * 1.7, 470 + 60 * i, 150 * q, 0.5 * (1 - q), 2); } // something fell in, a while ago
    const line = fr >= 52 && fr < 64 ? 1 - (fr - 52) / 12 : age >= 0 ? clamp(1 - age / 26) : 0; // and then everything has a line through it
    if (line > 0) cut(c, 0, SHORE + 4, 0, (age >= 0 ? 34 : 15) * line, 1, EDGE, hw * 1.4);
  },
};
/** His road, seen from the stage: at noon, and when he has had enough of it. The sun is where twelve is, on a clock as large as the sky. */
const roadside = (img: () => HTMLCanvasElement) => picture([DAY.sky[0], DAY.sky[0]], (c) => c.drawImage(img(), SW / 2 - 600 * (SH / 390), 56, 1200 * (SH / 390), SH));
const LIT_ROAD = roadside(NOON), BLACK_ROAD = roadside(ECLIPSE);
WORLDS.vesper = {
  still: LIT_ROAD, parts: [BLACK_ROAD, AFTERGLOW, SHADE], tint: '26,22,8',
  live: (c, hw, u, time, low) => {
    const s = Math.max(1, (hw * 2) / SW), dark = u.mv.grab ? clamp((u.fr - 8) / 38) ** 1.6 : u.fr <= (u.mv.lead ?? 0) ? 1 : 0, y = SH - (SH - 119) * s;
    if (dark > 0) { c.globalAlpha = dark; c.drawImage(BLACK_ROAD(), (-SW / 2) * s, SH - SH * s, SW * s, SH * s); c.globalAlpha = 1; }
    if (dark <= 0) { glow(c, AFTERGLOW, 0, y, 520, 0.9); return; }
    glow(c, AFTERGLOW, 0, y, 330 * s, 0.7);
    const R = 400, cy = y + R; // the hours, and what points at the one it is
    for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i / 12) * TAU, lit = clamp(dark * 13 - i), w = i % 3 ? 5 : 9, [ca, sa] = [Math.cos(a), Math.sin(a)]; if (!i || lit <= 0) continue; c.globalAlpha = 0.75 * lit; c.fillStyle = EVEN[i % 3 ? 0 : 1]; poly(c, [ca * (R - 34) - sa * w, cy + sa * (R - 34) + ca * w], [ca * (R + 34) - sa * w * 0.4, cy + sa * (R + 34) + ca * w * 0.4], [ca * (R + 34) + sa * w * 0.4, cy + sa * (R + 34) - ca * w * 0.4], [ca * (R - 34) + sa * w, cy + sa * (R - 34) - ca * w]); }
    c.globalAlpha = 1;
    blackSun(c, 0, y, 47 * s, time / 60, dark);
    for (let i = 0; i < (low ? 10 : 34); i++) { const q = (time * (0.004 + 0.006 * hash(i)) + hash(i + 5)) % 1, a = hash(i + 9) * TAU, d = 900 * (1 - q) ** 1.5 + 50, l = 60 * (1 - q) + 8; c.globalAlpha = dark * q * 0.8; c.fillStyle = i % 3 ? EVEN[1] : '#d99a3a'; const [px, py, ca, sa] = [Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a), Math.sin(a)]; poly(c, [px, py], [px + ca * l - sa * 1.8, py + sa * l + ca * 1.8], [px + ca * l * 1.8, py + sa * l * 1.8], [px + ca * l + sa * 1.8, py + sa * l - ca * 1.8]); } // the light goes where it is wanted
    c.globalAlpha = 1;
  },
};
WORLDS.shinji = {
  still: WASTES, parts: [ASH, SPARK, HEAT], tint: '10,8,6',
  live: (c, hw, { fr }, time, low) => {
    for (const [y, h, sp, a] of [[-60, 300, 0.7, 0.8], [90, 220, 1.4, 0.6]]) { c.globalAlpha = a; for (let x = -hw - ((time * sp) % 820); x < hw; x += 820) c.drawImage(ASH(), x, y, 821, h); }
    c.globalAlpha = 1;
    for (let i = 0; i < (low ? 14 : 44); i++) { // dust on the wind
      const l = 60 + hash(i) * 280, y = 400 + 320 * hash(i + 8) ** 0.6, x = hw - ((time * (8 + hash(i + 3) * 24) + hash(i + 5) * 4000) % (2 * hw + l));
      c.fillStyle = `rgba(255,220,170,${0.07 + 0.18 * hash(i + 1)})`;
      c.fillRect(x, y + Math.sin(time * 0.05 + i) * 6, l, 1 + hash(i + 2) ** 3 * 4);
    }
    if (fr < 29) { c.fillStyle = 'rgba(4,3,4,0.45)'; c.fillRect(-hw, 0, hw * 2, 720); return; }
    const up = out((fr - 29) / 16), seed = Math.floor(time / 5); // he gets up, and the whole sky feels it
    if (fr <= 52) {
      c.fillStyle = 'rgba(3,40,54,0.55)'; c.globalAlpha = up; c.fillRect(-hw, 0, hw * 2, 720); c.globalAlpha = 1;
      glow(c, SPARK, 0, 600, 1000 * up, 0.8); glow(c, HEAT, 0, 640, 420 * up, 0.9);
      for (let i = 0; i < (low ? 3 : 7); i++) if (hash(seed + i * 7) > 0.35) { const x = (hash(seed + i) - 0.5) * hw * 2; lightning(c, x, -20, x + (hash(seed + i + 3) - 0.5) * 260, 610, seed + i, 30 * up); }
      return;
    }
    c.fillStyle = 'rgba(3,58,74,0.82)'; c.fillRect(-hw, 0, hw * 2, 720); // and then the whole world is the color of his lightning
    for (let i = 0; i < (low ? 16 : 40); i++) { const l = 300 + hash(i) * 800, x = hw - ((time * (70 + hash(i + 3) * 70) + hash(i + 5) * 4000) % (2 * hw + l)); c.globalAlpha = 0.2 + hash(i + 1) * 0.6; c.fillStyle = i % 3 ? BOLT : ICE; c.fillRect(x, 720 * hash(i + 8), l, 1 + hash(i + 2) ** 3 * 8); }
    c.globalAlpha = 1;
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

// ---------- what brings it on, and what is left when the cutscene is over ----------

type Set = (c: Ctx, u: Ult, time: number, front: boolean, gone: number) => void;
/** Before anybody is caught: 0 to 1 while time stands still, then how many frames the catch has gone on. */
const windup = (u: Ult) => [clamp(u.fr / 42), u.fr - 52] as const;
const HIT: Pt = [50, -42]; // where the last blow landed

const blaze: Set = (c, u, time, front, gone) => {
  const [k, on] = windup(u);
  if (u.mv.grab) {
    if (front) { if (on > 16) for (let i = 0; i < 8; i++) flame(c, (hash(i) - 0.5) * 50, -8 - i * 9, 14 * (1 - clamp((on - 16) / 20)), -Math.PI / 2, time + i * 9, ELEMENT.ace, 2); return; }
    glow(c, AMBER, 0, -40, 90 + 170 * k, 0.9);
    if (on < 0) { // it climbs up around him
      for (let i = 0; i < 16; i++) { const t = (time * 0.022 + i / 16) % 1, a = t * 9 + i * 0.4; flame(c, Math.cos(a) * 58 * (1.1 - t * 0.6), 4 - t * 150 * k, 17 * k * (1 - t * 0.5), -Math.PI / 2 - Math.cos(a) * 0.5, time + i * 5, ELEMENT.ace, 2.2); }
      return;
    }
    if (on < 24) for (let i = 9; i > 0; i--) flame(c, -i * 26, -42 + Math.sin(i + time * 0.4) * 12, 40 * (1 - i / 11), Math.PI, time + i * 3, ELEMENT.ace, 2.6);
    if (on < 22) firebird(c, 6, -46, 0.62 * clamp(on / 3), 0, time);
    return;
  }
  const r = out(u.age / 9);
  if (front) { for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.02 + (i / 15) * 0.6), d = 90 + 320 * r * (0.5 + hash(i)); flame(c, HIT[0] + Math.cos(a) * d, HIT[1] + Math.sin(a) * d * 0.7, 34 * (1 - gone), a, time + i * 7, ELEMENT.ace, 3); } return; }
  c.globalAlpha = 1 - gone * gone;
  const R = 330 * r;
  c.save(); c.translate(...HIT); c.rotate(time * 0.03); c.drawImage(SUN(), -R, -R, R * 2, R * 2); c.restore();
  for (const [i, m] of [1.1, 1.8].entries()) c.drawImage(stamp('ring', ELEMENT.ace[1 + i]), HIT[0] - R * m, HIT[1] - R * m, R * m * 2, R * m * 2);
};

const collapse: Set = (c, u, time, front, gone) => {
  const [k, on] = windup(u);
  if (u.mv.grab) {
    const open = on < 0 ? k : 1 - clamp((on - 14) / 16);
    if (!front) {
      glow(c, VIOLET, 0, -60, 60 + 260 * open, 0.9);
      if (on >= 0) { // the ground around him loses its hold on everything
        c.fillStyle = 'rgba(24,8,48,0.5)'; c.beginPath(); c.arc(0, -60, 190 * out(on / 5) * open, 0, TAU); c.fill();
        for (let i = 0; i < 4; i++) { const t = (on * 0.05 + i / 4) % 1; c.strokeStyle = GRAVITY[i % 3]; c.lineWidth = 2 + 5 * t; c.globalAlpha = open * Math.sin(t * Math.PI); c.beginPath(); c.arc(0, -60, 205 * (1 - t), 0, TAU); c.stroke(); }
        c.globalAlpha = 1;
      }
    }
    for (let i = 0; i < 12; i++) { const a = i * 1.3 + time * (0.05 + 0.04 * k), deep = Math.sin(a); if (deep > 0 !== front) continue; const d = (on < 0 ? 210 - 110 * k : 100 + 60 * Math.sin(on * 0.4)); boulder(c, i, Math.cos(a) * d, -20 - 110 * k * hash(i + 2) + deep * 18, (7 + (i % 4) * 5) * open, a * 2); }
    return;
  }
  if (!front) { glow(c, VIOLET, HIT[0], -30, 420 * (1 - gone), 0.9); for (const m of [1, 1.7]) { const R = 260 * m * out(u.age / 12); c.globalAlpha = 1 - gone; c.drawImage(stamp('ring', GRAVITY[m > 1 ? 1 : 2]), HIT[0] - R, -R * 0.3, R * 2, R * 0.6); } return; }
  for (let i = 0; i < 9; i++) { const far = i - 1; spike(c, 60 + far * 48, 0, 50, (170 - Math.abs(far - 2) * 18) * out((u.age - i * 1.4) / 5) * clamp((46 - u.age) / 14), 0.35 + far * 0.05, i); }
  for (let i = 0; i < 14; i++) boulder(c, i, HIT[0] + (hash(i) - 0.3) * 46 * u.age * 0.3, -u.age * (3 + hash(i + 3) * 11) + u.age * u.age * 0.22, (7 + hash(i + 6) * 14) * (1 - gone), u.age * 0.1 + i);
};

const dusk: Set = (c, u, time, front, gone) => {
  const [k, on] = windup(u);
  if (u.mv.grab) {
    if (front) return;
    if (on < 0) { // shadows of him step out and lean into the run
      glow(c, CYAN, 0, -40, 160 * k, 0.6);
      for (let i = 1; i <= 4; i++) silhouette(c, ROSTER[u.f.char].body, DASH, (i % 2 ? -1 : 1) * i * 19 * k, 0, 1, i % 2 ? '#0c1330' : ELEMENT.zip[0], 0.75 * k, true);
      return;
    }
    const w = 1 - clamp(on / 16), back = Math.abs(u.f.x - u.ox); // one line to where he is now
    c.fillStyle = ELEMENT.zip[1]; poly(c, [-back - 60, -46], [0, -46 - 15 * w], [90, -46], [0, -46 + 15 * w]);
    c.fillStyle = '#ffffff'; poly(c, [-back - 40, -46], [0, -46 - 7 * w], [70, -46], [0, -46 + 7 * w]);
    return;
  }
  if (!front) { glow(c, CYAN, ...HIT, 420 * (1 - gone), 0.8); return; }
  for (let i = 0; i < 7; i++) { // every wound at once
    const t = clamp((u.age - i * 0.6) / 5), a = i * 0.47 - 1.2, l = 620 * t, w = (17 - i) * (1 - gone), [ca, sa] = [Math.cos(a), Math.sin(a)];
    for (const [col, m] of [[ELEMENT.zip[1], 1.6], ['#ffffff', 0.8]] as const) { c.fillStyle = col; poly(c, [HIT[0] - ca * l, HIT[1] - sa * l], [HIT[0] - sa * w * m, HIT[1] + ca * w * m], [HIT[0] + ca * l, HIT[1] + sa * l], [HIT[0] + sa * w * m, HIT[1] - ca * w * m]); }
  }
  crescent(c, ...HIT, 210 + u.age * 5, -2.4, 0.9, 60, out(u.age / 6), gone, [ELEMENT.zip[0], ELEMENT.zip[1], '#ffffff']);
};

const surge: Set = (c, u, time, front, gone) => {
  const [k, on] = windup(u), n = Math.floor(time / 5);
  if (u.mv.grab) {
    if (!front) { glow(c, CYAN, 0, -44, 70 + 170 * k, 0.9); return; }
    if (on < 0) { for (let i = 0; i < 5; i++) { const a = hash(n + i) * TAU, d = 30 + 90 * k * hash(n + i + 5); fork(c, 0, -44, Math.cos(a) * d, -44 + Math.sin(a) * d, 5 * k, n + i); } return; }
    if (on > 18) return;
    for (let i = 0; i < 4; i++) fork(c, 16, -46, 345 * out(on / 3), -46 + (hash(n + i) - 0.5) * 70, 15 * (1 - on / 19) + 2, n * 3 + i); // the lash
    glow(c, WHITE, 345 * out(on / 3), -46, 90, 0.9);
    return;
  }
  if (!front) { glow(c, CYAN, HIT[0], -200, 620 * (1 - gone), 1); return; }
  if (u.age < 30) for (let i = 0; i < 5; i++) fork(c, HIT[0] + (hash(n + i) - 0.5) * 150, -1300, HIT[0] + (hash(n + i + 5) - 0.5) * 50, 0, (i ? 12 : 44) * (1 - u.age / 30), n + i * 3);
  for (let i = 0; i < 7; i++) { const a = -Math.PI * hash(n + i), d = 330 * out(u.age / 8); fork(c, ...HIT, HIT[0] + Math.cos(a) * d, HIT[1] + Math.sin(a) * d * 0.7, 7 * (1 - gone), n * 5 + i); }
};

const morning: Set = (c, u, time, front, gone) => {
  const [k, on] = windup(u);
  if (u.mv.grab) {
    if (front) { if (on < 0) for (let i = 0; i < 14; i++) { const t = (time * 0.02 + hash(i)) % 1, a = i * 2.4 + t * 3, d = 190 * (1 - t); twinkle(c, Math.cos(a) * d, -46 + Math.sin(a) * d * 0.8, 17 * k * Math.sin(t * Math.PI), time * 0.1 + i, i % 3 ? ELEMENT.comet[1] : '#ffffff'); } return; }
    glow(c, PINK, 0, -44, 80 + 160 * k, 0.9);
    if (on < 0 || on > 26) return;
    const a = Math.atan2(u.mv.grab && on < 9 ? 16 : -17, on < 9 ? -14 : -22); // straight back along the way he came
    flame(c, 0, -44, 48 * (1 - clamp((on - 18) / 9)), a, time, ELEMENT.comet, 9);
    for (let i = 0; i < 9; i++) twinkle(c, Math.cos(a) * i * 40 + Math.sin(i * 3) * 24, -44 + Math.sin(a) * i * 40 + Math.cos(i * 5) * 24, 24 * (1 - i / 10), time * 0.2 + i, i % 2 ? ELEMENT.comet[1] : '#ffffff');
    return;
  }
  if (!front) { glow(c, PINK, ...HIT, 700 * out(u.age / 10) * (1 - gone), 1); glow(c, GOLD, ...HIT, 420 * out(u.age / 6) * (1 - gone), 1); return; }
  twinkle(c, ...HIT, 760 * out(u.age / 5) * (1 - gone), 0.2, '#ffffff');
  for (let i = 0; i < 18; i++) { const a = i * 0.7, d = 420 * out(u.age / 24) * (0.4 + hash(i)); twinkle(c, HIT[0] + Math.cos(a) * d, HIT[1] + Math.sin(a) * d, 40 * (1 - gone), time * 0.2 + i, ELEMENT.comet[1 + (i % 2)]); }
};

const strings: Set = (c, u, time, front, gone) => {
  const [k, on] = windup(u);
  if (u.mv.grab) {
    if (!front) { glow(c, GREEN, 0, -46, 60 + 140 * k, 0.8); return; }
    if (on < 0) { for (let i = 0; i < 9; i++) { const a = i * 0.7 + time * 0.03, d = 30 + 80 * k; thread(c, 0, -46, Math.cos(a) * d, -46 + Math.sin(a) * d * 0.9, 20 * Math.sin(time * 0.1 + i), 1.2); } return; }
    if (on > 26) return;
    const far = 440 * out(on / 5), loose = clamp((on - 12) / 14);
    for (let i = 0; i < 9; i++) thread(c, 12, -50, far, -50 + (i - 4) * 17 * (far / 440), (i % 2 ? 1 : -1) * (6 + 50 * loose), 2.2 * (1 - loose) + 0.2);
    return;
  }
  if (!front) { glow(c, GREEN, ...HIT, 460 * (1 - gone), 0.8); return; }
  for (let i = 0; i < 30; i++) { // every thread flies loose
    const a = hash(i) * TAU, d = (60 + hash(i + 3) * 420) * out(u.age / 14), l = 60 + hash(i + 6) * 110, b = a + (hash(i + 9) - 0.5) * 2.2, [x, y] = [HIT[0] + Math.cos(a) * d, HIT[1] + Math.sin(a) * d + u.age * u.age * 0.14];
    thread(c, x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, 24 * Math.sin(u.age * 0.2 + i), 1.5 * (1 - gone) + 0.1);
  }
  c.fillStyle = '#ffffff';
  for (const s of [-1, 1]) poly(c, [HIT[0] - 700 * out(u.age / 5), HIT[1] - s * 260], [HIT[0], HIT[1] - 13 * (1 - gone)], [HIT[0] + 700 * out(u.age / 5), HIT[1] + s * 260], [HIT[0], HIT[1] + 13 * (1 - gone)]);
};

// ---------- the twenty-first ----------

const flex: Set = (c, u, time, front) => {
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
      const y = top + 6 + i * 4, l = 12 + hash(i + Math.floor(time / 5) * 5) * 54;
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
    const w = 210 * (1 - gone * 0.8), seed = Math.floor(time / 5);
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

// ---------- no more games ----------

const pack: Set = (c, u, time, front) => {
  const { fr, age, mv, f } = u, b = ROSTER[f.char].body, [red, gold] = ELEMENT.jun;
  if (mv.grab) {
    if (fr <= 52) {
      const k = clamp(fr / 40);
      if (front) { for (const s of [-1, 0, 1]) puff(c, s * 62, -14, 40, (fr - 12 - Math.abs(s) * 5) / 30, s + 4); return; }
      c.fillStyle = INK; c.beginPath(); c.ellipse(0, 1, 190 * out(k), 15 * out(k), 0, 0, TAU); c.fill(); // his shadow is wider than he is
      glow(c, EMBER, 0, -44, 70 + 90 * k, 0.7);
      RING.forEach((id, i) => { // everything he knows
        const q = clamp((fr - 6 - i * 3) / 7), a = (i / 8) * TAU - Math.PI / 2 + time * 0.008;
        if (!q) return;
        c.save(); c.globalAlpha = q * 0.95; c.translate(Math.cos(a) * 128, -54 + Math.sin(a) * 104); c.scale(f.facing, 1); glyph(c, id, 0, 0, 38 * (1.6 - 0.6 * q), gold, q); c.restore();
      });
      for (const [i, s] of [-1, 1, -2, 2, -3, 3].entries()) { const q = out((fr - 14 - i * 4) / 9); if (q > 0) lurker(c, b, STANCE.jun, s * 40 * q, 0, 1, Math.min(1, q * 1.5)); } // and there he is again
      return;
    }
    // They all run at once.
    const far = Math.abs(f.x - u.ox) + 60, gone = clamp((fr - 66) / 26);
    if (gone >= 1) return;
    c.globalAlpha = 1 - gone;
    if (!front) {
      for (const [i, y] of [-66, -50, -34, -18].entries()) { c.fillStyle = [red, INK, INK, red][i]; poly(c, [10, y - 9], [-far * (0.7 + 0.3 * hash(i + Math.floor(time / 5))), y], [10, y + 9]); }
      for (let i = 6; i > 0; i--) lurker(c, b, DASH, -i * Math.min(52, far / 7) - 8, i % 2 ? -5 * i : 2, 1, 1 - gone);
      for (const y of [-52, -47]) { c.fillStyle = y < -50 ? gold : '#ffffff'; poly(c, [30, y - 1.6], [-far, y + 2], [30, y + 1.6]); } // their eyes
    } else {
      for (let i = 0; i < 3; i++) crescent(c, 18, -40, 62 - i * 14, -1.5 + i * 0.1, 1.4 - i * 0.1, 15 - i * 3, 1, gone, [red, gold, '#ffffff']);
      for (let i = 0; i < 12; i++) { const y = -84 + i * 8, l = 30 + hash(i + Math.floor(time / 5) * 5) * 90; c.fillStyle = i % 3 ? '#ffffff' : gold; poly(c, [-6, y - 1.4], [-l, y], [-6, y + 1.4]); }
    }
    c.globalAlpha = 1;
    return;
  }
  // Both palms are still out. What was in front of them is on its way.
  if (age < 0 || age > 46) return;
  const x = 56, y = -44, k = out(age / 7), gone = clamp((age - 14) / 30);
  c.globalAlpha = 1 - gone;
  if (!front) {
    c.drawImage(RAGGED(), x + 40 - 620 * k, y - 330 * k, 1240 * k, 660 * k);
    glow(c, EMBER, x + 60, y, 560 * k, 1);
    c.save(); c.translate(x + 150, y - 60); c.scale(f.facing, 1); glyph(c, '击', 0, 0, 340 * (1.25 - 0.25 * k), INK, clamp(age / 5)); c.restore();
    return;
  }
  for (const [i, m] of [1, 1.8, 3].entries()) { const R = 230 * m * k; c.drawImage(stamp('ring', i === 1 ? gold : '#ffffff'), x + i * 130 * k - R * 0.32, y - R, R * 0.64, R * 2); }
  if (age < 22) { const R = 700 + age * 40; c.globalAlpha = 1 - age / 22; c.drawImage(SPEED[Math.floor(age / 3) % 3](), x - R, y - R, R * 2, R * 2); }
  c.globalAlpha = 1 - gone;
  flare(c, x, y, 58 * (1 - gone), 1500 * k, '255,190,60');
  c.globalAlpha = 1;
};

// ---------- enough ----------

const enough: Set = (c, u, time, front) => {
  const { fr, age, mv, f } = u, b = ROSTER[f.char].body, seed = Math.floor(time / 5);
  if (mv.grab) {
    if (fr <= 52) { // on his knees, over his own blood; and then he gets up
      const lit = clamp((fr - 29) / 5), k = out((fr - 29) / 14), low = clamp(1 - fr / 60);
      if (!front) {
        c.save(); c.globalAlpha = 0.95; c.drawImage(POOL[1](), 0, 0, 160, 46, -58, -5, 128, 22); c.restore();
        if (!lit) return;
        glow(c, HEAT, 0, -44, 60 + 220 * k, 1);
        rays(c, 0, -44, fr < 34 ? VOID : BLAZE, fr >> 2, 190 + 160 * k);
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lightning(c, s * 10, -4, s * (60 + 70 * hash(seed + i)), -2 - 44 * hash(seed + i * 3) * (i % 2), seed + i, 7);
        for (let i = 0; i < 16; i++) { const q = (time * 0.035 + hash(i)) % 1; cut(c, (hash(i + 4) - 0.5) * 190, -210 * q, -Math.PI / 2, 2.2 * (1 - q), 1, [i % 3 ? BLAZE : '#ffffff'], 26); } // the ground lets go of its dust
        return;
      }
      if (low > 0 && fr < 26) { c.fillStyle = '#8e0b19'; const y = -30 + ((fr * 2.6) % 30); c.beginPath(); c.ellipse(24, y, 1.7, 3.4, 0, 0, TAU); c.fill(); } // it drips
      if (!lit) return;
      if (fr < 41) { const q = 1 - (fr - 29) / 12; c.save(); c.globalAlpha = q; silhouette(c, b, ANIMS.shinji.ult.keys[4][1], 0, 0, 1, '#ffffff', 1); c.restore(); flare(c, 2, -46, 30 * q, 900 * q, '255,190,80'); for (const m of [1, 1.8]) wave(c, 0, -44, (1 - q) * 210 * m, 9 * q + 0.4, m > 1 ? BOLT : '#ffffff'); }
      for (let i = 0; i < 5; i++) { const a = hash(seed * 3 + i) * TAU; lightning(c, Math.cos(a) * 14, -40 + Math.sin(a) * 24, Math.cos(a + 0.6) * 58, -40 + Math.sin(a + 0.6) * 62, seed + i, 6); }
      if (fr > 43) { const q = (fr - 43) / 9; cut(c, 26, -46, 0, 5 * q, 1, [BOLT, '#ffffff'], 200 * q); twinkle(c, 26, -46, 40 * q, time * 0.05, '#ffffff'); } // his eyes
      return;
    }
    // One line, from where he was to wherever he likes.
    const far = Math.abs(f.x - u.ox) + 80, gone = clamp((fr - 66) / 26);
    if (gone >= 1) return;
    c.globalAlpha = 1 - gone;
    if (!front) {
      glow(c, SPARK, -far * 0.4, -38, 80 + far * 0.8, 0.9);
      for (const [color, w] of [['#0d6c98', 34], [BOLT, 24], ['#ffffff', 13]] as const) { c.fillStyle = color; poly(c, [22, -38 - w], [-far, -38 - w * 0.2], [-far - 60, -38], [-far, -38 + w * 0.2], [22, -38 + w], [44, -38]); }
      for (let i = 1; i < 6; i++) silhouette(c, b, ANIMS.shinji.ult.keys[8][1], -i * Math.min(70, far / 6), 0, 1, i % 2 ? ICE : BOLT, 0.8 - i * 0.13, false);
    } else for (let i = 0; i < 5; i++) lightning(c, 20, -38 + (hash(seed + i) - 0.5) * 60, -far * (0.4 + 0.6 * hash(seed + i * 3)), -38 + (hash(seed + i * 5) - 0.5) * 110, seed + i, 13);
    c.globalAlpha = 1;
    return;
  }
  // The punch is still going.
  if (age < 0 || age > 46) return;
  const x = 56, y = -44, k = out(age / 7), gone = clamp((age - 14) / 30);
  c.globalAlpha = 1 - gone;
  if (!front) {
    glow(c, HEAT, x + 60, y, 620 * k, 1);
    rays(c, x + 40, y, BLAZE, age >> 2, 560 * k); rays(c, x + 40, y, '#ffffff', (age >> 2) + 1, 400 * k);
    for (const [color, w] of [['#a84a00', 96], [BLAZE, 66], [PALE, 40], ['#ffffff', 22]] as const) { c.fillStyle = color; const h = w * (1 - gone); poly(c, [x - 20, y], [x + 160 * k, y - h], [x + 2200 * k, y - h * 0.5], [x + 2200 * k, y + h * 0.5], [x + 160 * k, y + h]); }
    return;
  }
  for (const [i, m] of [1, 1.8, 3].entries()) { const R = 240 * m * k; c.drawImage(stamp('ring', ['#ffffff', BLAZE, BOLT][i]), x + i * 130 * k - R * 0.32, y - R, R * 0.64, R * 2); }
  for (let i = 0; i < 7; i++) lightning(c, x, y, x + (300 + 500 * hash(seed + i)) * k, y + (hash(seed + i * 3) - 0.5) * 520 * k, seed + i, 18 * (1 - gone));
  if (age < 22) { const R = 700 + age * 40; c.globalAlpha = 1 - age / 22; c.drawImage(SPEED[Math.floor(age / 3) % 3](), x - R, y - R, R * 2, R * 2); }
  c.globalAlpha = 1 - gone;
  flare(c, x, y, 60 * (1 - gone), 1500 * k, '255,190,70');
  c.globalAlpha = 1;
};

/** What comes out of the ground when Arsen opens his hands: [how far away, which, how it leans, on which frame]. */
const RISEN: [number, Arm, number, number][] = [[-58, 'katana', 9, 7], [70, 'longsword', -7, 9], [-104, 'scythe', -10, 12], [122, 'staff', 8, 14], [-160, 'greatsword', -8, 17], [178, 'greatsword', 10, 19], [-214, 'trident', 6, 21], [236, 'gun', -8, 23], [-268, 'longsword', 9, 25], [296, 'scythe', 7, 27]];
/** Everything he owns stands up around him. He takes the trident, and it goes straight ahead. */
const armory: Set = (c, u, time, front) => {
  const { fr, age, mv, f } = u;
  if (mv.grab) {
    if (fr <= 60) {
      if (front) return;
      const k = clamp((fr - 6) / 12) * clamp((60 - fr) / 10);
      glow(c, DAWN, 0, -10, 330 * k, 0.9);
      for (const [x, arm, lean, at] of RISEN) {
        const up = out((fr - at) / 9), size = 1.05 + Math.abs(x) * 0.0012; if (up <= 0) continue;
        const [deep, mid, hot] = HUE[arm], shine = clamp(1 - (fr - at) / 26);
        for (const [color, w] of [[deep, 9], [mid, 5], [hot, 2]] as const) cut(c, x, -120, -Math.PI / 2, w * shine, 1, [color], 170); // it answers
        glow(c, LIGHT[arm], x, -34, 70, 0.35 + 0.65 * shine);
        c.save(); c.beginPath(); c.rect(x - 160, -260, 320, 261); c.clip(); c.translate(0, 128 * size * (1 - up)); planted(c, arm, x, 0, size, lean, 0, undefined, false); c.restore();
        for (let i = 0; i < 5; i++) { const q = clamp((fr - at) / 20), a = -Math.PI * (0.15 + 0.7 * hash(i + x)), d = (12 + 34 * hash(i + at)) * out(q); c.globalAlpha = (1 - q) * 0.9; c.fillStyle = i % 2 ? '#eef2ff' : '#a9b4ee'; c.beginPath(); c.arc(x + Math.cos(a) * d, Math.sin(a) * d * 0.8 + 16 * q * q, 5 * (1 - q * 0.6), 0, TAU); c.fill(); }
        c.globalAlpha = 1;
      }
      return;
    }
  }
  if (mv.grab) { // the throw
    const n = fr - 52, x = 60 + n * 58, gone = clamp((n - 9) / 14);
    if (!front || gone >= 1) return;
    c.globalAlpha = 1 - gone;
    for (const [i, color] of HUE.trident.entries()) cut(c, x - 150, -44, 0, 9 - i * 3, 1, [color], 240);
    for (let i = 0; i < 3; i++) { const q = clamp(n / 14 - i * 0.12); c.globalAlpha = (1 - q) * (1 - gone); wave(c, 70 + i * 70, -44, 7 + 7 * q, 4 * (1 - q) + 0.3, i ? HUE.trident[1] : '#ffffff', 3.4); }
    c.globalAlpha = 1 - gone;
    drawHeld(c, { arm: 'trident', at: 6, ang: 0 }, { x, y: -44 }, 1, { rot: 0, turn: 0 });
    c.globalAlpha = 1;
    return;
  }
  // The fire is still going, and so is whoever was in front of it.
  if (age < 0 || age > 46) return;
  const k = out(age / 8), gone = clamp((age - 16) / 30);
  c.globalAlpha = 1 - gone;
  if (!front) {
    glow(c, FIRE, 160, -40, 760 * k, 1);
    rays(c, 90, -40, '#ff8a24', age >> 2, 620 * k); rays(c, 90, -40, '#fff0c0', (age >> 2) + 1, 420 * k);
    for (const [color, w] of [[HUE.greatsword[0], 120], [HUE.greatsword[1], 84], ['#ffd23f', 52], ['#ffffff', 24]] as const) { c.fillStyle = color; const h = w * (1 - gone * 0.8); poly(c, [40, -44], [190 * k, -44 - h * 1.5], [2200 * k, -44 - h * 0.7], [2200 * k, -44 + h * 0.4], [190 * k, -44 + h * 0.6]); }
    wall(c, 6, 150 * (1 - gone), time, 60, 60 + 1700 * k, 1);
    for (const [x, arm, lean] of RISEN) if (x < 0 || x > 200) planted(c, arm, x, 0, 1.05 + Math.abs(x) * 0.0012, lean, 0, undefined, false);
    return;
  }
  for (const [i, m] of [1, 1.8, 3].entries()) { const R = 230 * m * k; c.drawImage(stamp('ring', ['#ffffff', '#ffb040', HUE.greatsword[0]][i]), 70 + i * 120 * k - R * 0.32, -44 - R, R * 0.64, R * 2); }
  crescent(c, 10, -44, 250 * k, -2.6, 0.5, 60 * (1 - gone), out((age + 3) / 6), clamp((age - 8) / 24), HUE.greatsword);
  flare(c, 90, -44, 54 * (1 - gone), 1500 * k, '255,150,60');
  c.globalAlpha = 1;
};
/** He breathes in, and everything goes quiet. Then there is a line, longer than any sword. */
const breath: Set = (c, { fr, age, mv }, time, front) => {
  if (mv.grab && fr <= 52) {
    if (!front) { rings(c, 0, 1, fr / 26, 150, 4, 0.9); glow(c, LIME, 14, -34, 20 + 60 * clamp((fr - 40) / 12), clamp((fr - 36) / 10)); return; }
    for (let i = 0; i < 7; i++) { // what he takes in
      const q = clamp((fr - 4 - i * 2.4) / 22), s = i % 2 ? -1 : 1, at = (k: number): Pt => { const m = 1 - k; return [8 + s * 170 * m, -62 + (i - 3) * 17 * Math.sin(m * 2.2)]; }; if (q <= 0 || q >= 1) continue;
      c.globalAlpha = 0.6 * Math.sin(q * Math.PI); c.fillStyle = '#eafcf2'; const [a, b, d, e] = [at(clamp(q * 1.3)), at(clamp(q * 1.3 - 0.12)), at(clamp(q * 1.3 - 0.24)), at(clamp(q * 1.3 - 0.36))]; poly(c, a, [b[0], b[1] - 2.2], [d[0], d[1] - 2.6], e, [d[0], d[1] + 2.6], [b[0], b[1] + 2.2]);
    }
    c.globalAlpha = 1;
    if (fr > 42) twinkle(c, 14, -33, 34 * Math.sin(Math.PI * clamp((fr - 42) / 10)), 0.2, EDGE[2]); // his thumb
    return;
  }
  if (mv.grab) {
    const n = fr - 52, gone = clamp((n - 3) / 13); if (gone >= 1) return;
    if (!front) { glow(c, LIME, 170, -42, 260 * (1 - gone), 0.7); return; }
    c.save(); c.translate(0, -42); c.scale(1, 0.13); crescent(c, 30, 0, 330, 2.5, -0.9, 150 * (1 - gone), out((n + 2) / 3), gone, EDGE); c.restore();
    cut(c, 190, -42, 0, 7 * (1 - gone), 1, EDGE, 230);
    return;
  }
  if (age < 0 || age > 46) return;
  const k = out(age / 6), gone = clamp((age - 10) / 28), sprays: [number, number, number][] = [[90, 150, 0.35], [260, 210, 0.5], [470, 170, 0.6]];
  if (!front) {
    glow(c, LIME, 120, -42, 620 * k * (1 - gone), 0.9);
    for (const [i, [x, w, lean]] of sprays.entries()) splash(c, x, 3, w, clamp((age - i * 2) / 34), i * 7 + 3, lean, undefined, 0.75);
    return;
  }
  cut(c, 200, -42, 0, 34 * (1 - gone), 1, EDGE, 1900 * k);
  rings(c, 60, 2, age / 18, 520, 4, 1);
  c.globalAlpha = 1;
};
/** The clock is on the ground now, and his shadow is the hand of it. */
const twelve: Set = (c, u, time, front, gone) => {
  const [k, on] = windup(u), step = Math.floor(time / 3);
  if (u.mv.grab) {
    if (on > 24) return;
    const fade = 1 - clamp((on - 8) / 14);
    if (!front) {
      glow(c, SHADE, 0, -50, 200 * k * fade, 0.8); glow(c, AFTERGLOW, 6, -172, 70 * k * fade, on < 0 ? 0.8 : 0);
      c.save(); c.scale(1, 0.24); c.globalAlpha = k * fade;
      c.strokeStyle = EVEN[1]; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 150, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k * 1.1)); c.stroke();
      for (let i = 0; i < 12; i++) if (k * 13 > i) { const a = -Math.PI / 2 + (i / 12) * TAU, l = i % 3 ? 14 : 26; c.lineWidth = i % 3 ? 5 : 9; c.beginPath(); c.moveTo(Math.cos(a) * (142 - l), Math.sin(a) * (142 - l)); c.lineTo(Math.cos(a) * 142, Math.sin(a) * 142); c.stroke(); }
      const a = Math.PI * (0.5 + 1.5 * k ** 2); gloam(c, [[Math.cos(a + 1.4) * 12, Math.sin(a + 1.4) * 12], [Math.cos(a - 0.12) * 104, Math.sin(a - 0.12) * 104], [Math.cos(a) * 136, Math.sin(a) * 136], [Math.cos(a + 0.12) * 104, Math.sin(a + 0.12) * 104], [Math.cos(a - 1.4) * 12, Math.sin(a - 1.4) * 12]], 6, step);
      c.restore(); return;
    }
    if (on < 0) for (let i = 0; i < 10; i++) { const q = 1 - ((time * 0.03 + i / 10) % 1), a = i * 2.4, d = 24 + 130 * q, [ca, sa] = [Math.cos(a), Math.sin(a)]; c.globalAlpha = k * (1 - q); gloam(c, [[6 + ca * d, -172 + sa * d], [6 + ca * (d + 30) - 4 * sa, -172 + sa * (d + 30) + 4 * ca], [6 + ca * (d + 30) + 4 * sa, -172 + sa * (d + 30) - 4 * ca]], 3, i + step); }
    else { c.globalAlpha = fade; gloam(c, dial(0, -48, 158, -Math.PI / 2 - 0.5, 0.62, 92 * fade, out((on + 2) / 4)), 22, step); }
    c.globalAlpha = 1;
    return;
  }
  if (!front) { glow(c, AFTERGLOW, ...HIT, 620 * out(u.age / 7) * (1 - gone), 1); return; } // and there it is again
  c.globalAlpha = 1 - gone; gloam(c, dial(20, -46, 210 + u.age * 2, -Math.PI / 2 - 0.2, Math.PI / 2, 110 * (1 - gone), out((u.age + 2) / 4)), 26 * (1 - gone), step); c.globalAlpha = 1;
  flakes(c, HIT[0], HIT[1], 40, 9, -0.4, 3.4, 460, 13, u.age / 46);
  for (let i = 0; i < 3; i++) { const q = (u.age - i * 6) / 30; if (q > 0 && q < 1) { c.globalAlpha = 1 - q; wave(c, ...HIT, 40 + 380 * out(q), 9 * (1 - q), i % 2 ? '#d99a3a' : EVEN[1]); } }
};
const SETS: Record<string, Set> = { vesper: twelve, sen: breath, arsen: armory, shinji: enough, jun: pack, ace: blaze, brick: collapse, zip: dusk, volt: surge, comet: morning, twine: strings, kj: flex };
/** What happens around the stage, drawn from the fighter's feet: `front` covers the fighters. */
export function drawUlt(c: Ctx, u: Ult, time: number, front: boolean) {
  c.save();
  c.translate(u.f.x, u.f.y);
  c.scale(u.f.facing, 1);
  if (u.mv.grab || (u.age >= 0 && u.age <= 46)) SETS[u.id](c, u, time, front, clamp((u.age - 14) / 32));
  c.globalAlpha = 1;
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
    c.drawImage(RUSH[Math.floor(fr / 8) % 3](), at[0] - far, at[1] - far, far * 2, far * 2);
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
      glare(c, -W * 0.19 * face + slide * -face, 26 * k, 172 * k, u, color, dark, fr);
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

const FACES = new Map<string, HTMLCanvasElement>();
/** A face up close, painted once: asleep, or with everything that is coming in its eyes. */
const faceOf = (char: number, color: number, wake: number) => {
  const key = `${char} ${color} ${wake}`;
  let cv = FACES.get(key);
  if (!cv) { const [made, c] = canvas(900, 900); c.translate(430, 520); head(c, char, 0, 0, 210, paintFor(char, COLORS[color % COLORS.length]), '', 'angry', 0.06, false, wake); FACES.set(key, (cv = made)); }
  return cv;
};
function glare(c: Ctx, x: number, y: number, r: number, u: Ult, color: string, dark: string, fr: number) {
  const way = u.f.facing;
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
  const wake = out((fr - 9) / 6), k = (r * 0.94) / 210;
  c.scale(way * k, k);
  if (fr < 16) c.drawImage(faceOf(u.f.char, u.f.color, 0), -430, -520);
  c.globalAlpha = wake;
  c.drawImage(faceOf(u.f.char, u.f.color, 1), -430, -520);
  c.globalAlpha = 1;
  if (wake > 0) for (const x of [140, 14]) glow(c, GLOWS[u.id], x, -10, (120 + 22 * Math.sin(fr * 1.7 + x)) * wake, 0.55);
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
