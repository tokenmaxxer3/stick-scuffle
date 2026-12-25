// Hit detection and resolution, projectiles. Deterministic: plain arithmetic, fixed iteration order.
import {
  MARKS, ST, LAUNCH_SCALE, HITSTUN_PER_KB, WEIGHT_EFFECT, JUGGLE_LIFT, MAX_PERCENT,
  COMBO_DMG, COMBO_KB, STALE_MULT, WEAPON_MULT, BULLET, WEB, WEB_DRAG, CLONE, CLONE_SIGHT, CLONE_STAY, LATE, LATE_GAP, STRUNG, ORB, ULT_DRAG, ULT_HITSTOP,
  BREAKOUT, BURST, CLASH, COUNTER_MULT, GUTS_DEALT, GUTS_PARRY, GUTS_TAKEN, LIGHT_START, STAGGER_FRAMES, STANCE, STEER, RETURNED, IN_DOWN, IN_LEFT, IN_RIGHT, IN_UP,
} from './constants';
import { dir } from './dirs';
import { ROSTER } from './characters';
import { STAGES, platformX } from './stages';
import { isInvulnerable, moveOf, startMove, setState, endCombo, leaveGround, heldBy, breakPosture, aimAngle, catchOrb, nearbyFoe, openTo, type Emit } from './sim';
import type { Fighter, GameState, MoveDef } from './types';

interface HitParams {
  dmg: number;
  base: number;
  growth: number;
  angle: number;
  dirX: number; // 1 / -1: which way "forward" is for the launch angle
  moveId: number; // attacker slot * 64 + move index, for repeat-move staleness
  mult: number; // weapon damage multiplier
  weapon: number; // for the sound
  kbMult: number;
  push: number;
  carry: boolean; // multi-hits drag the victim along until the last one
  melee: boolean;
  grab?: string; // catch the victim and go on with this throw
  held?: boolean; // a hit on someone already held, which doesn't let go
  pull?: boolean;
  breaks?: boolean;
  ult?: boolean;
  to?: [number, number];
  x: number; // where the hit landed (for effects)
  y: number;
}

/** Circle vs a fighter's hurtbox (feet-anchored rectangle). */
export function touches(cx: number, cy: number, r: number, v: Fighter): boolean {
  const st = ROSTER[v.char].stats;
  const nx = Math.max(v.x - st.width / 2, Math.min(cx, v.x + st.width / 2));
  const ny = Math.max(v.y - st.height * (moveOf(v)?.duck ?? 1), Math.min(cy, v.y));
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy <= r * r;
}

function canBeHit(v: Fighter): boolean {
  return v.state !== ST.RESPAWN && !isInvulnerable(v);
}

/** `v` was hit by `a` a moment ago, so a grab with a `leash` can reel them in from afar. */
export function strung(s: GameState, a: Fighter, v: Fighter, leash: number): boolean {
  const stitched = v.marks > 0 && v.markBy === a.slot && ROSTER[a.char].mark!.leash;
  if ((!stitched && (v.lastHitBy !== a.slot || s.frame - v.lastHitFrame > STRUNG)) || v.state === ST.DEAD || v.state === ST.OUT || v.state === ST.RESPAWN) return false;
  const dx = v.x - a.x, dy = v.y - a.y;
  return dx * dx + dy * dy <= leash * leash;
}

/** The circles `a` is hitting with right now (or within `soon` frames), if it is a blow that another one can stop: not a grab, a throw or an ultimate. */
function blows(a: Fighter, soon = 0): [x: number, y: number, r: number][] {
  const mv = a.state === ST.ATTACK && a.hitstop === 0 ? moveOf(a)! : null;
  if (!mv || mv.hold || mv.grab || mv.ult || a.moveHit) return [];
  const range = WEAPON_MULT[a.weapon].range;
  return mv.hitboxes
    .filter((hb) => a.moveFrame + (a.moveHold ? 0 : soon) >= (hb.start ?? mv.startup + 1) && a.moveFrame <= (hb.end ?? mv.startup + mv.active))
    .map((hb) => [a.x + a.facing * hb.x * range, a.y - hb.y, hb.r * range]);
}

