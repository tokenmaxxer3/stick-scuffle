import { Rack } from './arsen';
import { Blades } from './nightfall';
import { Iai } from './iai';
import { clock } from './outfits';
import { footfall, propsBehind, propsFront, STEP_FRAMES, twirl, type Step } from './props';
import { COLORS } from '@stick/shared';
import { ST, PHASE, COUNTDOWN_FRAMES, READY_FRAMES, CRATE_SIZE, POSTURE, BULLET, WEB, CLONE, GUN, IN_AIM, ORB, SKIP, SLIP_WINDOW, ULT_FREEZE, WINDUP } from '../sim/constants';
import { aimAngle, doomedBy, gunLoaded, untilBlow } from '../sim/sim';
import { dir } from '../sim/dirs';
import { ROSTER } from '../sim/characters';
import { STAGES, platformX } from '../sim/stages';
import type { Fighter, GameState } from '../sim/types';
import { Figure } from './figure';
import { Motion } from './motion';
import { drawBackground } from './background';
import { CATCH_PARTS, catchOf, closeUpOf, drawCatch, drawEnter, hitsNow, inkOf, type Moment } from './catches';
import type { Ink, Who } from './cinema';
import { drawCutscene, drawLeave } from './cutscene';
import { blot, glare, rays, skeleton } from './cinema';
import { drawTerrace } from './blossom';
import { drawDresser } from './catnap';
import { drawFrontRain, drawRooftop } from './downpour';
import { drawFrontPetals, drawIsle } from './lagoon';
import { drawFrontDebris, drawHulk } from './singularity';
import { drawFrontWater, drawWreck } from './undertow';
import type { Effects, Impact } from './effects';
import { shot } from './arsenal';
import { drawClone, drawPowers, orb } from './moves';
import { drawCrate, drawWeapon, hueOf, shine, SPAN, sweep, tracer, weaponIcon } from './arms';
import { beam, JETS } from './sets';
import { aura, ELEMENT, thread, twinkle, web } from './powers';
import { drawCharged, drawCutIn, drawOrb, drawUlt, drawWorld, prepare, shade, ultOf } from './ultimates';
import { calm, darken, hash, INK } from './paint';
import { beats, drawIntro } from './intro';
import { drawHud, drawSkip, HudState, type HudInfo } from './hud';
import { drawDebugText, drawDebugWorld, type NetDebug } from './debug';

export interface DrawOpts {
  fx: Effects;
  hud: HudInfo | null;
  debug: { net: NetDebug | null; adv: number | null } | null;
  /** Something in the world between the stage and the fighters. */
  behind?: (ctx: CanvasRenderingContext2D) => void;
  /** Paints the whole place, in pixels, instead of the map. */
  place?: (ctx: CanvasRenderingContext2D, W: number, H: number) => void;
}

export interface Camera { x: number; y: number; zoom: number }

interface FighterVisual {
  fig: Figure;
  motion: Motion;
  char: number;
  rack?: Rack; // what Arsen, Sen or Vesper has in his hands
}

export function colorOf(f: { color: number }): string {
  return COLORS[f.color % COLORS.length];
}

/** Platform colors: a grassy hill, the festival square and a cloud terrace. Downpour draws its own. */
/** The stages painted in a file of their own, and what passes in front of the fighters there, if anything does. */
const PLACES: Record<string, { stage: (c: CanvasRenderingContext2D, frame: number, t: number, low: boolean, cheer: number) => void; front?: typeof drawFrontRain }> = {
  downpour: { stage: drawRooftop, front: drawFrontRain },
  undertow: { stage: drawWreck, front: drawFrontWater },
  singularity: { stage: drawHulk, front: drawFrontDebris },
  lagoon: { stage: drawIsle, front: drawFrontPetals },
  blossom: { stage: drawTerrace },
  catnap: { stage: drawDresser },
};
const LOOKS = [
  { body: ['#d99a63', '#8a5540'], seam: 'rgba(80,40,30,0.28)', trim: '#54c95a', shine: '#b9f58a', outline: INK },
  { body: ['#ff9a86', '#a3458f'], seam: 'rgba(110,30,100,0.3)', trim: '#ffc53d', shine: '#fff0b0', outline: INK },
  { body: ['#c3cbff', '#8389d8'], seam: 'rgba(70,70,160,0.25)', trim: '#ffffff', shine: '#ffffff', outline: INK },
];

/** A loaded gun is held out where it points, whenever the fighter is free to shoot. */
/** Bones show through on some blows: [skin, edge, bones] for the move that did it. */
const XRAY: Record<string, (move: string) => [string, string, string] | null> = {
  volt: () => ['#0b2470', '#061440', '#d9fbff'],
  jun: (move) => (move === 'up' || move === 'm4' ? ['#3d1403', '#1d0801', '#ffc65a'] : null),
  shinji: (move) => (['a4', 'up', 'm2t', 'm4'].includes(move) ? ['#4a0410', '#1c0107', '#ffe9d0'] : null),
};
/** Frames of Jun's first move in which his dagger is ahead of him. */
/** The others leave a trail of what they are made of (arcs.ts). */
const OLD_TRAIL = new Set(['kj', 'jun', 'shinji']);
const KNIFE_OUT = new Set([5, 6, 7, 10, 11, 12]);
const CUTS = new Set(['low', 'rush', 'air', 'dive', 'm1', 'm2', 'm2t']);
/** Where Jun's dagger is: turned around behind his back hand, unless he cuts with it. */
const bladeOf = (key: string, frame: number, strike: number): Figure['blade'] => (!CUTS.has(key) ? 'reversed' : key === 'm1' && KNIFE_OUT.has(frame) ? 'gone' : strike === 4 ? 'back' : 'front');