/** Two blows that meet: a number goes through a plain attack, and equals throw both of them back. Nobody wins by being one frame sooner. */
function clash(s: GameState, emit: Emit) {
  for (const a of s.fighters) for (const b of s.fighters) {
    if (b.slot <= a.slot || (b.x - a.x) * a.facing < 0 || (a.x - b.x) * b.facing < 0) continue;
    if (!blows(a).length && !blows(b).length) continue;
    const p = blows(a, CLASH.slack), q = blows(b, CLASH.slack);
    let met: [number, number] | null = null;
    for (const [x, y, r] of p) for (const [u, v, w] of q) {
      if (!met && (u - x) * (u - x) + (v - y) * (v - y) <= (r + w) * (r + w) * 0.7) met = [(x + u) / 2, (y + v) / 2];
    }
    if (!met) continue;
    const ga = ROSTER[a.char].groups[a.move] > 0, gb = ROSTER[b.char].groups[b.move] > 0;
    for (const [f, o] of [[a, b], [b, a]]) {
      if (ga !== gb && f === (ga ? a : b)) {
        f.hitstop = 4;
        continue;
      }
      f.move = -1;
      f.queue.length = 0;
      f.chase = f.doom = -1;
      setState(f, f.grounded ? ST.LAND : ST.AIR);
      f.timer = CLASH.lag;
      f.hitstop = CLASH.hitstop;
      f.vx = f.x < o.x ? -CLASH.push : CLASH.push;
      if (!f.grounded) f.vy = -3;
    }
    emit({ kind: 'clash', slot: a.slot, victim: b.slot, x: met[0], y: met[1], char: a.char, heavy: ga || gb, tag: `${b.slot}` });
  }
}

/** A blow cuts down what others have in the air: balls, webs and thrown weapons. */
function swat(s: GameState, a: Fighter, emit: Emit) {
  if (!s.projectiles.length) return;
  for (const [x, y, r] of blows(a)) for (const p of s.projectiles) {
    if (p.owner === a.slot || p.life <= 0 || p.kind === CLONE || p.kind === BULLET || (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) > (p.r + r) * (p.r + r)) continue;
    p.life = 0;
    a.hitstop = 4;
    emit({ kind: 'clash', slot: a.slot, victim: p.owner, x: p.x, y: p.y, char: a.char, weapon: p.kind, tag: `p${p.id}` });
  }
}

export function resolveCombat(s: GameState, emit: Emit) {
  if (!s.ez) {
    clash(s, emit);
    for (const a of s.fighters) swat(s, a, emit);
  }
  const hits: { a: Fighter; v: Fighter; p: HitParams }[] = [];
  for (const a of s.fighters) {
    if (a.state !== ST.ATTACK || a.hitstop > 0) continue;
    const mv = ROSTER[a.char].moveList[a.move];
    const weapon = mv.ult ? 0 : a.weapon; // an ultimate doesn't need one
    const w = WEAPON_MULT[weapon];
    const held = heldBy(s, a);
    const last = mv.hitboxes[mv.hitboxes.length - 1];
    const power = mv.charge ? 1 + (mv.charge.power * a.charge) / mv.charge.max : 1;
    for (const hb of mv.hitboxes) {
      const start = hb.start ?? mv.startup + 1;
      const end = hb.end ?? mv.startup + mv.active;
      if (mv.hold) {
        if (!held || a.moveFrame !== start || a.hitMask) continue;
        a.hitMask |= 1 << held.slot;
        hits.push({
          a, v: held, p: {
            dmg: hb.dmg, base: hb.base, growth: hb.growth, angle: hb.angle, dirX: a.facing,
            moveId: a.slot * 64 + a.move, mult: w.dmg, weapon, kbMult: w.kb, push: 1, carry: false, melee: true, ult: mv.ult,
            held: hb !== last, x: held.x, y: held.y - ROSTER[held.char].stats.height / 2,
          },
        });
        continue;
      }
      if (a.moveFrame < start || a.moveFrame > end) continue;
      const range = mv.grab ? 1 : w.range * power; // a weapon doesn't lengthen the arms
      const cx = a.x + a.facing * hb.x * range;
      const cy = a.y - hb.y;
      const r = hb.r * range;
      const o = s.orb;
      if (o && (cx - o.x) * (cx - o.x) + (cy - o.y) * (cy - o.y) <= (r + ORB.r) * (r + ORB.r)) catchOrb(s, a, emit);
      for (const v of s.fighters) {
        if (v === a || a.hitMask & (1 << v.slot) || !canBeHit(v) || (openTo(a, v) && ROSTER[a.char].groups[a.move] < 5)) continue; // what he is still doing doesn't knock them out of it
        const reeled = mv.leash && a.moveFrame === start && strung(s, a, v, mv.leash);
        if (!reeled && !touches(cx, cy, r, v)) continue;
        a.hitMask |= 1 << v.slot;
        const st = ROSTER[v.char].stats;
        const hitX = Math.max(v.x - st.width / 2, Math.min(cx, v.x + st.width / 2));
        const hitY = Math.max(v.y - st.height, Math.min(cy, v.y));
        hits.push({
          a, v, p: {
            dmg: hb.dmg, base: hb.base, growth: hb.growth, angle: hb.angle, dirX: a.facing,
            moveId: a.slot * 64 + a.move, mult: w.dmg * power, weapon, kbMult: w.kb * power,
            push: hb.push ?? 1, carry: !!hb.every, melee: true, x: hitX, y: hitY,
            grab: mv.grab, pull: hb.pull, breaks: mv.breaks || (mv.charge && a.charge === mv.charge.max), ult: mv.ult, to: hb.to,
          },
        });
      }
    }
  }
  // Applied after detection so simultaneous hits trade.
  for (const h of hits) {
    if (!h.p.grab) applyHit(s, h.a, h.v, h.p, emit);
    // Two grabs at once push both away.
    else if (hits.some((g) => g.p.grab && g.a === h.v && g.v === h.a)) h.v.vx = h.a.facing * 7;
    // Skipped if he was just hit himself, or already caught someone else.
    else if (h.a.state === ST.ATTACK && moveOf(h.a)!.grab === h.p.grab) catchVictim(s, h.a, h.v, h.p.grab, emit);
  }
}

export function catchVictim(s: GameState, a: Fighter, v: Fighter, throwKey: string, emit: Emit) {
  if (v.state !== ST.HITSTUN && v.state !== ST.GRABBED && v.state !== ST.BREAK) endCombo(v);
  for (const h of s.fighters) if (h.grab === v.slot) h.grab = -1;
  if (Math.abs(v.x - a.x) > 30) a.facing = v.x > a.x ? 1 : -1; // reeled in from behind
  startMove(s, a, throwKey, emit);
  a.grab = v.slot;
  a.vx *= 0.2;
  a.vy *= 0.2;
  v.vx = v.vy = v.lvx = v.lvy = 0;
  v.move = -1;
  v.fastFall = false;
  v.facing = -a.facing;
  if (v.grounded) leaveGround(v);
  setState(v, ST.GRABBED);
  a.hitstop = v.hitstop = moveOf(a)!.cutscene ? 0 : 4;
  emit({ kind: 'grab', slot: a.slot, victim: v.slot, x: v.x, y: v.y - 36, char: a.char, move: throwKey, tag: `${v.slot}` });
}

/** The moves that leave a mark: 1 to 3, their throws and a counter strike. */
const MARKING = /^(m[123]t?|counterStrike)$/;

export const earn = (s: GameState, f: Fighter, guts: number) => { f.guts = Math.min(s.breakouts, f.guts + guts); };