function aiming(f: Fighter): boolean {
  const free = f.state === ST.ATTACK ? ROSTER[f.char].moveKeys[f.move] === 'shot' : f.state === ST.IDLE || f.state === ST.RUN || f.state === ST.DASH || f.state === ST.AIR || f.state === ST.LAND || f.state === ST.JUMPSQUAT;
  return free && (gunLoaded(f) || (f.weapon === GUN && f.state === ST.ATTACK));
}

export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  cam: Camera = { x: 0, y: -120, zoom: 1 };
  W = 0;
  H = 0;
  scale = 1; // screen pixels per world unit at zoom 1
  time = 0;
  private now: GameState | undefined; // what was last shown
  private steps: Step[] = [];
  /** Told about every foot that comes down, to give it a sound. */
  onStep: ((char: number, x: number, y: number, slot: number) => void) | null = null;
  shake = 0;
  /** Pushes the picture one way; it swings back. World units. */
  kick = { x: 0, y: 0 };
  private foe: Who = { char: 0, color: 0 }; // who the cutscene is about
  private warm = false; // the stage was painted once since the last reset: that takes a moment, so it comes before the intro moves
  /** Low detail: fewer pixels and a still background, for slow computers. */
  low = false;
  /** Close-up on one fighter (the match-winning KO), for a number of sim frames. */
  focus: { slot: number; frames: number } | null = null;
  /** Set: the camera stays here. */
  still: Camera | null = null;
  hud = new HudState();
  private visuals: (FighterVisual | undefined)[] = [];

  /** Fills its place on the page, or is always `size` pixels. */
  constructor(readonly canvas: HTMLCanvasElement, size?: [number, number]) {
    this.ctx = canvas.getContext('2d')!;
    if (size) {
      [this.W, this.H] = [canvas.width, canvas.height] = size;
      this.scale = Math.min(this.W / 1280, this.H / 720);
      return;
    }
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = this.low ? Math.min(1, 1280 / this.canvas.clientWidth) : Math.min(window.devicePixelRatio || 1, 2);
    // Never zero, even while minimized: everything on screen is scaled by these.
    this.W = this.canvas.width = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    this.H = this.canvas.height = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    this.scale = Math.min(this.W / 1280, this.H / 720);
  }

  /** Reset per-match visual state (call when a new match starts). */
  reset(s: GameState) {
    this.visuals = [];
    this.hud = new HudState();
    this.focus = null;
    this.snapCamera(s);
    prepare(s, CATCH_PARTS);
    this.warm = false;
  }

  /** Hands over a fighter's figure as it is now; whoever has the slot next gets a new one. */
  takeFigure(slot: number): Figure | undefined {
    const fig = this.visuals[slot]?.fig;
    this.visuals[slot] = undefined;
    return fig;
  }

  /** Advance visuals by one sim frame. */
  update(s: GameState) {
    clock.t = ++this.time;
    this.now = s;
    this.steps = this.steps.filter((q) => this.time - q.at < STEP_FRAMES);
    this.updateCamera(s, false);
    const caught = catchOf(s);
    if (caught && hitsNow(caught)) this.shake = 22;
    s.fighters.forEach((f, i) => {
      let v = this.visuals[i];
      if (!v || v.char !== f.char) v = this.visuals[i] = { fig: new Figure(ROSTER[f.char].body), motion: new Motion(), char: f.char, rack: ROSTER[f.char].id === 'arsen' ? new Rack() : ROSTER[f.char].id === 'sen' ? new Iai() : ROSTER[f.char].id === 'vesper' ? new Blades() : undefined };
      if (f.state === ST.DEAD || f.state === ST.OUT) {
        v.fig.reset(f.x, f.y);
        v.motion = new Motion();
        return;
      }
      const m = v.motion;
      m.update(f, s, this.time);
      if (aiming(f) && !m.flung) {
        const recoil = f.state === ST.ATTACK && f.moveFrame > 2 ? Math.max(0, 9 - f.moveFrame) * 6 : 0; // the flash first, then the kick
        m.pose = m.pose.map((a, j) => (j === 3 ? 90 + aimAngle(f) + recoil : j === 4 ? 0 : a));
        m.rot = 0; // steady while pointing it
      }
      const part = caught?.slots.indexOf(i) ?? -1;
      if (v.rack) { v.rack.hold(f, m, s.phase === PHASE.OVER && s.winner === f.slot); v.fig.held = part < 0 ? v.rack.held : []; }
      if (part < 0) { v.fig.update(f.x + m.push * f.facing, f.y, f.facing, m, f.grounded, f.weapon); v.rack?.follow(s, f, v.fig, m); if (m.foot && f.grounded) { const x = v.fig.pts[m.foot === 1 ? 10 : 8].x; this.steps.push({ x, y: f.y, at: this.time, way: f.facing, hard: 1, id: ROSTER[f.char].id }); this.onStep?.(f.char, x, f.y, i); } return; }
      // The two of them do what the catch says, around the place where it happened.
      v.rack?.hush();
      const at = part ? caught!.foe : caught!.me, { x, y, facing } = caught!.u.f;
      Object.assign(m, { pose: at.pose, rot: at.rot, turn: at.turn, limp: part ? 0.12 : 0 });
      v.fig.update(x + at.x * facing, y - at.y, f.facing, m, true);
    });
    this.shake *= 0.85;
    this.kick = { x: this.kick.x * -0.72, y: this.kick.y * -0.72 };
    if (this.focus && --this.focus.frames <= 0) this.focus = null;
  }

  private snapCamera(s: GameState) {
    this.updateCamera(s, true);
  }

  private updateCamera(s: GameState, snap: boolean) {
    if (this.still) {
      this.cam = { ...this.still };
      return;
    }
    if (s.phase === PHASE.COUNTDOWN && s.phaseTimer > READY_FRAMES) { // from up close, once the versus screen opens
      this.cam = { x: 0, y: -60, zoom: 2.1 };
      return;
    }
    const u = ultOf(s), caught = catchOf(s, u);
    if (caught && !snap) {
      const [x, y, zoom] = closeUpOf(caught), k = caught.fr < 4 ? 0.5 : 0.24;
      this.cam = { x: this.cam.x + (x - this.cam.x) * k, y: this.cam.y + (y - this.cam.y) * k, zoom: this.cam.zoom + (zoom - this.cam.zoom) * k };
      return;
    }
    if (u && !snap && u.fr < u.blast + 12) {
      // Up close while time stands still, then far enough back to see all of it.
      const close = u.fr <= ULT_FREEZE;
      const [x, y, zoom, k] = close ? [u.f.x + u.f.facing * 20, u.f.y + 12, 2.2, 0.2] : [u.f.x + u.f.facing * 110, u.f.y - 90, 1.25, 0.3];
      this.cam.x += (x - this.cam.x) * k;
      this.cam.y += (y - this.cam.y) * k;
      this.cam.zoom += (zoom - this.cam.zoom) * k;
      return;
    }
    // The blow that finishes somebody: closer, if nobody else has to be seen.
    const last = s.fighters.find((f) => f.state === ST.ATTACK && ROSTER[f.char].moveList[f.move].final), alive = s.fighters.filter((f) => f.state !== ST.DEAD && f.state !== ST.OUT);
    if (last && !snap && alive.length === 2 && last.moveFrame <= ROSTER[last.char].moveList[last.move].startup + 6) {
      const to = { x: (alive[0].x + alive[1].x) / 2, y: last.y - 74, zoom: 1.9 };
      this.cam.x += (to.x - this.cam.x) * 0.12; this.cam.y += (to.y - this.cam.y) * 0.12; this.cam.zoom += (to.zoom - this.cam.zoom) * 0.12;
      return;
    }
    const ff = this.focus ? s.fighters[this.focus.slot] : null;
    if (ff && !snap && ff.state !== ST.DEAD && ff.state !== ST.OUT) {
      this.cam.x += (ff.x - this.cam.x) * 0.15;
      this.cam.y += (ff.y - 40 - this.cam.y) * 0.15;
      this.cam.zoom += (1.8 - this.cam.zoom) * 0.12;
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const f of s.fighters) {
      if (f.state === ST.DEAD || f.state === ST.OUT) continue;
      const h = ROSTER[f.char].stats.height;
      minX = Math.min(minX, f.x);
      maxX = Math.max(maxX, f.x);
      minY = Math.min(minY, f.y - h);
      maxY = Math.max(maxY, f.y);
    }
    if (minX === Infinity) { minX = -200; maxX = 200; minY = -200; maxY = 0; }
    const b = STAGES[s.stage].blast;
    // Keep the camera inside the blast zones so off-screen fighters show as bubbles instead.
    minX = Math.max(minX, b.l + 150); maxX = Math.min(maxX, b.r - 150);
    minY = Math.max(minY, b.t + 150); maxY = Math.min(maxY, b.b - 100);
    const bw = Math.max(maxX - minX + 420, 760);
    const bh = Math.max(maxY - minY + 300, 460);
    const zoom = Math.min(1280 / bw, 720 / bh, 1.35);
    const tx = (minX + maxX) / 2;
    const ty = (minY + maxY) / 2 - 30;
    if (snap) {
      this.cam = { x: tx, y: ty, zoom };
      return;
    }
    this.cam.x += (tx - this.cam.x) * 0.1;
    this.cam.y += (ty - this.cam.y) * 0.1;
    this.cam.zoom += (zoom - this.cam.zoom) * 0.06;
  }

  /** World -> screen pixels. */
  toScreen(x: number, y: number): [number, number] {
    const z = this.cam.zoom * this.scale;
    return [(x - this.cam.x) * z + this.W / 2, (y - this.cam.y) * z + this.H / 2];
  }

  beginWorld(steady = false) {
    const z = this.cam.zoom * this.scale;
    const sx = steady ? 0 : (Math.random() - 0.5) * this.shake + this.kick.x * this.scale;
    const sy = steady ? 0 : (Math.random() - 0.5) * this.shake + this.kick.y * this.scale;
    this.ctx.setTransform(z, 0, 0, z, this.W / 2 - this.cam.x * z + sx, this.H / 2 - this.cam.y * z + sy);
  }

  draw(s: GameState, o: DrawOpts) {
    const ctx = this.ctx;
    const u = ultOf(s), scene = u?.mv.cutscene, lead = u?.mv.lead ?? 0, caught = catchOf(s, u);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const intro = o.hud && s.phase === PHASE.COUNTDOWN && s.phaseTimer > READY_FRAMES ? COUNTDOWN_FRAMES - s.phaseTimer : -1;
    if (this.warm && intro >= 0 && intro < beats(s.fighters.length).leave) { // nothing of the stage can be seen yet
      drawIntro(ctx, this, s, intro, o.hud!);
      return;
    }
    if (u && scene && u.f.grab >= 0) this.foe = s.fighters[u.f.grab];
    if (u && scene && !caught && u.fr <= scene) { // nothing else is on screen until it is over
      if (u.fr > scene - 15) drawLeave(ctx, this.W, this.H, -1, u.f, this.foe, this.low); // nothing moves now, so there is time
      drawCutscene(ctx, this.W, this.H, Math.max(1, u.fr - lead), u.f, this.foe, this.low);
      if (o.hud && u.fr >= lead + SKIP.from) drawSkip(ctx, this, s, o.hud.me);
      if (o.debug) drawDebugText(ctx, this, s, o.debug.net, o.debug.adv);
      return;
    }
    if (o.place && (!u || u.alpha < 1)) o.place(ctx, this.W, this.H);
    else if (!u || u.alpha < 1) drawBackground(ctx, s.stage, this.W, this.H, this.cam, this.scale, this.time, o.fx.cheer, this.low);
    if (u) drawWorld(ctx, this.W, this.H, caught ? { ...u, fr: u.fr + 60 } : u, this.time, this.low); // it opened before they were caught
    else if (o.fx.dim > 0.02) {
      ctx.fillStyle = `rgba(28,12,66,${o.fx.dim * 0.6})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
    this.beginWorld();
    if (!o.place) this.drawStage(s, o.fx.cheer);
    if (u) {
      ctx.fillStyle = shade(u);
      for (const p of STAGES[s.stage].platforms) ctx.fillRect(platformX(p, s.frame) - 4, p.y - 4, p.w + 8, p.h + 8);
    }
    o.behind?.(ctx);
    this.drawCrates(s);
    this.drawProjectiles(s);
    this.drawWarnings(s);
    if (s.orb) drawOrb(ctx, s.orb.x, s.orb.y, ORB.r, this.time);
    o.fx.drawBack(ctx, s);
    const paused = this.visuals.map((v) => v?.motion.paused ?? 0);
    const racks = this.visuals.map((v) => v?.rack);
    drawPowers(ctx, s, this.time, 'back', paused, racks);
    for (const r of racks) r?.drawLoose(ctx);
    if (u) drawUlt(ctx, u, this.time, false);
    if (caught) drawCatch(ctx, caught, this.time, false);
    o.fx.draw(ctx, 'bright');
    for (const q of this.steps) footfall(ctx, q, this.time);
    racks.forEach((r, i) => r?.drawWakes(ctx, s.fighters[i]));
    const armed = (i: number) => Number(!!racks[i] && s.fighters[i].state === ST.ATTACK); // a weapon goes over whoever it goes through
    s.fighters.map((_, i) => i).sort((a, b) => armed(a) - armed(b)).forEach((i) => {
      const f = s.fighters[i];
      if (caught?.slots[1] === i) this.drawFighter(f, this.visuals[i], true, caught.u.id === 'volt' && caught.fr < 34 ? caught.u.f : undefined);
      else this.drawFighter(f, this.visuals[i], !!u && f.state === ST.HITSTUN, f.hitstop > 0 && (f.state === ST.HITSTUN || f.state === ST.GRABBED) ? s.fighters[f.lastHitBy] : undefined);
    });
    for (const r of racks) r?.drawLeft(ctx, s, this.time);
    drawPowers(ctx, s, this.time, 'front', paused, racks);
    if (u) drawUlt(ctx, u, this.time, true);
    if (caught) drawCatch(ctx, caught, this.time, true);
    o.fx.draw(ctx, 'front');
    if (o.debug) drawDebugWorld(ctx, s);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    s.fighters.forEach((f, i) => { if (!calm && f.state === ST.ATTACK && !f.weapon && ROSTER[f.char].id === 'sen' && ROSTER[f.char].moveKeys[f.move] === 'm4') this.slip(f, paused[i]); });
    if (!u) PLACES[STAGES[s.stage].id]?.front?.(ctx, this.W, this.H, this.scale, this.time);
    if (o.fx.impact && !u) { if (o.fx.impact.r) this.drawWindow(s, o.fx.impact); else this.drawImpact(s, o.fx.impact); }
    o.fx.draw(ctx, 'screen');
    o.fx.drawFlash(ctx, this.W, this.H);
    if (caught) this.drawCaught(s, caught);
    else if (u) drawCutIn(ctx, this.W, this.H, u, colorOf(u.f), darken(colorOf(u.f), 0.28), this.toScreen(u.f.x, u.f.y - 40));
    if (u && scene) drawLeave(ctx, this.W, this.H, u.age, u.f, this.foe, this.low);
    this.warm = true;
    if (intro >= 0) drawIntro(ctx, this, s, intro, o.hud!);
    else if (o.hud && !caught && !(u && u.fr <= ULT_FREEZE)) drawHud(ctx, this, s, o.hud, o.fx);
    if (o.debug) drawDebugText(ctx, this, s, o.debug.net, o.debug.adv);
  }

  private drawProjectiles(s: GameState) {
    const ctx = this.ctx;
    for (const p of s.projectiles) {
      if (p.kind === BULLET) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx)); tracer(ctx, Math.min(130, 24 + (45 - p.life) * 20)); ctx.restore();
        continue;
      }
      if (p.kind === CLONE) { drawClone(ctx, p, s.fighters[p.owner], this.time); continue; }
      const char = ROSTER[s.fighters[p.owner].char].id;
      if (p.kind === WEB) {
        const life = ROSTER[s.fighters[p.owner].char].moveList[p.move].projectile!.life;
        const open = Math.min(1, (life - p.life) / 9);
        ctx.save();
        if (p.life < 60 && p.life % 12 < 5) ctx.globalAlpha = 0.45; // about to fall apart
        for (const [dx, dy] of [[-1, -1.5], [1, -1.3], [-1.2, 1], [1.1, 1.2]]) thread(ctx, p.x, p.y, p.x + dx * 46 * open, p.y + dy * 40 * open, Math.sin(this.time * 0.1 + dx) * 4, 0.7); // hung from nothing
        web(ctx, p.x, p.y, (p.r + 9) * open * (1 + 0.04 * Math.sin(this.time * 0.12 + p.id)), Math.sin(this.time * 0.03 + p.id) * 0.2 + (1 - open) * 3);
        ctx.fillStyle = colorOf(s.fighters[p.owner]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }
      if (char === 'arsen' && !p.kind) { shot(ctx, p, this.time); continue; }
      if (char === 'comet' && !p.kind) {
        const back = Math.atan2(-p.vy, -p.vx);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(back); beam(ctx, JETS.light, -p.r * 0.6, 0, 84, p.r * 1.05, this.time + p.id * 7); ctx.restore();
        twinkle(ctx, p.x, p.y, p.r * 2, this.time * 0.3 + p.id, '#ffffff');
        continue;
      }
      if (p.kind > 0) {
        // Thrown weapon, spinning: where it was a moment ago is still there.
        const turn = 0.5 * Math.sign(p.vx || 1), was = ctx.globalAlpha;
        for (const back of [3, 2, 1, 0]) {
          ctx.save();
          ctx.translate(p.x - p.vx * back * 0.45, p.y - p.vy * back * 0.45);
          ctx.rotate((this.time - back * 0.6) * turn);
          ctx.scale(1, Math.sign(p.vx || 1));
          ctx.globalAlpha = back ? was * (0.34 - back * 0.08) : was;
          weaponIcon(ctx, p.kind, SPAN[p.kind]);
          ctx.restore();
        }
        continue;
      }
      orb(ctx, p.x, p.y, p.r, this.time + p.id * 5);
    }
  }

  /** A finisher is on its way to somebody: a ring closes around them, and lights up when it is time to slip out of it. */
  private drawWarnings(s: GameState) {
    const ctx = this.ctx;
    for (const v of s.fighters) {
      const a = doomedBy(s, v);
      if (!a) continue;
      const left = untilBlow(a), now = left <= SLIP_WINDOW && !v.slipLock, k = Math.max(0, Math.min(1, left / WINDUP)), y = v.y - ROSTER[v.char].stats.height * 0.55, r = 30 + 96 * k * k;
      ctx.save();
      ctx.translate(v.x, y);
      ctx.rotate(left * 0.06);
      for (const [color, w] of [['rgba(10,4,18,0.75)', now ? 9 : 7], [v.slipLock ? '#8d86a8' : now ? '#c8ff7a' : '#ff4d5e', now ? 5 : 3.4]] as const) {
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'butt';
        ctx.beginPath();
        for (let i = 0; i < 4; i++) { const at = (i / 4) * Math.PI * 2; ctx.moveTo(Math.cos(at) * r, Math.sin(at) * r); ctx.arc(0, 0, r, at, at + 1.15); }
        ctx.stroke();
      }
      ctx.fillStyle = v.slipLock ? '#8d86a8' : now ? '#c8ff7a' : '#ff4d5e';
      for (let i = 0; i < 4; i++) { const at = (i / 4) * Math.PI * 2 + 1.36; ctx.save(); ctx.rotate(at); ctx.beginPath(); ctx.moveTo(r - 11, 0); ctx.lineTo(r + 7, -6); ctx.lineTo(r + 7, 6); ctx.fill(); ctx.restore(); } // four teeth pointing in
      ctx.restore();
    }
  }

  private drawCrates(s: GameState) {
    const ctx = this.ctx;
    for (const c of s.crates) {
      // Blink during the last 3 seconds before it vanishes.
      if (c.life < 180 && Math.floor(c.life / 6) % 2) continue;
      ctx.save();
      ctx.translate(c.x, c.y - CRATE_SIZE / 2);
      drawCrate(ctx, c.kind, CRATE_SIZE, this.time + c.id * 17, c.grounded ? 0 : -1);
      ctx.restore();
    }
  }

  private drawStage(s: GameState, cheer: number) {
    const ctx = this.ctx;
    const place = PLACES[STAGES[s.stage].id];
    if (place) return place.stage(ctx, s.frame, this.time, this.low, cheer);
    const look = LOOKS[s.stage];
    for (const p of STAGES[s.stage].platforms) {
      const x = platformX(p, s.frame);
      const h = p.soft ? p.h : Math.min(p.h, 520);
      const g = ctx.createLinearGradient(0, p.y, 0, p.y + h);
      g.addColorStop(0, look.body[0]);
      g.addColorStop(1, look.body[1]);
      ctx.fillStyle = g;
      ctx.strokeStyle = look.outline;
      ctx.lineWidth = 7;
      roundRect(ctx, x, p.y, p.w, h, p.soft ? 6 : 14);
      ctx.stroke();
      ctx.fill();
      const drip = p.soft ? 5 : 9; // half-round trim hanging over the edge
      if (!p.soft) {
        // Staggered stone blocks.
        ctx.strokeStyle = look.seam;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let row = 0, y = p.y + 34; y < p.y + h - 8; row++, y += 30) {
          ctx.moveTo(x + 5, y);
          ctx.lineTo(x + p.w - 5, y);
          for (let bx = x + (row % 2 ? 32 : 64); bx < x + p.w - 8; bx += 64) {
            ctx.moveTo(bx, y);
            ctx.lineTo(bx, Math.min(y + 30, p.y + h - 4));
          }
        }
        ctx.stroke();
      }
      const n = Math.round(p.w / (drip * 2));
      ctx.fillStyle = look.trim;
      ctx.strokeStyle = look.outline;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x - 3, p.y, p.w + 6, drip, 4);
      for (let i = 0; i < n; i++) {
        const cx = x + ((i + 0.5) * p.w) / n;
        ctx.moveTo(cx + drip, p.y + drip - 1);
        ctx.arc(cx, p.y + drip - 1, drip * (i % 3 === 1 ? 1.25 : 1), 0, Math.PI);
      }
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = look.shine;
      roundRect(ctx, x - 3, p.y, p.w + 6, 4, 2);
      ctx.fill();
    }
  }

  private stilled = document.createElement('canvas'); // the impact frame that is on the screen now
  private stillOf = '';

  /**
   * The hardest hits stop time, and this is what it looks like: light, more of it, and then the same picture turned inside out.
   * Every drawing is made once and then held; a new one in every frame would only flicker.
   */
  /** Sen's finisher has cut the picture itself: while time stands still, everything above the line is a hand's width off. */
  private slip(f: Fighter, paused: number) {
    const on = f.moveFrame - ROSTER[f.char].moveList[f.move].startup - 1;
    if (on < 0 || on > 5 || paused < 2) return;
    const ctx = this.ctx, z = this.cam.zoom * this.scale, y = Math.round(this.toScreen(0, f.y - 42)[1]), off = Math.round(f.facing * 17 * z * Math.min(1, (paused - 1) / 2) * (1 - on / 6) ** 2);
    if (!off || y < 1 || y > this.H) return;
    ctx.drawImage(this.canvas, 0, 0, this.W, y, off, 0, this.W, y);
    ctx.fillStyle = '#04051a'; ctx.fillRect(0, y - 1.6 * z, this.W, 3.2 * z);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, y - 0.5 * z, this.W, 1 * z);
  }

  private drawImpact(s: GameState, hit: Impact) {
    const i = Math.min(hit.n - 1, Math.floor(Math.max(0, hit.age - 1) / hit.each)), key = `${hit.eff} ${i}`, cv = this.stilled;
    if (this.stillOf === key && cv.width === this.W && cv.height === this.H) { this.ctx.drawImage(cv, 0, 0); return; }
    this.stillOf = key;
    this.paintImpact(s, hit, i);
    [cv.width, cv.height] = [this.W, this.H];
    cv.getContext('2d')!.drawImage(this.canvas, 0, 0);
  }

  private paintImpact(s: GameState, hit: Impact, i: number) {
    const c = this.ctx, k = this.scale, dark = '#07040c', last = i === hit.n - 1, [x, y] = this.toScreen(hit.x, hit.y), far = Math.hypot(this.W, this.H);
    const [paper, ink] = last ? [dark, '#ffffff'] : ['#ffffff', dark], grown = last ? hit.n - 2 : i, near = (78 + 62 * grown) * k, seed = hit.seed, tone = hit.colors[last ? 1 : 0];
    c.fillStyle = paper;
    c.fillRect(0, 0, this.W, this.H);
    const kind = Math.floor(hash(seed * 1.3 + hit.x) * 3); // one of three pictures
    if (hit.line) { this.paintSlip(s, hit, i, paper, ink, tone); return; }
    if (kind === 0) glare(c, x, y, near, far, seed, ink, 15); // from everywhere
    else if (kind === 1) { // through them and out on the other side
      glare(c, x, y, near * 0.75, far, seed, ink, 18, hit.ang, 0.7);
      glare(c, x, y, near * 1.9, far, seed + 50, ink, 5);
    } else { // a black star behind them, thrown out of the light
      blot(c, x, y, (118 + 34 * grown) * k, (84 + 24 * grown) * k, (330 + 120 * grown) * k, seed, ink);
      glare(c, x, y, near * 4, far, seed + 20, ink, 9);
    }
    const onInk = kind === 2, me = onInk ? paper : ink;
    this.inkStage(s, ink, last && !onInk ? hit.colors[0] : ink);
    this.inkFighters(s, me, tone, onInk ? ink : paper, hit.between, hit.deep && last ? '#ffffff' : '');
  }

  /** Not a single ray: a line, and then what is above it doesn't belong to what is below it. */
  private paintSlip(s: GameState, hit: Impact, i: number, paper: string, ink: string, tone: string) {
    const c = this.ctx, k = this.scale, last = i === hit.n - 1, y = Math.round(this.toScreen(hit.x, hit.y)[1]), way = s.fighters[hit.between[0]]?.facing ?? 1, off = Math.round(way * [0, 12, 34][last ? 2 : Math.min(1, i)] * k);
    this.inkStage(s, ink, last ? hit.colors[0] : ink);
    this.inkFighters(s, ink, tone, paper, hit.between, '');
    if (off) { c.drawImage(this.canvas, 0, 0, this.W, y, off, 0, this.W, y); c.fillStyle = paper; c.fillRect(off > 0 ? 0 : this.W + off, 0, Math.abs(off), y); }
    const h = (last ? 5 : 3 + 3 * i) * k;
    c.fillStyle = paper; c.fillRect(0, y - h * 1.8, this.W, h * 3.6);
    c.fillStyle = last ? hit.colors[1] : ink; c.beginPath(); c.moveTo(0, y - h * 0.5); c.lineTo(this.W / 2, y - h); c.lineTo(this.W, y - h * 0.3); c.lineTo(this.W, y + h * 0.3); c.lineTo(this.W / 2, y + h); c.lineTo(0, y + h * 0.5); c.fill();
    if (last) { c.fillStyle = '#ffffff'; c.fillRect(0, y - h * 0.3, this.W, h * 0.6); }
  }

  /** Shinji's: only as far as his arm reaches, torn out of the picture. */
  private drawWindow(s: GameState, hit: Impact) {
    const ctx = this.ctx, dark = '#07040c', first = hit.life > hit.each, [x, y] = this.toScreen(hit.x, hit.y), k = this.scale;
    ctx.save();
    const r = hit.r * this.cam.zoom * k, ca = Math.cos(hit.ang), sa = Math.sin(hit.ang), seed = hit.seed + (first ? 1 : 0);
    ctx.beginPath();
    for (let i = 0; i < 52; i++) { // a rip: two ragged lips that meet at both ends
      const side = i < 26 ? -1 : 1, t = ((i % 26) / 13 - 1) * -side, px = r * 2.3 * t, py = side * r * 0.86 * (1 - Math.abs(t) ** 1.5) * (0.62 + 0.7 * hash(seed + i * 1.7) ** 1.4 * (i % 2 ? 1 : 0.3));
      ctx.lineTo(x + px * ca - py * sa, y + px * sa + py * ca);
    }
    ctx.closePath();
    ctx.strokeStyle = first ? '#ffffff' : dark; ctx.lineWidth = 4 * k; ctx.stroke();
    ctx.clip();
    const flat = first ? '#ffffff' : dark;
    this.drawInk(s, x, y, { bg: first ? dark : '#ffffff', blot: hit.colors[first ? 1 : 0], rays: flat, me: flat, foe: flat }, first ? hit.colors[0] : dark, seed, hit.between, hit.deep ? (first ? '#7d0a1c' : '#ffffff') : '');
    ctx.restore();
  }

  /** The stage as one flat shape, with an edge of `rim`. */
  private inkStage(s: GameState, color: string, rim: string) {
    const c = this.ctx;
    this.beginWorld(true);
    for (const p of STAGES[s.stage].platforms) {
      const x = platformX(p, s.frame);
      c.fillStyle = color; c.fillRect(x, p.y, p.w, p.h);
      if (rim !== color) { c.fillStyle = '#07040c'; c.fillRect(x + 3, p.y + 3, p.w - 6, p.h - 6); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Everybody as a flat shape. Whoever is hit has a color of their own, and `gap` around each of them keeps two bodies apart. */
  private inkFighters(s: GameState, me: string, foe: string, gap: string, between: readonly number[], bones: string) {
    const c = this.ctx, order = s.fighters.map((_, i) => i).sort((a, b) => between.indexOf(a) - between.indexOf(b)); // bystanders, then whoever hits, then whoever is hit
    this.beginWorld(true);
    for (const i of order) {
      const f = s.fighters[i], fig = this.visuals[i]?.fig, hit = i === between[1];
      if (!fig?.pts.length || f.state === ST.DEAD || f.state === ST.OUT) continue;
      const alpha = between.includes(i) ? 1 : 0.5;
      if (alpha === 1) for (let a = 0; a < 8; a++) { c.save(); c.translate(Math.cos(a * 0.785) * 2.6, Math.sin(a * 0.785) * 2.6); fig.draw(c, gap, gap, f.facing, 1); c.restore(); }
      fig.draw(c, hit ? foe : me, hit ? foe : me, f.facing, alpha);
      if (bones && hit) skeleton(c, fig.pts.map((p) => [p.x, p.y]), ROSTER[f.char].body.headR, f.facing, bones);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Everything in flat ink: the stage in `ground`, and everybody on it; `bones` shows through whoever is hit. */
  private drawInk(s: GameState, x: number, y: number, ink: Ink, ground: string, seed: number, between: readonly number[], bones = '') {
    const ctx = this.ctx, k = this.scale;
    ctx.fillStyle = ink.bg;
    ctx.fillRect(0, 0, this.W, this.H);
    if (ink.blot !== ink.bg) blot(ctx, x, y, 150 * k, 110 * k, 210 * k, seed, ink.blot);
    if (ink.rays) rays(ctx, x, y, ink.rays, seed, Math.hypot(this.W, this.H) * 0.62);
    this.beginWorld();
    ctx.fillStyle = ground;
    for (const p of STAGES[s.stage].platforms) ctx.fillRect(platformX(p, s.frame), p.y, p.w, p.h);
    s.fighters.forEach((f, i) => {
      if (f.state === ST.DEAD || f.state === ST.OUT) return;
      ctx.globalAlpha = between.includes(i) ? 1 : 0.5;
      const fig = this.visuals[i]?.fig, flat = i === between[1] ? ink.foe : ink.me;
      fig?.draw(ctx, flat, flat, f.facing, 1);
      if (fig?.pts.length && bones && i === between[1]) skeleton(ctx, fig.pts.map((p) => [p.x, p.y]), ROSTER[f.char].body.headR, f.facing, bones);
    });
    ctx.globalAlpha = 1;
  }

  /** The impact frames of an ultimate's catch, and the way from the stage into its cutscene. */
  private drawCaught(s: GameState, m: Moment) {
    const { x, y, facing } = m.u.f, ctx = this.ctx, at = (fwd: number, up: number) => this.toScreen(x + fwd * facing, y - up), ink = inkOf(m);
    if (ink) {
      ctx.save();
      this.drawInk(s, ...at(m.foe.x - 6, m.foe.y + 44), ink[0], ink[0].me, ink[1], m.slots, m.u.id === 'volt' ? ink[0].bg : '');
      ctx.restore();
    }
    drawEnter(ctx, this.W, this.H, m, at, this.cam.zoom * this.scale, this.low);
  }

  /** `lit`: outlined in white, to stand out in the middle of an ultimate. `by`: whoever is hitting them at this moment; some hit so hard that you can see their bones. */
  private drawFighter(f: Fighter, v: FighterVisual | undefined, lit = false, by?: Fighter) {
    if (!v || f.state === ST.DEAD || f.state === ST.OUT) return;
    const ctx = this.ctx;
    const color = colorOf(f);
    if (f.state === ST.RESPAWN) {
      // Respawn platform
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      roundRect(ctx, f.x - 34, f.y, 68, 7, 3);
      ctx.fill();
    }
    let alpha = 1;
    if (f.invuln > 0 || (f.state === ST.DODGE && f.stateFrame >= 3 && f.stateFrame <= 14)) alpha = 0.45 + 0.25 * Math.sin(this.time * 0.9);
    const mv = f.move >= 0 ? ROSTER[f.char].moveList[f.move] : null;
    const weapon = mv?.ult ? 0 : f.weapon;
    if (f.ult) drawCharged(ctx, f, this.time);
    const glow = mv?.armor && f.moveFrame <= mv.startup ? 0.8 : 0; // armored
    // Shudder while frozen in hitstop after being hit.
    const jitter = f.hitstop > 0 && f.state === ST.HITSTUN ? (Math.random() - 0.5) * 6 : 0;
    ctx.save();
    ctx.translate(jitter, 0);
    const el = ROSTER[f.char].id;
    const key = mv ? ROSTER[f.char].moveKeys[f.move] : '';
    v.fig.blade = weapon ? 'sheathed' : v.rack instanceof Iai || v.rack instanceof Blades ? v.rack.hip : bladeOf(key, f.moveFrame, v.motion.strike);
    const rest = v.motion.stood, won = this.now?.phase === PHASE.OVER && this.now.winner === f.slot;
    v.fig.twirl = weapon ? 0 : twirl(el, rest);
    if (!weapon) propsBehind(ctx, el, f, rest, this.time);
    v.fig.blood = Math.max(0, Math.min(1, (f.percent - 25) / 160));
    if (weapon && weapon !== GUN) sweep(ctx, weapon, v.fig.trail, alpha);
    v.fig.draw(ctx, color, lit ? '#ffffff' : darken(color, 0.28), f.facing, alpha, glow, v.motion.mood, weapon ? (v.fig.whirl > 0.1 ? hueOf(weapon).slice(1) : undefined) : OLD_TRAIL.has(el) ? [ELEMENT[el][1], ELEMENT[el][2]] : undefined);
    const xray = by && XRAY[ROSTER[by.char].id]?.(ROSTER[by.char].moveKeys[by.move]);
    if (xray && (f.hitstop >> 2) % 2) {
      v.fig.draw(ctx, xray[0], xray[1], f.facing, alpha);
      skeleton(ctx, v.fig.pts.map((p) => [p.x, p.y]), ROSTER[f.char].body.headR, f.facing, xray[2]);
    }
    v.rack?.drawGlint(ctx, v.fig, v.motion, f.facing, this.time);
    if (!weapon) propsFront(ctx, el, f, v.fig, rest, this.time, won);
    const hot = weapon ? null : v.fig.pts[v.motion.strike];
    if (hot) aura(ctx, el, ROSTER[f.char].moveKeys[f.move], hot.x, hot.y, hot.x - hot.px, hot.y - hot.py, this.time);
    if (weapon && v.fig.pts.length) {
      // Held in the front hand, pointing along the forearm.
      const [elbow, hand] = [v.fig.pts[5], v.fig.pts[6]];
      ctx.globalAlpha = alpha;
      ctx.translate(hand.x, hand.y);
      ctx.rotate(Math.atan2(hand.y - elbow.y, hand.x - elbow.x));
      ctx.scale(1, f.weapon === GUN && aiming(f) && aimAngle(f) > 90 ? -f.facing : f.facing); // the edge, the face or the grip down
      const heat = mv ? Math.min(1, f.moveFrame / mv.startup) * Math.max(0, 1 - Math.max(0, f.moveFrame - mv.startup - mv.active) / 14) : 0;
      drawWeapon(ctx, f.weapon);
      if (!this.low) shine(ctx, f.weapon, this.time + f.slot * 40, heat);
    }
    ctx.restore();
    if (aiming(f) && IN_AIM.some((bit) => f.prevInput & bit)) {
      // Dotted line along the path a bullet would take.
      const [dx, up] = dir(aimAngle(f));
      const y = f.y - ROSTER[f.char].stats.height * 0.62;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 11]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(f.x + dx * f.facing * 60, y - up * 60);
      ctx.lineTo(f.x + dx * f.facing * 230, y - up * 230);
      ctx.stroke();
      ctx.restore();
    }
    this.drawPosture(f, color, v.fig);
  }

  /** The guard while blocking, and a bar under the feet until posture is full again. */
  private drawPosture(f: Fighter, color: string, fig: Figure) {
    const ctx = this.ctx;
    const left = f.posture / POSTURE;
    if (f.state === ST.BLOCK && fig.pts.length) {
      const X = fig.pts.map((p) => p.x), Y = fig.pts.map((p) => p.y), [l, r, t, b] = [Math.min(...X), Math.max(...X), Math.min(...Y) - 12, Math.max(...Y)]; // around the way they stand
      ctx.save();
      ctx.beginPath();
      ctx.ellipse((l + r) / 2, (t + b) / 2, Math.max(25, (r - l) * 0.62 + 6), (b - t) * 0.6 + 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.12 + (f.hitstop > 0 ? 0.3 : 0);
      ctx.fill();
      ctx.globalAlpha = 0.35 + 0.65 * left;
      ctx.strokeStyle = left < 0.35 ? '#ff6b6b' : '#ffffff';
      ctx.lineWidth = 1 + 3 * left;
      ctx.stroke();
      ctx.restore();
    }
    if (left >= 1) return;
    ctx.fillStyle = 'rgba(8,10,24,0.7)';
    ctx.fillRect(f.x - 22, f.y + 8, 44, 6);
    ctx.fillStyle = f.state === ST.BREAK || left < 0.35 ? '#ff6b6b' : '#ffd23f';
    ctx.fillRect(f.x - 21, f.y + 9, 42 * left, 4);
  }
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