function applyHit(s: GameState, a: Fighter, v: Fighter, p: HitParams, emit: Emit) {
  const vm = moveOf(v);
  // Counter (not against grabs, which never get here): the defender slips past and strikes back instead of getting hit.
  if (vm?.counter && !p.ult && p.weapon !== BREAKOUT && v.state === ST.ATTACK && v.moveFrame >= vm.counter.from && v.moveFrame <= vm.counter.to) {
    v.facing = a.x >= v.x ? 1 : -1;
    if (p.melee) a.hitstop = 14;
    startMove(s, v, vm.counter.strike, emit, a.slot);
    v.invuln = Math.max(v.invuln, 20);
    emit({ kind: 'counter', slot: v.slot, x: v.x, y: v.y - 40, char: v.char, tag: `${a.slot}` });
    if (p.melee) wearDown(v, a, STANCE.caught, emit);
    return;
  }

  if (v.state === ST.BLOCK && !p.ult) {
    if (v.parry > 0 && p.weapon !== LATE) return parry(s, a, v, p, emit);
    const dmg = p.dmg * p.mult;
    v.posture = p.breaks ? 0 : v.posture - dmg;
    v.hitstop = Math.floor(3 + dmg * 0.4);
    if (p.melee) {
      a.hitstop = v.hitstop;
      a.vx = -p.dirX * 2;
    }
    v.vx = p.dirX * (2 + dmg * 0.25);
    if (v.posture <= 0) breakPosture(v, emit);
    else {
      v.timer = Math.floor(4 + dmg * 0.6);
      emit({ kind: 'block', slot: a.slot, victim: v.slot, x: p.x, y: p.y, char: a.char, dmg, tag: `${p.moveId}-${v.slot}` });
    }
    wearDown(a, v, dmg * STANCE.blocked, emit);
    return;
  }

  const key = ROSTER[a.char].moveKeys[p.moveId % 64];
  const plain = ROSTER[a.char].groups[p.moveId % 64] === 0;
  const comboing = v.state === ST.HITSTUN || v.state === ST.GRABBED || openTo(a, v); // broken in the middle of a combo, it goes on
  // Caught in the middle of something, or right after a breakout that touched nobody.
  const caught = !s.ez && !comboing && !p.ult && p.weapon !== LATE && ((v.state === ST.ATTACK && !v.moveHit) || v.state === ST.BURST);
  // He held his breath for this one (in EZ Mode too: it is his own doing, not their mistake).
  const full = ROSTER[a.char].breath, breath = !!full && a.breath >= full && !comboing && !p.ult && p.melee, counter = caught || breath;
  if (!comboing) {
    endCombo(v);
    v.comboMult = s.ez ? 1 : counter || v.state === ST.BREAK ? 1.1 : plain ? LIGHT_START : 1;
  }
  const n = Math.min(v.comboCount, 63); // hits before this one
  const tired = p.ult || ROSTER[a.char].moveList[p.moveId % 64]?.final ? 0 : n;
  // A move used again in the same combo is stale, but later hits of one swing (multi-hits, launch finishers) are not.
  const stale = !(p.melee && a.moveHit) && v.comboMoves.includes(p.moveId);
  const mark = ROSTER[a.char].mark;
  const pop = mark && key === 'm4' && p.growth > 0 && v.markBy === a.slot ? v.marks : 0; // the finisher sets off what the other moves left
  const dmg = (p.dmg + (pop && pop * mark!.dmg)) * p.mult * COMBO_DMG[tired] * (tired ? v.comboMult : 1) * (counter ? COUNTER_MULT : 1);
  const before = v.percent;
  v.percent = Math.min(MAX_PERCENT, v.percent + dmg);
  v.breath = 0;
  if (breath) {
    a.breath = 0;
    emit({ kind: 'breath', slot: a.slot, victim: v.slot, x: p.x, y: p.y, char: a.char, dx: p.dirX, tag: 'h' });
  }
  v.lastHitBy = a.slot;
  v.lastHitFrame = s.frame;
  a.damageDealt += dmg;
  if (!p.ult) {
    earn(s, v, dmg * GUTS_TAKEN);
    earn(s, a, dmg * GUTS_DEALT);
  }
  // A projectile counts as its move landing while its owner is still in that move.
  if (p.melee || (a.state === ST.ATTACK && a.move === p.moveId % 64)) {
    a.moveHit = true;
    a.target = v.slot;
    a.recoveryUsed = false; // chasing someone off the stage leaves a way back
  }
  const hitstop = !p.ult ? Math.min(20, Math.floor(3 + dmg * 0.5)) : p.carry ? 0 : ULT_HITSTOP;

  // Armor: while winding up, weak hits only deal damage. Nobody braces for a hit that is already over.
  if (vm?.armor && !p.ult && p.weapon !== LATE && p.weapon !== BREAKOUT && v.state === ST.ATTACK && v.moveFrame <= vm.startup && dmg < vm.armor) {
    v.hitstop = hitstop;
    if (p.melee) a.hitstop = hitstop;
    if (mark?.fuse && !v.marks) Object.assign(v, { marks: 3, markBy: a.slot, markLeft: LATE_GAP }); // but the second one is on its way
    emit({ kind: 'armor', slot: a.slot, x: p.x, y: p.y, char: a.char, victim: v.slot, dmg, tag: `${p.moveId}-${v.slot}` });
    return;
  }

  if (p.held) {
    a.hitstop = v.hitstop = hitstop + 3;
    v.comboCount = n + 1;
    v.comboDmg += dmg;
    v.comboBy = a.slot;
    emit({ kind: 'hit', slot: a.slot, victim: v.slot, x: p.x, y: p.y, char: a.char, move: key, dmg, kb: 30, dx: p.dirX, dy: 0, weapon: p.weapon, tag: `${p.moveId}-${v.slot}` });
    return;
  }

  const weight = 1 + (ROSTER[v.char].stats.weight - 1) * WEIGHT_EFFECT;
  const staleMult = stale ? STALE_MULT : 1;
  const kb = ((p.base + (p.growth * (before + dmg)) / 100) / weight) * p.kbMult * staleMult * COMBO_KB[tired] * (pop ? 1 + pop * mark!.kb : 1);
  const stun = Math.max(1, Math.round(kb * HITSTUN_PER_KB) + (counter ? 6 : 0));
  const [dx, dy] = dir(p.angle);
  const speed = kb * LAUNCH_SCALE * p.push;
  v.lvx = dx * p.dirX * speed;
  // Someone already in the air is lifted less, or a long combo would carry them out through the top.
  v.lvy = -dy * speed * (comboing && !v.grounded && !p.ult ? JUGGLE_LIFT : 1);
  if (!s.ez && !p.carry && !p.ult && p.push >= 1) { // the launched bend their flight a little
    const held = v.prevInput;
    v.lvx += ((held & IN_RIGHT ? 1 : 0) - (held & IN_LEFT ? 1 : 0)) * speed * STEER;
    v.lvy += ((held & IN_DOWN ? 1 : 0) - (held & IN_UP ? 1 : 0)) * speed * STEER * 0.6;
  }
  if (p.carry) {
    v.lvx = a.vx;
    v.lvy = a.vy;
    if (p.ult) v.dropTimer = 10; // soft platforms don't get in the way
    if (p.to) {
      v.lvx += (a.x + a.facing * p.to[0] - v.x) * ULT_DRAG;
      v.lvy += (a.y - p.to[1] + ROSTER[v.char].stats.height / 2 - v.y) * ULT_DRAG;
    }
  } else if (p.melee && !a.grounded) {
    // The swing takes the attacker's speed, so a chase doesn't carry him out with the victim.
    a.vx *= 0.4;
    a.vy *= 0.4;
  }
  v.vx = 0;
  v.vy = 0;
  if (v.grounded) {
    if (v.lvy > 0) v.lvy = -v.lvy * 0.5; // spiked on the ground: pop up instead
    if (v.lvy < -1.5) leaveGround(v);
  }
  if (p.pull) {
    // Uptilt: the attacker goes up with them.
    if (a.grounded) leaveGround(a);
    a.fastFall = false;
    a.vx = 0;
    a.vy = v.lvy * 0.85;
  }
  const bounce = p.melee ? moveOf(a)?.bounce : 0;
  if (bounce) {
    if (a.grounded) leaveGround(a);
    a.vy = -bounce;
    a.airDashUsed = false;
  }
  v.move = -1;
  v.doom = -1;
  v.fastFall = false;
  v.recoveryUsed = false;
  v.wallJumpUsed = false;
  v.slipLock = false;
  setState(v, ST.HITSTUN);
  v.hitstun = stun;
  v.hitstop = hitstop;
  if (p.melee) a.hitstop = hitstop;

  v.comboCount = n + 1;
  v.comboDmg += dmg;
  v.comboBy = a.slot;
  if (pop) {
    v.marks = 0;
    for (let i = 0; i < 4; i++) a.cds[i] = Math.max(0, a.cds[i] - pop * (mark!.refresh ?? 0));
    if (mark!.breath) a.breath = Math.min(full!, a.breath + pop * mark!.breath);
    emit({ kind: 'pop', slot: a.slot, victim: v.slot, x: v.x, y: v.y - 36, char: a.char, marks: pop, dx: p.dirX, tag: `${v.slot}` });
  } else if (mark && (mark.all ? key !== 'm4' : MARKING.test(key)) && !v.comboMoves.includes(p.moveId)) {
    v.marks = v.markBy === a.slot ? Math.min(MARKS.max, v.marks + 1) : 1;
    v.markBy = a.slot;
    v.markLeft = mark.fuse ?? MARKS.life;
  }
  v.comboMoves.push(p.moveId);
  if (v.comboCount >= 2) a.longestCombo = Math.max(a.longestCombo, v.comboCount);

  if (ROSTER[a.char].groups[p.moveId % 64] < 4) wearDown(a, v, p.dmg * p.mult, emit);

  ROSTER[a.char].hooks.onHit?.(a, v, s, key);
  emit({
    kind: 'hit', slot: a.slot, victim: v.slot, x: p.x, y: p.y, char: a.char, move: key, dmg, kb,
    dx: v.lvx, dy: v.lvy, heavy: kb > 90, counter: caught || undefined, stance: v.stanceBy === a.slot ? v.stance / (ROSTER[a.char].stance?.max ?? 1) : undefined, weapon: p.weapon, tag: `${p.moveId}-${v.slot}`,
  });
  if (pop && mark!.chain && p.melee) for (const o of s.fighters) {
    const [cx, cy] = [o.x - v.x, o.y - v.y];
    if (o === a || o === v || a.hitMask & (1 << o.slot) || !canBeHit(o) || cx * cx + cy * cy > mark!.chain ** 2) continue;
    applyHit(s, a, o, { ...p, dmg: 5, base: 44, growth: 40, melee: false, dirX: cx < 0 ? -1 : 1, x: o.x, y: o.y - 36 }, emit);
  }
}

/** `a` lands something on `v`: a little less of their stance is left. At its end they drop to their knees, wherever they are. */
function wearDown(a: Fighter, v: Fighter, by: number, emit: Emit) {
  const max = ROSTER[a.char].stance?.max;
  if (!max || (!v.stance && v.stanceRest) || (v.stanceBy === a.slot && v.stance >= max)) return;
  v.stance = Math.min(max, (v.stanceBy === a.slot ? v.stance : 0) + by);
  v.stanceBy = a.slot;
  v.stanceRest = STANCE.rest;
  if (v.stance < max) return;
  setState(v, ST.BREAK);
  v.move = v.chase = v.doom = v.grab = -1;
  v.queue.length = 0;
  v.timer = STANCE.open;
  v.vx = v.vy = v.lvx = v.lvy = v.hitstun = 0;
  a.hitstop = v.hitstop = STANCE.hitstop;
  emit({ kind: 'open', slot: a.slot, victim: v.slot, x: v.x, y: v.y - 36, char: a.char, dx: a.facing, tag: `${v.slot}` });
}

/** Blocked at the last moment: whoever swung staggers, and whatever was shot flies back. */
function parry(s: GameState, a: Fighter, v: Fighter, p: Pick<HitParams, 'x' | 'y' | 'dirX' | 'moveId' | 'melee'>, emit: Emit) {
  setState(v, ST.IDLE); // free at once, and still blocking if block is held
  v.hitstop = 9;
  v.invuln = 3;
  v.parryCd = 0;
  earn(s, v, GUTS_PARRY);
  if (p.melee) {
    a.move = -1;
    a.chase = a.doom = -1;
    a.queue.length = 0;
    a.vx = -p.dirX * 5;
    a.hitstop = 9;
    setState(a, ST.BREAK);
    a.timer = STAGGER_FRAMES;
    wearDown(v, a, STANCE.caught, emit);
  }
  emit({ kind: 'parry', slot: v.slot, victim: a.slot, x: p.x, y: p.y, char: v.char, dx: -p.dirX, tag: `${p.moveId}` });
}

/** Everyone close to somebody who breaks out is thrown back. Whoever saw it coming and blocks can hit back. */
export function burstOut(s: GameState, f: Fighter, emit: Emit) {
  for (const v of s.fighters) {
    if (v === f || !canBeHit(v) || !touches(f.x, f.y - 34, BURST.r, v)) continue;
    const dirX = v.x < f.x ? -1 : 1;
    applyHit(s, f, v, {
      dmg: BURST.dmg, base: BURST.base, growth: 0, angle: BURST.angle, dirX, moveId: f.slot * 64 + 61, mult: 1, weapon: BREAKOUT,
      kbMult: 1, push: 1, carry: false, melee: false, x: v.x - dirX * 10, y: v.y - 36,
    }, emit);
  }
}

/** A blow that was faster than the pain arrives (see Mark.fuse), from the left and from the right in turn. */
export function landLate(s: GameState, v: Fighter, emit: Emit) {
  const a = s.fighters[v.markBy], dirX = v.marks % 2 ? 1 : -1;
  v.marks--;
  if (!canBeHit(v)) return; // dodged it
  applyHit(s, a, v, {
    dmg: ROSTER[a.char].mark!.dmg, base: 32, growth: 2, angle: 80, dirX, moveId: a.slot * 64 + 62, // stale-move slot of its own
    mult: 1, weapon: LATE, kbMult: 1, push: 0.7, carry: false, melee: false, x: v.x - dirX * 8, y: v.y - 38 - v.marks * 6,
  }, emit);
}

// ---------- projectiles ----------

/** `toward` is in degrees from straight ahead. */
export function spawnProjectile(s: GameState, f: Fighter, mv: MoveDef, toward: number, emit: Emit) {
  const pd = mv.projectile!;
  const kind = mv.aimed ? BULLET : pd.web ? WEB : pd.clones ? CLONE : 0;
  let mine = 0;
  for (const p of s.projectiles) if (p.owner === f.slot && p.kind === kind) mine++;
  if (mine >= pd.max) return;
  const mult = WEAPON_MULT[f.weapon].dmg;
  const st = ROSTER[f.char].stats;
  if (mv.aimed) {
    if (aimAngle(f) > 90) f.facing = -f.facing;
    const angle = aimAngle(f);
    const [dx, up] = dir(angle);
    const [x, y] = [f.x, f.y - st.height * 0.62]; // from the chest, so nobody is too close to hit
    f.ammo--;
    s.projectiles.push({
      id: s.nextId++, owner: f.slot, kind, x, y, vx: dx * f.facing * pd.speed, vy: -up * pd.speed,
      r: pd.r, dmg: pd.dmg, base: pd.base, growth: pd.growth, angle, life: pd.life, move: f.move,
    });
    emit({ kind: 'gun', slot: f.slot, x, y, dx: dx * f.facing, dy: -up, char: f.char, tag: `${s.nextId}` });
    return;
  }
  const [dx, up] = dir(toward);
  if (pd.clones) {
    // It is thrown at where they will be by then. With nobody near, all of them meet a little way ahead.
    const v = nearbyFoe(s, f, CLONE_SIGHT), trip = Math.round(pd.clones / pd.speed), lead = trip * 0.7;
    const [mx, my] = !v ? [0, 0] : v.state === ST.HITSTUN ? [v.lvx, v.lvy] : [v.vx, v.vy];
    const tx = v ? v.x + mx * lead : f.x + f.facing * 120;
    const ty = v ? v.y - ROSTER[v.char].stats.height / 2 + my * lead : f.y - st.height / 2;
    const [ox, oy] = [f.facing * dx * pd.clones, -up * pd.clones];
    s.projectiles.push({
      id: s.nextId++, owner: f.slot, kind, x: tx + ox, y: ty + oy, vx: -ox / trip, vy: -oy / trip,
      r: pd.r, dmg: pd.dmg * mult, base: pd.base * mult, growth: pd.growth, angle: pd.angle, life: trip + CLONE_STAY, move: f.move,
    });
    emit({ kind: 'shoot', slot: f.slot, x: tx + ox, y: ty + oy, char: f.char, weapon: kind, tag: `${s.nextId}` });
    return;
  }
  s.projectiles.push({
    id: s.nextId++,
    owner: f.slot,
    kind,
    x: f.x + f.facing * (st.width / 2 + 8),
    y: f.y - st.height * 0.55,
    vx: f.facing * dx * pd.speed,
    vy: -up * pd.speed,
    r: pd.r,
    dmg: pd.dmg * mult,
    base: pd.base * mult,
    growth: pd.growth,
    angle: pd.angle,
    life: pd.life,
    move: f.move,
  });
  emit({ kind: 'shoot', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: `${s.nextId}` });
}

export function updateProjectiles(s: GameState, emit: Emit) {
  if (!s.projectiles.length) return;
  const plats = STAGES[s.stage].platforms;
  for (const p of s.projectiles) {
    if (p.kind === WEB) p.vx *= WEB_DRAG;
    else if (p.kind > 0 && p.kind < BULLET) p.vy += 0.35; // thrown weapons arc down
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    for (const pl of plats) {
      if (pl.soft) continue;
      const px = platformX(pl, s.frame);
      if (p.x > px && p.x < px + pl.w && p.y > pl.y && p.y < pl.y + pl.h) p.life = 0;
    }
  }
  // Projectiles from different owners cancel each other.
  for (let i = 0; i < s.projectiles.length; i++) {
    const p = s.projectiles[i];
    for (let j = i + 1; j < s.projectiles.length; j++) {
      const q = s.projectiles[j];
      if (p.owner === q.owner || p.life <= 0 || q.life <= 0) continue;
      const dx = p.x - q.x, dy = p.y - q.y, rr = p.r + q.r;
      if (dx * dx + dy * dy <= rr * rr) p.life = q.life = 0;
    }
  }
  for (const p of s.projectiles) {
    if (p.life <= 0) continue;
    for (const v of s.fighters) {
      if (v.slot === p.owner || !canBeHit(v) || !touches(p.x, p.y, p.r, v)) continue;
      const a = s.fighters[p.owner];
      if (v.state === ST.BLOCK && v.parry > 0) { // sent back, faster, and it is theirs now
        parry(s, a, v, { x: p.x, y: p.y, dirX: p.vx >= 0 ? 1 : -1, moveId: p.owner * 64 + p.move, melee: false }, emit);
        if (p.kind === CLONE || p.kind === WEB) p.life = 0;
        else {
          p.owner = v.slot;
          p.move = RETURNED;
          p.vx *= -1.25;
          p.vy = p.kind === BULLET ? -p.vy : -Math.abs(p.vy) * 0.5;
          p.life = Math.max(p.life, 60);
        }
        break;
      }
      applyHit(s, a, v, {
        dmg: p.dmg, base: p.base, growth: p.growth, angle: p.angle, dirX: p.vx >= 0 ? 1 : -1,
        moveId: p.owner * 64 + p.move, mult: 1, weapon: p.kind, kbMult: 1, push: 1, carry: false, melee: false, x: p.x, y: p.y,
      }, emit);
      p.life = 0;
      break;
    }
  }
  for (const p of s.projectiles) if (p.kind === CLONE && p.life <= 0) emit({ kind: 'puff', slot: p.owner, x: p.x, y: p.y, char: s.fighters[p.owner].char, tag: `${p.id}` });
  s.projectiles = s.projectiles.filter((p) => p.life > 0);
}
