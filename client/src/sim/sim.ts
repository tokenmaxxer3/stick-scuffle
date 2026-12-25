// Deterministic simulation. Reads only the state, constant data and this frame's inputs.
// No Date/performance/Math.random/DOM/audio here, and no trig or pow (see dirs.ts).
import {
  MARKS, MAX_PERCENT, IN_LEFT, IN_RIGHT, IN_DOWN, IN_JUMP, IN_DODGE, IN_GRAB, IN_MOVES, IN_UP, IN_ATTACK, IN_BLOCK, IN_AIM, BASIC, UPTILT,
  ST, PHASE, COUNTDOWN_FRAMES, TIMER_FRAMES, BUFFER_FRAMES, MOVE_BUFFER_FRAMES, MOVE_QUEUE, STRING_FRAMES, CHASE_RANGE, CHASE_SPEED, CHASE_DRIFT, HOLD_PULL, BEHIND, JUMPSQUAT_FRAMES, LAND_LAG,
  STANCE, POSTURE, POSTURE_DRAIN, POSTURE_REGEN, BLOCK_DROP, BREAK_FRAMES, DROP_HOLD_FRAMES, DROP_FRAMES, DODGE_INVULN_FROM, DODGE_INVULN_TO, SPOT_DODGE_FRAMES,
  AIR_DODGE_FRAMES, AIR_DODGE_SPEED, DODGE_COOLDOWN, TAP_FRAMES, DASH_FRAMES, DASH_DECAY, DASH_COOLDOWN, WALL_JUMP_VX, RESPAWN_WAIT, RESPAWN_INVULN,
  RESPAWN_HEIGHT, LAUNCH_DECAY, KO_CREDIT_FRAMES, SQRT1_2, WEAPON_MULT, HITSTUN_GRAVITY,
  CRATE_EVERY, MAX_CRATES, CRATE_LIFE, CRATE_SIZE, CRATE_DROP_Y, THROW, GUN, AMMO, ORB, ULT_FREEZE, LATE_GAP, SKIP,
  LOW, BURST, BURST_AFTER, STOP_SHORT, DELAY, EZ_QUEUE, GUTS_SLIP, PARRY_AGAIN, PARRY_FRAMES, SLIP_SPEED, SLIP_WINDOW, TECH_FRAMES, WINDUP,
} from './constants';
import { burstOut, catchVictim, earn, landLate, resolveCombat, touches, updateProjectiles, spawnProjectile } from './combat';
import { DEFAULT_BREAKOUTS } from '@stick/shared';
import { STAGES, platformX, platformOffset } from './stages';
import { ROSTER } from './characters';
import type { Crate, Fighter, GameState, SimEvent, MoveDef } from './types';
import { seedRng, rand } from './prng';

export interface MatchConfig {
  stage: number;
  stocks: number; // 0 = endless (training)
  timer: boolean;
  weapons: boolean;
  ez?: boolean;
  breakouts?: number;
  seed: number;
  players: { char: number; color: number; cpu?: boolean }[];
}

export type Emit = (e: Omit<SimEvent, 'id' | 'frame'> & { tag: string }) => void;

export function createGame(cfg: MatchConfig): GameState {
  const stage = STAGES[cfg.stage];
  const s: GameState = {
    frame: 0,
    phase: PHASE.COUNTDOWN,
    phaseTimer: COUNTDOWN_FRAMES,
    rng: seedRng(cfg.seed),
    stage: cfg.stage,
    stocks: cfg.stocks,
    timer: cfg.timer,
    weapons: cfg.weapons,
    ez: cfg.ez ?? false,
    breakouts: cfg.breakouts ?? DEFAULT_BREAKOUTS,
    timeLeft: TIMER_FRAMES,
    winner: -1,
    endFrame: -1,
    fighters: [],
    projectiles: [],
    crates: [],
    nextCrate: 0,
    orb: null,
    nextOrb: COUNTDOWN_FRAMES + ORB.first,
    nextId: 1,
    votes: 0,
  };
  cfg.players.forEach((p, i) => {
    const [x, y] = stage.spawns[i % stage.spawns.length];
    s.fighters.push({ ...newFighter(i, p.char, p.color, x, y, cfg.stocks, s.breakouts), cpu: !!p.cpu });
  });
  return s;
}

export function newFighter(slot: number, char: number, color: number, x: number, y: number, stocks: number, guts: number): Fighter {
  return {
    slot, char, color, x, y, vx: 0, vy: 0, lvx: 0, lvy: 0,
    facing: x <= 0 ? 1 : -1, grounded: true, ground: 0, state: ST.IDLE, stateFrame: 0, timer: 0,
    move: -1, moveFrame: 0, moveHold: 0, moveHit: false, hitMask: 0, target: -1, chase: -1, charge: 0, doom: -1, delay: 0, cds: [0, 0, 0, 0, 0, 0, 0, 0], grab: -1, posture: POSTURE,
    parry: 0, parryCd: 0, guts, slipLock: false,
    percent: 0, stocks: stocks || 1,
    jumpsLeft: ROSTER[char].stats.airJumps, airDodgeUsed: false, airDashUsed: false, recoveryUsed: false, wallJumpUsed: false,
    wallDir: 0, fastFall: false, dropTimer: 0, downHeld: 0, dodgeCd: 0, dashCd: 0, tap: 0, invuln: 0, hitstun: 0, hitstop: 0,
    prevInput: 0, bufJump: 0, bufMove: 0, queue: [], stringNext: -1, stringTimer: 0, bufGrab: 0, bufDodge: 0, bufDash: 0,
    comboCount: 0, comboDmg: 0, comboBy: -1, comboMult: 1, comboMoves: [], lastHitBy: -1, lastHitFrame: -1000, marks: 0, markBy: -1, markLeft: 0, stance: 0, stanceBy: -1, stanceRest: 0, breath: 0,
    kos: 0, falls: 0, damageDealt: 0, longestCombo: 0, weapon: 0, ammo: AMMO, ult: false, cpu: false,
  };
}

/** Advance the game by one frame. `events` collects sounds/visual cues; pass null when headless. */
export function step(s: GameState, inputs: readonly number[], events: SimEvent[] | null): void {
  s.frame++;
  const emit: Emit = (e) => {
    if (!events) return;
    const { tag, ...rest } = e;
    events.push({ ...rest, id: `${s.frame}:${e.slot}:${e.kind}:${tag}`, frame: s.frame });
  };

  if (s.phase === PHASE.OVER) return;
  if (s.phase === PHASE.COUNTDOWN) {
    for (const f of s.fighters) f.prevInput = inputs[f.slot] ?? 0;
    if (--s.phaseTimer <= 0) s.phase = PHASE.PLAY;
    return;
  }

  const star = starOf(s);
  if (star) voteToSkip(s, star, inputs, emit);
  else s.votes = 0;
  carryOnMovingPlatforms(s);
  for (const f of s.fighters) updateFighter(s, f, inputs[f.slot] ?? 0, emit);
  holdVictims(s);
  resolveCombat(s, emit);
  if (!s.fighters.some(stopsTime)) {
    for (const f of s.fighters) {
      wearMarks(s, f, emit);
      recover(s, f);
    }
    updateProjectiles(s, emit);
    if (s.weapons) {
      updateCrates(s, emit);
      updateOrb(s, emit);
    }
  } else {
    // Whatever counts in frames of the match waits as well.
    s.nextOrb++;
    if (s.nextCrate) s.nextCrate++;
    s.timeLeft++;
    for (const f of s.fighters) {
      f.lastHitFrame++;
      if (star) f.bufJump = 0; // it was a vote
    }
  }
  for (const f of s.fighters) checkBlastZone(s, f, emit);
  checkEnd(s);
}

// ---------- fighters ----------

export function charOf(f: Fighter) {
  return ROSTER[f.char];
}

export function moveOf(f: Fighter): MoveDef | null {
  return f.move >= 0 ? ROSTER[f.char].moveList[f.move] : null;
}

/** Winding up an ultimate, or in its cutscene: everything else in the match stands still. */
export const stopsTime = (f: Fighter) => f.state === ST.ATTACK && !!moveOf(f)!.ult && f.moveFrame <= (moveOf(f)!.cutscene ?? ULT_FREEZE);

/** Whose cutscene fills the screen right now. */
export const starOf = (s: GameState) => s.fighters.find((f) => stopsTime(f) && moveOf(f)!.cutscene && f.moveFrame > moveOf(f)!.lead!);

/** Pressing Jump during a cutscene is a vote to skip it. Once every player but the CPUs has, the rest of it runs through at once, so the match is where it would be after watching it. */
function voteToSkip(s: GameState, star: Fighter, inputs: readonly number[], emit: Emit) {
  const { lead, cutscene } = moveOf(star)!, voters = s.fighters.filter((f) => !f.cpu);
  if (star.moveFrame < lead! + SKIP.from) return;
  for (const f of voters) if ((inputs[f.slot] ?? 0) & ~f.prevInput & IN_JUMP) s.votes |= 1 << f.slot;
  if (!s.votes || voters.some((f) => !(s.votes & (1 << f.slot)))) return;
  for (let n = cutscene! - SKIP.last - star.moveFrame; n > 0; n--) for (const f of s.fighters) updateFighter(s, f, f.prevInput, emit);
}

export function isInvulnerable(f: Fighter): boolean {
  if (f.invuln > 0 || f.state === ST.DEAD || f.state === ST.OUT) return true;
  if (f.state === ST.DODGE) return f.stateFrame >= DODGE_INVULN_FROM && f.stateFrame <= DODGE_INVULN_TO;
  const mv = moveOf(f);
  return !!(mv && mv.invulnFrom && f.moveFrame >= mv.invulnFrom && f.moveFrame <= (mv.invulnTo ?? 0));
}

/** The kind of marks somebody has on them. */
export const markOn = (s: GameState, f: Fighter) => (f.marks ? ROSTER[s.fighters[f.markBy].char].mark : undefined);

function wearMarks(s: GameState, f: Fighter, emit: Emit) {
  if (!f.marks) return;
  if (markOn(s, f)?.fuse) {
    if (f.hitstop > 0 || f.state === ST.GRABBED || --f.markLeft > 0) return;
    f.markLeft = LATE_GAP;
    return landLate(s, f, emit);
  }
  const burn = markOn(s, f)?.burn; // in the menu's fight whoever left them may have been replaced
  if (burn && f.markLeft % MARKS.burnEvery === 0) {
    f.percent = Math.min(MAX_PERCENT, f.percent + burn * f.marks);
    s.fighters[f.markBy].damageDealt += burn * f.marks;
  }
  if (--f.markLeft <= 0) f.marks = 0;
}

/** A stance comes back once nobody has worn it down for a moment. A broken one is whole again after the deathblow, or when they are back on their feet. */
function recover(s: GameState, f: Fighter) {
  if (f.stance && f.stance >= (ROSTER[s.fighters[f.stanceBy].char].stance?.max ?? 0)) { // in the menu's fight whoever wore it down may have been replaced
    if (f.state === ST.BREAK || f.state === ST.GRABBED) return;
    f.stance = 0;
    f.stanceRest = STANCE.calm;
  } else if (f.stanceRest > 0) f.stanceRest--;
  else f.stance = Math.max(0, f.stance - STANCE.regen);
}

/** Whether `v` is on their knees in front of `a`, who can end it with any attack. */
export function openTo(a: Fighter, v: Fighter): boolean {
  const st = ROSTER[a.char].stance;
  return !!st && v.state === ST.BREAK && v.stanceBy === a.slot && v.stance >= st.max && Math.abs(v.x - a.x) < STANCE.reach && Math.abs(v.y - a.y) < 100;
}

export function setState(f: Fighter, state: number) {
  f.state = state;
  f.stateFrame = 0;
}

function horiz(input: number) {
  return (input & IN_RIGHT ? 1 : 0) - (input & IN_LEFT ? 1 : 0);
}

/** Where the gun points, in degrees from straight ahead (90 up, 180 behind): the aim keys held, or forward. */
export function aimAngle(f: Fighter): number {
  const held = (i: number) => (f.prevInput & IN_AIM[i] ? 1 : 0);
  const x = (held(1) - held(0)) * f.facing;
  const y = held(2) - held(3);
  return x === 0 ? 90 * y : x > 0 ? 45 * y : 180 - 45 * y;
}

export const gunLoaded = (f: Fighter) => f.weapon === GUN && f.ammo > 0;

function updateFighter(s: GameState, f: Fighter, input: number, emit: Emit) {
  const pressed = input & ~f.prevInput;
  f.prevInput = input;
  if (f.state === ST.OUT) return;
  const ch = ROSTER[f.char];

  // Hitstop freezes the fighter; presses are still buffered and the buffer doesn't run down.
  if (f.hitstop > 0) {
    f.hitstop--;
    bufferPresses(s, f, input, pressed);
    return;
  }
  if (f.bufJump > 0) f.bufJump--;
  // Queued numbers wait while the current move can still hit or has hit; they expire once it misses.
  const mv = f.state === ST.ATTACK ? ch.moveList[f.move] : null;
  const waiting = mv && (f.moveHit || f.moveFrame <= mv.startup + mv.active);
  if (f.bufMove > 0 && !waiting && --f.bufMove === 0) f.queue.length = 0;
  if (f.stringTimer > 0) f.stringTimer--;
  if (f.bufGrab > 0) f.bufGrab--;
  if (f.bufDodge > 0) f.bufDodge--;
  f.bufDash -= Math.sign(f.bufDash);
  f.tap -= Math.sign(f.tap);
  bufferPresses(s, f, input, pressed);
  if (f.invuln > 0) f.invuln--;
  if (f.dodgeCd > 0) f.dodgeCd--;
  if (f.dashCd > 0) f.dashCd--;
  if (f.parry > 0) f.parry--;
  if (f.parryCd > 0) f.parryCd--;
  for (let i = 0; i < f.cds.length; i++) if (f.cds[i] > 0) f.cds[i]--;
  if (f.dropTimer > 0) f.dropTimer--;
  if (f.state !== ST.BLOCK) f.posture = Math.min(POSTURE, f.posture + POSTURE_REGEN);
  f.stateFrame++;

  const st = ch.stats;
  const hx = horiz(input);
  const down = (input & IN_DOWN) !== 0;

  if (f.state === ST.DEAD) {
    if (--f.timer <= 0) respawn(s, f, emit);
    return;
  }
  if (f.state === ST.RESPAWN) {
    if (--f.timer <= 0 || pressed & (IN_AIM[0] - 1)) setState(f, ST.AIR); // any key but the aim keys
    else return;
  }

  switch (f.state) {
    case ST.IDLE:
    case ST.RUN:
      if (tryActions(s, f, hx, down, emit)) break;
      if (input & IN_BLOCK) startBlock(s, f);
      else groundMove(s, f, hx, down, emit);
      if (ch.breath && f.state === ST.IDLE && f.vx === 0 && f.breath < ch.breath && ++f.breath === ch.breath) emit({ kind: 'breath', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'b' });
      break;
    case ST.AIR:
      if (!tryActions(s, f, hx, down, emit)) airMove(f, hx, pressed, st.airAccel);
      break;
    case ST.JUMPSQUAT:
      friction(f, st.friction);
      if (--f.timer <= 0) {
        f.vy = -(input & IN_JUMP ? st.jumpVel : st.shortHopVel);
        f.vx += hx * st.runAccel;
        leaveGround(f);
        setState(f, ST.AIR);
        emit({ kind: 'jump', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'g' });
      }
      break;
    case ST.ATTACK:
      updateAttack(s, f, hx, down, pressed, emit);
      break;
    case ST.HITSTUN:
      if (escape(s, f, hx, emit)) break;
      if (f.grounded) friction(f, st.friction * 0.5);
      if (--f.hitstun <= 0) {
        setState(f, f.grounded ? ST.IDLE : ST.AIR);
        endCombo(f);
      }
      break;
    case ST.BLOCK:
      friction(f, st.friction);
      if (f.timer > 0) f.timer--; // shaking off a blocked hit
      else if (tryActions(s, f, hx, down, emit, true)) break;
      else if (!(input & IN_BLOCK)) {
        setState(f, ST.LAND);
        f.timer = BLOCK_DROP;
      } else if ((f.posture -= POSTURE_DRAIN) <= 0) breakPosture(f, emit);
      break;
    case ST.BREAK:
      if (f.grounded) friction(f, st.friction);
      if (--f.timer <= 0) {
        setState(f, f.grounded ? ST.IDLE : ST.AIR);
        endCombo(f);
      }
      break;
    case ST.GRABBED:
      if (!s.ez && shakeOff(s, f, emit)) break;
      if (s.fighters.some((h) => heldBy(s, h) === f)) return; // holdVictims moves him
      setState(f, ST.AIR); // whoever held him was hit
      endCombo(f);
      break;
    case ST.DODGE:
      if (f.grounded) friction(f, st.friction);
      else {
        f.vx *= 0.88;
        f.vy *= 0.88;
      }
      if (--f.timer <= 0) setState(f, f.grounded ? ST.IDLE : ST.AIR);
      break;
    case ST.BURST:
      f.vx = 0;
      if (f.stateFrame === BURST.at) burstOut(s, f, emit);
      if (--f.timer <= 0) setState(f, f.grounded ? ST.IDLE : ST.AIR);
      break;
    case ST.DASH: {
      const v = f.vx;
      f.vx = cap(v, st.runSpeed); // whatever comes out of a dash starts at running speed
      if (tryActions(s, f, hx, down, emit)) break;
      if (--f.timer <= 0 || (f.grounded && input & IN_BLOCK)) setState(f, f.grounded ? ST.IDLE : ST.AIR);
      else f.vx = v * DASH_DECAY;
      break;
    }
    case ST.LAND:
      friction(f, st.friction);
      if (--f.timer <= 0) setState(f, ST.IDLE);
      break;
  }

  physics(s, f, emit);
}

function bufferPresses(s: GameState, f: Fighter, input: number, pressed: number) {
  if (pressed & IN_JUMP) f.bufJump = BUFFER_FRAMES;
  if (pressed & IN_GRAB) f.bufGrab = BUFFER_FRAMES;
  for (let i = 0; i < IN_MOVES.length; i++) {
    // A number that is still cooling down must not replace one that would work.
    if (pressed & IN_MOVES[i] && (f.cds[i] <= MOVE_BUFFER_FRAMES || (i === 0 && !f.grounded))) enqueue(s, f, i);
  }
  if (pressed & IN_ATTACK) {
    const slot = input & IN_UP && f.cds[UPTILT] === 0 ? UPTILT : input & IN_DOWN && f.cds[LOW] === 0 ? LOW : BASIC;
    if (f.cds[slot] <= MOVE_BUFFER_FRAMES) enqueue(s, f, slot);
  }
  if (pressed & IN_DODGE) f.bufDodge = BUFFER_FRAMES;
  // Two taps the same way, with nothing else in between, dash.
  const dir = horiz(pressed);
  if (pressed & ~(IN_LEFT | IN_RIGHT)) f.tap = 0;
  else if (dir !== 0) {
    if (f.tap * dir > 0) f.bufDash = dir * BUFFER_FRAMES;
    f.tap = f.tap * dir > 0 ? 0 : dir * TAP_FRAMES;
  }
}

function enqueue(s: GameState, f: Fighter, slot: number) {
  f.bufMove = MOVE_BUFFER_FRAMES;
  if (f.queue.length === (s.ez ? EZ_QUEUE : MOVE_QUEUE)) f.queue.pop();
  f.queue.push(slot);
}

export function endCombo(f: Fighter) {
  f.comboCount = 0;
  f.comboDmg = 0;
  f.comboBy = -1;
  f.comboMult = 1;
  f.slipLock = false;
  f.comboMoves.length = 0;
}

function startBlock(s: GameState, f: Fighter) {
  setState(f, ST.BLOCK);
  f.timer = 0;
  if (f.parryCd > 0 || s.ez) return;
  f.parry = PARRY_FRAMES;
  f.parryCd = PARRY_AGAIN;
}

/** Who is winding up a finisher to end the combo on `f`. */
export const doomedBy = (s: GameState, f: Fighter) => s.fighters.find((a) => a.doom === f.slot && a.state === ST.ATTACK && !a.moveHit);

/** Frames until the finisher being wound up lands, if it isn't held back any longer. */
export const untilBlow = (a: Fighter) => a.moveHold + moveOf(a)!.startup + 1 - a.moveFrame;

/** What somebody can still do in the middle of a combo: slip the finisher just before it lands, or break out for some guts. Returns true if they did. */
function escape(s: GameState, f: Fighter, hx: number, emit: Emit): boolean {
  const a = doomedBy(s, f);
  if (a) {
    f.hitstun = Math.max(f.hitstun, 3); // they hang there until it comes
    f.vx *= 0.8;
    f.vy *= 0.8;
    f.lvx *= 0.88;
    f.lvy *= 0.86;
    if (!f.bufDodge || f.slipLock) return false;
    f.bufDodge = 0;
    if (untilBlow(a) > SLIP_WINDOW) {
      f.slipLock = true; // too early
      return false;
    }
    a.doom = a.chase = -1;
    a.vx *= 0.3;
    endCombo(f);
    setState(f, ST.DODGE);
    f.stateFrame = DODGE_INVULN_FROM;
    f.timer = SPOT_DODGE_FRAMES - 6;
    f.invuln = 16;
    f.dodgeCd = DODGE_COOLDOWN >> 1;
    f.hitstun = 0;
    f.lvx = f.lvy = 0;
    f.vx = (hx || (a.x > f.x ? 1 : -1)) * SLIP_SPEED;
    f.vy = f.grounded ? 0 : -2;
    f.facing = a.x + a.vx > f.x + f.vx * 8 ? 1 : -1;
    earn(s, f, GUTS_SLIP);
    emit({ kind: 'slip', slot: f.slot, victim: a.slot, x: f.x, y: f.y, char: f.char, dx: Math.sign(f.vx), tag: 's' });
    return true;
  }
  if (!f.bufDodge || f.guts < 1 || f.comboCount < BURST_AFTER) return false;
  f.bufDodge = 0;
  f.guts--;
  endCombo(f);
  setState(f, ST.BURST);
  f.timer = BURST.frames;
  f.invuln = BURST.invuln;
  f.hitstun = 0;
  f.vx = f.vy = f.lvx = f.lvy = 0;
  emit({ kind: 'burst', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'b' });
  return true;
}

/** A grab out of nowhere can be shaken off right away with Grab. One at the end of a hit cannot. */
function shakeOff(s: GameState, f: Fighter, emit: Emit): boolean {
  const h = f.bufGrab && f.stateFrame <= TECH_FRAMES && f.comboCount === 0 ? s.fighters.find((o) => heldBy(s, o) === f) : null;
  if (!h || moveOf(h)!.ult || moveOf(h)!.final) return false;
  f.bufGrab = 0;
  h.grab = -1;
  for (const [a, b] of [[f, h], [h, f]]) {
    a.move = -1;
    a.queue.length = 0;
    setState(a, ST.AIR);
    if (a.grounded) leaveGround(a);
    a.vx = a.x < b.x ? -8 : 8;
    a.vy = -4;
    a.hitstop = 8;
  }
  emit({ kind: 'tech', slot: f.slot, victim: h.slot, x: (f.x + h.x) / 2, y: (f.y + h.y) / 2 - 36, char: f.char, tag: 't' });
  return true;
}

function friction(f: Fighter, amount: number) {
  if (f.vx > amount) f.vx -= amount;
  else if (f.vx < -amount) f.vx += amount;
  else f.vx = 0;
}

function groundMove(s: GameState, f: Fighter, hx: number, down: boolean, emit: Emit) {
  const st = ROSTER[f.char].stats;
  if (hx !== 0) {
    if (hx !== f.facing) {
      if (Math.abs(f.vx) > 2) emit({ kind: 'turn', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: `${f.stateFrame}` });
      f.facing = hx;
    }
    const target = hx * st.runSpeed;
    if (hx > 0) f.vx = Math.min(target, f.vx + st.runAccel);
    else f.vx = Math.max(target, f.vx - st.runAccel);
    if (f.state !== ST.RUN) setState(f, ST.RUN);
  } else {
    friction(f, st.friction);
    if (f.state !== ST.IDLE) setState(f, ST.IDLE);
  }
  // Hold down on a soft platform to drop through it.
  const plat = f.ground >= 0 ? STAGES[s.stage].platforms[f.ground] : null;
  if (down && hx === 0 && plat && plat.soft) {
    if (++f.downHeld >= DROP_HOLD_FRAMES) {
      f.dropTimer = DROP_FRAMES;
      f.vy = 1;
      leaveGround(f);
      setState(f, ST.AIR);
    }
  } else f.downHeld = 0;
}

function airMove(f: Fighter, hx: number, pressed: number, accel: number) {
  const st = ROSTER[f.char].stats;
  if (hx > 0) {
    if (f.vx < st.airSpeed) f.vx = Math.min(st.airSpeed, f.vx + accel);
  } else if (hx < 0) {
    if (f.vx > -st.airSpeed) f.vx = Math.max(-st.airSpeed, f.vx - accel);
  } else friction(f, st.airFriction);
  if (pressed & IN_DOWN && f.vy > -3 && !f.fastFall) f.fastFall = true;
}

export function leaveGround(f: Fighter) {
  f.grounded = false;
  f.ground = -1;
  f.downHeld = 0;
}

/** Buffered actions in priority order. Returns true if one started. A blocking fighter can only dodge or jump. */
function tryActions(s: GameState, f: Fighter, hx: number, down: boolean, emit: Emit, blocking = false): boolean {
  const st = ROSTER[f.char].stats;

  if (f.bufGrab && !blocking) {
    if (touchesOrb(s, f)) {
      f.bufGrab = 0;
      catchOrb(s, f, emit);
      return true;
    }
    if (f.weapon) {
      f.bufGrab = 0;
      throwWeapon(s, f, emit);
      return true;
    }
    const c = s.crates.find((k) => k.life > 0 && touchesCrate(f, k));
    if (c) {
      f.bufGrab = 0;
      f.weapon = c.kind;
      f.ammo = AMMO;
      c.life = 0;
      emit({ kind: 'pickup', slot: f.slot, x: c.x, y: c.y - CRATE_SIZE / 2, char: f.char, weapon: c.kind, tag: `${c.id}` });
      return true;
    }
  }
  if (f.bufDodge && f.dodgeCd === 0 && (f.grounded || !f.airDodgeUsed)) {
    f.bufDodge = 0;
    startDodge(f, hx, down, emit);
    return true;
  }
  if (f.queue.length && !blocking && useMove(s, f, hx, null, emit)) return true;
  if (f.bufJump) {
    if (f.grounded) {
      f.bufJump = 0;
      setState(f, ST.JUMPSQUAT);
      f.timer = JUMPSQUAT_FRAMES;
      return true;
    }
    if (f.wallDir !== 0 && !f.wallJumpUsed) {
      f.bufJump = 0;
      f.wallJumpUsed = true;
      f.vx = -f.wallDir * WALL_JUMP_VX;
      f.vy = -st.jumpVel * 0.85;
      f.facing = -f.wallDir;
      f.fastFall = false;
      setState(f, ST.AIR);
      emit({ kind: 'walljump', slot: f.slot, x: f.x + f.wallDir * st.width * 0.5, y: f.y - st.height * 0.5, char: f.char, tag: 'w' });
      return true;
    }
    if (f.jumpsLeft > 0) {
      f.bufJump = 0;
      f.jumpsLeft--;
      f.vy = -st.airJumpVel;
      f.vx = hx !== 0 ? hx * st.airSpeed : f.vx * 0.5;
      f.fastFall = false;
      setState(f, ST.AIR);
      emit({ kind: 'jump', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: `a${f.jumpsLeft}` });
      return true;
    }
  }
  if (f.bufDash && f.dashCd === 0 && !blocking && (f.grounded || !f.airDashUsed)) {
    const dir = Math.sign(f.bufDash);
    f.bufDash = 0;
    startDash(f, dir, emit);
    return true;
  }
  return false;
}

/** Starts the next queued move if it is ready. `prey` is who a combo carries on against. */
function useMove(s: GameState, f: Fighter, hx: number, prey: Fighter | null, emit: Emit): boolean {
  const ch = ROSTER[f.char];
  let slot = f.queue[0];
  const open = slot !== 4 && s.fighters.find((v) => openTo(f, v));
  if (open) {
    f.queue.length = 0;
    f.stringTimer = 0;
    faceFoe(f, open);
    catchVictim(s, f, open, 'm4t', emit);
    return true;
  }
  if ((slot === UPTILT || slot === LOW) && f.cds[slot] > 0 && !(f.state === ST.ATTACK && f.moveHit)) slot = BASIC; // mashed with W or S held
  const linked = f.state === ST.ATTACK && f.moveHit;
  const basic = gunLoaded(f) ? 'shot' : f.stringTimer > 0 ? ch.moveKeys[f.stringNext] : linked ? 'a1' : f.state === ST.DASH ? 'rush' : f.grounded ? 'a1' : 'air';
  const key = slot === UPTILT ? 'up' : slot === LOW ? (f.grounded ? 'low' : 'dive') : slot === BASIC ? basic : slot === 4 ? (f.ult ? 'ult' : `w${f.weapon}`) : `m${slot + 1}`;
  const mv = ch.moves[key];
  if (!mv) { // 5 without a weapon or an ultimate
    f.queue.shift();
    return false;
  }
  // In the air the recovery move works once whatever its cooldown, so nobody falls because of a timer.
  const free = mv.recoveryMove && !f.grounded && f.state !== ST.ATTACK;
  if (free ? f.recoveryUsed : f.cds[slot] > 0) {
    if (free || f.cds[slot] > MOVE_BUFFER_FRAMES) f.queue.shift(); // it won't be ready in time, so don't hold up the rest
    return false;
  }
  f.queue.shift();
  if (f.queue.length) f.bufMove = MOVE_BUFFER_FRAMES;
  f.cds[slot] = mv.cd ?? 0;
  f.stringTimer = 0;
  if (mv.ult) f.ult = false;
  if (!prey && hx !== 0) f.facing = hx;
  else faceFoe(f, prey ?? nearbyFoe(s, f, mv.ult ? 2000 : 150));
  startMove(s, f, key, emit, prey && !mv.aimed && !mv.ult ? prey.slot : -1);
  if (!s.ez && key === 'm4' && prey?.state === ST.HITSTUN) { // the end of a combo: everybody sees it coming
    f.doom = prey.slot;
    f.moveHold = Math.max(f.moveHold, WINDUP - mv.startup);
    prey.bufDodge = 0;
    emit({ kind: 'windup', slot: f.slot, victim: prey.slot, x: prey.x, y: prey.y, char: f.char, tag: 'w' });
  }
  return true;
}

/** What a move that landed on `v` can go on into with this slot: 0 nothing, 1 it can, 2 for some guts. */
export function linkOf(s: GameState, f: Fighter, v: Fighter, slot: number): number {
  if (slot !== 4 && openTo(f, v)) return 1;
  if (s.ez) return slot !== 4 || f.weapon || f.ult ? 1 : 0;
  const ch = ROSTER[f.char], from = ch.groups[f.move];
  if (from === 4 || from === 6) return 0;
  if (slot === 4 && f.ult) return 1;
  const to = slot === BASIC ? 'J' : slot === UPTILT ? 'W' : slot === LOW ? (f.grounded ? 'S' : 'X') : `${slot + 1}`;
  if (slot === 4 ? !f.weapon : !(ch.links[ch.kinds[f.move]] ?? '1234').includes(to)) return 0;
  if (slot === 3 || slot === BASIC) return 1;
  let uses = 0, others = 0;
  for (const k of to > '5' ? [to] : ['1', '2', '3', '5']) {
    const n = v.comboMoves.filter((id) => id >> 6 === f.slot && ch.kinds[id & 63] === k).length;
    if (k === to) uses = n;
    else if (n) others++;
  }
  if (uses && uses >= (ch.moves[slot === UPTILT ? 'up' : slot === LOW ? 'dive' : `m${slot + 1}`]?.repeat ?? 1)) return 0;
  return slot >= BASIC || others < ch.flow || uses ? 1 : f.guts >= 1 ? 2 : 0;
}

/** Whether the next queued press can follow the move that just landed. Pays for it, too. */
function mayLink(s: GameState, f: Fighter, v: Fighter, emit: Emit): boolean {
  const slot = f.queue[0], k = linkOf(s, f, v, slot);
  if (k < 2) return k > 0;
  if (f.cds[slot] > 0) return false;
  f.guts--;
  emit({ kind: 'guts', slot: f.slot, victim: v.slot, x: f.x, y: f.y, char: f.char, tag: 'g' });
  return true;
}

function faceFoe(f: Fighter, v: Fighter | null) {
  if (v && Math.abs(v.x - f.x) > 4) f.facing = v.x > f.x ? 1 : -1;
}

export function nearbyFoe(s: GameState, f: Fighter, reach = 150, ahead = false): Fighter | null {
  let best: Fighter | null = null;
  for (const v of s.fighters) {
    if (v === f || v.state === ST.DEAD || v.state === ST.OUT || (ahead && (v.x - f.x) * f.facing < 0)) continue;
    const d = Math.abs(v.x - f.x);
    if (d < reach && Math.abs(v.y - f.y) < Math.max(110, reach) && (!best || d < Math.abs(best.x - f.x))) best = v;
  }
  return best;
}

/** Who `h` is holding right now, if anyone. */
export function heldBy(s: GameState, h: Fighter): Fighter | null {
  if (h.grab < 0 || h.state !== ST.ATTACK || !moveOf(h)?.hold) return null;
  const v = s.fighters[h.grab];
  return v.state === ST.GRABBED ? v : null;
}

const cap = (n: number, max: number) => Math.max(-max, Math.min(max, n));

/** Moves held victims to the throw's current hold point. */
function holdVictims(s: GameState) {
  for (const f of s.fighters) {
    const v = heldBy(s, f);
    if (!v) continue;
    const keys = moveOf(f)!.hold!;
    if (f.moveFrame < keys[0][0]) continue; // still where they were caught
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1][0] <= f.moveFrame) i++;
    const [at, x, y] = keys[i];
    const [to, nx, ny] = keys[Math.min(i + 1, keys.length - 1)];
    const t = to > at ? Math.max(0, f.moveFrame - at) / (to - at) : 0;
    v.x += cap(f.x + f.facing * (x + (nx - x) * t) - v.x, HOLD_PULL);
    v.y += cap(f.y - (y + (ny - y) * t) - v.y, HOLD_PULL);
    // Back toward the holder until clear of solid ground.
    const { width, height } = ROSTER[v.char].stats;
    for (let k = 8; k > 0 && overlapsSolid(s, v.x, v.y, width, height); k--) {
      v.x += (f.x - v.x) / k;
      v.y += (f.y - v.y) / k;
    }
  }
}

export function breakPosture(f: Fighter, emit: Emit) {
  f.posture = POSTURE / 2;
  setState(f, ST.BREAK);
  f.timer = BREAK_FRAMES;
  emit({ kind: 'break', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'b' });
}

function startDash(f: Fighter, dir: number, emit: Emit) {
  setState(f, ST.DASH);
  f.timer = DASH_FRAMES;
  f.dashCd = DASH_COOLDOWN;
  f.facing = dir;
  f.vx = dir * ROSTER[f.char].stats.dashSpeed;
  if (!f.grounded) {
    f.airDashUsed = true;
    f.fastFall = false;
    f.vy = 0;
  }
  emit({ kind: 'dash', slot: f.slot, x: f.x, y: f.y, dx: dir, char: f.char, tag: 'd' });
}

function startDodge(f: Fighter, hx: number, down: boolean, emit: Emit) {
  setState(f, ST.DODGE);
  f.dodgeCd = DODGE_COOLDOWN;
  f.move = -1;
  if (f.grounded) {
    f.timer = SPOT_DODGE_FRAMES;
    f.vx *= 0.3;
  } else {
    f.timer = AIR_DODGE_FRAMES;
    f.airDodgeUsed = true;
    f.fastFall = false;
    const diag = hx !== 0 && down ? SQRT1_2 : 1;
    f.vx = hx * AIR_DODGE_SPEED * diag;
    f.vy = down ? AIR_DODGE_SPEED * diag : 0;
  }
  emit({ kind: 'dodge', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'd' });
}

export function startMove(s: GameState, f: Fighter, key: string, emit: Emit, chase = -1) {
  const ch = ROSTER[f.char];
  const idx = ch.moveIndex[key];
  if (idx === undefined) return;
  const mv = ch.moveList[idx];
  setState(f, ST.ATTACK);
  f.move = idx;
  f.moveFrame = 1;
  f.moveHold = mv.ult ? 0 : WEAPON_MULT[f.weapon].slow;
  f.chase = chase;
  f.charge = 0;
  f.doom = -1;
  f.delay = 0;
  f.moveHit = false;
  f.hitMask = 0;
  f.grab = -1;
  f.downHeld = 0;
  if (mv.recoveryMove) f.recoveryUsed = true;
  if (!f.grounded) f.fastFall = false;
  if (mv.ult) {
    f.dropTimer = mv.startup + mv.active; // some of them fly, straight through soft platforms
    for (const v of s.fighters) if (v !== f && (mv.cutscene || v.state !== ST.DEAD) && v.state !== ST.OUT) v.hitstop = Math.max(v.hitstop, mv.cutscene ?? ULT_FREEZE);
    emit({ kind: mv.cutscene ? 'scene' : 'ult', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'u' });
  }
  onMoveFrame(s, f, mv, emit);
}

function updateAttack(s: GameState, f: Fighter, hx: number, down: boolean, pressed: number, emit: Emit) {
  const ch = ROSTER[f.char];
  const st = ch.stats;
  const mv = ch.moveList[f.move];
  const inRecovery = f.moveFrame > mv.startup + mv.active;
  // Once a move has landed (all of it, for multi-hits) it can go straight into another.
  const last = mv.hitboxes[mv.hitboxes.length - 1];
  const linked = f.moveHit && f.moveFrame >= (last?.start ?? last?.end ?? mv.projectile?.volley?.at(-1)![0] ?? 0);
  const hit = f.moveHit ? s.fighters[f.target] : null;
  const prey = hit && Math.abs(hit.x - f.x) < CHASE_RANGE ? hit : null;

  if (mv.next) {
    f.stringNext = ch.moveIndex[mv.next];
    f.stringTimer = STRING_FRAMES;
  }
  if (linked) while (f.queue.length && !mayLink(s, f, s.fighters[f.target], emit)) f.queue.shift();
  if (f.queue.length && (linked || (mv.next && inRecovery && f.queue[0] === BASIC)) && useMove(s, f, 0, prey, emit)) return;
  if (f.moveHit && inRecovery && f.bufJump && (f.grounded || f.jumpsLeft > 0)) {
    f.move = -1;
    setState(f, f.grounded ? ST.IDLE : ST.AIR);
    tryActions(s, f, hx, down, emit);
    return;
  }

  if (f.grounded) friction(f, st.friction);
  else if (!mv.noDrift) airMove(f, hx, pressed, st.airAccel * 0.8);

  const c = mv.charge;
  if (f.moveHold > 0) {
    if (f.doom >= 0 && f.moveHold === 1 && f.delay < DELAY && f.prevInput & IN_MOVES[3]) f.delay++; // let them guess
    else f.moveHold--;
  } else if (c && f.moveFrame === c.at && f.charge < c.max && f.chase < 0 && f.prevInput & IN_MOVES[3]) {
    if (f.charge++ % 10 === 0 || f.charge === c.max) emit({ kind: 'charge', slot: f.slot, x: f.x, y: f.y, char: f.char, charge: f.charge / c.max, tag: 'c' });
  } else {
    f.moveFrame++;
    if (f.moveFrame > mv.startup + mv.active) f.doom = -1;
    if (f.moveFrame > mv.startup + mv.active + mv.recovery) {
      f.move = -1;
      setState(f, f.grounded ? ST.IDLE : ST.AIR);
      return;
    }
    if (f.chase >= 0) chase(s, f, mv);
    onMoveFrame(s, f, mv, emit);
    // A lunging grab stops at the first one it reaches instead of sliding past.
    const near = mv.grab && !inRecovery ? nearbyFoe(s, f) : null;
    if (near && Math.abs(near.x - f.x) < mv.hitboxes[0].x) f.vx = 0;
  }
}

/** Combo assist: through the startup, glide so that the move's first hitbox meets the launched opponent. */
function chase(s: GameState, f: Fighter, mv: MoveDef) {
  const v = s.fighters[f.chase];
  if (v.state !== ST.HITSTUN || f.moveFrame >= mv.startup) {
    // Arrived: drift along with them through the hit, but never fast enough to fly off.
    f.chase = -1;
    f.vx = cap(v.vx + v.lvx, CHASE_DRIFT);
    if (!f.grounded) f.vy = cap(v.vy + v.lvy, CHASE_DRIFT);
    return;
  }
  const hb = mv.hitboxes[0];
  const half = ROSTER[v.char].stats.height / 2;
  const frames = mv.startup - f.moveFrame;
  const dy = v.y - half + (hb ? hb.y : half) - f.y;
  f.vx = cap((v.x - f.facing * (hb ? hb.x : 50) - f.x) / frames + v.vx + v.lvx, CHASE_SPEED);
  if (!f.grounded || !v.grounded || dy < -30) {
    f.vy = cap(dy / frames + v.vy + v.lvy, CHASE_SPEED);
    if (f.grounded && f.vy < 0) leaveGround(f);
  }
}

/** Building blocks that fire on a specific move frame. */
function onMoveFrame(s: GameState, f: Fighter, mv: MoveDef, emit: Emit) {
  const fr = f.moveFrame;
  // Multi-hit boxes re-arm every `every` move frames (once per frame advance, so hitstop can't re-trigger them),
  // and in a multi-hit move a later hitbox (the launch finisher) re-arms when it starts.
  const multi = mv.hitboxes.some((hb) => hb.every);
  if (mv.hold) f.hitMask = 0;
  for (const hb of mv.hitboxes) {
    const start = hb.start ?? mv.startup + 1;
    if (hb.every && fr >= start && (fr - start) % hb.every === 0 && fr <= (hb.end ?? mv.startup + mv.active)) f.hitMask = 0;
    if (multi && !hb.every && hb.start === fr) f.hitMask = 0;
  }
  if (mv.lunge) {
    for (const l of mv.lunge) {
      if (l.frame !== fr || f.chase >= 0) continue; // a chase already steers
      if (l.add) {
        f.vx += l.vx * f.facing;
        f.vy += l.vy;
      } else {
        f.vx = l.vx * f.facing;
        if (l.vy !== 0 || !f.grounded) f.vy = l.vy;
      }
      if (f.vy < 0 && f.grounded) leaveGround(f);
    }
  }
  if (fr === mv.startup + 1 && mv.hitboxes.length) {
    emit({ kind: 'attack', slot: f.slot, x: f.x, y: f.y, char: f.char, move: ROSTER[f.char].moveKeys[f.move], heavy: !!mv.heavy, weapon: mv.ult ? 0 : f.weapon, tag: `${f.move}` });
  }
  if (mv.ult && fr === mv.hitboxes[mv.hitboxes.length - 1].start) emit({ kind: 'blast', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'u' });
  if (mv.teleport?.at.includes(fr)) teleport(s, f, mv, emit);
  const shots = mv.projectile?.volley ?? (mv.projectile ? [[mv.projectile.frame, 0]] : []);
  for (const [at, angle] of shots) if (fr === at) spawnProjectile(s, f, mv, angle, emit);
}

function teleport(s: GameState, f: Fighter, mv: MoveDef, emit: Emit) {
  const { at, dist, behind, zig } = mv.teleport!;
  const { x, y } = f;
  if (!behind) {
    const way = heldBy(s, f) ? 0 : horiz(f.prevInput), n = at.indexOf(f.moveFrame); // straight up with someone in hand
    const dx = !zig ? way : way ? (n % 2 ? 0 : way) : n ? -f.facing : f.facing;
    const diag = dx !== 0 ? SQRT1_2 : 1;
    glide(s, f, dx * diag, -diag, dist);
    if (dx !== 0) f.facing = dx;
    f.vx = dx * diag * 2;
    f.vy = -diag * 2;
    if (f.grounded) leaveGround(f);
  } else {
    const held = heldBy(s, f);
    const v = held ?? (f.chase >= 0 ? s.fighters[f.chase] : nearbyFoe(s, f, dist, true));
    f.vx = f.vy = 0;
    if (v) appearBehind(s, f, v, !!held);
    else glide(s, f, f.facing, 0, dist);
    if (f.grounded) {
      const p = STAGES[s.stage].platforms[f.ground];
      f.x = Math.max(platformX(p, s.frame), Math.min(platformX(p, s.frame) + p.w, f.x)); // not off a cliff
    }
  }
  emit({ kind: 'blink', slot: f.slot, x, y, dx: f.x - x, dy: f.y - y, char: f.char, move: ROSTER[f.char].moveKeys[f.move], tag: `${f.moveFrame}` });
}

/** Moves in small steps and stops before entering solid ground. */
function glide(s: GameState, f: Fighter, dx: number, dy: number, dist: number) {
  const st = ROSTER[f.char].stats;
  for (let i = 0; i < Math.floor(dist / 8); i++) {
    if (overlapsSolid(s, f.x + dx * 8, f.y + dy * 8, st.width, st.height)) break;
    f.x += dx * 8;
    f.y += dy * 8;
  }
}

/** Puts `f` on the far side of `v`, facing them, or on this side if there is a wall. */
function appearBehind(s: GameState, f: Fighter, v: Fighter, held: boolean) {
  const st = ROSTER[f.char].stats;
  const side = Math.abs(v.x - f.x) < 1 ? f.facing : v.x > f.x ? 1 : -1;
  const gap = held ? Math.abs(v.x - f.x) : BEHIND;
  const y = held ? f.y : v.y; // someone held is off the floor
  for (const d of [side, -side]) {
    if (overlapsSolid(s, v.x + d * gap, y, st.width, st.height)) continue;
    f.x = v.x + d * gap;
    f.y = y;
    f.facing = -d;
    break;
  }
  if (held || !f.grounded) return;
  if (v.grounded) f.ground = v.ground;
  else leaveGround(f);
}

function overlapsSolid(s: GameState, x: number, y: number, w: number, h: number): boolean {
  for (const p of STAGES[s.stage].platforms) {
    if (p.soft) continue;
    const px = platformX(p, s.frame);
    if (x + w / 2 > px && x - w / 2 < px + p.w && y > p.y && y - h < p.y + p.h) return true;
  }
  return false;
}

// ---------- physics & collision ----------

/** How far somebody really gets: a dash attack ends its run in front of the first opponent in the way instead of behind them. */
function stopShort(s: GameState, f: Fighter, dx: number): number {
  const mv = f.state === ST.ATTACK ? moveOf(f) : null, dir = Math.sign(dx);
  if (!mv?.stops || f.moveFrame > mv.startup + 1 || dir !== f.facing) return dx;
  for (const v of s.fighters) {
    if (v === f || v.invuln > 0 || v.state === ST.DEAD || v.state === ST.OUT || v.state === ST.RESPAWN) continue;
    const gap = (v.x - f.x) * dir;
    if (gap > 0 && Math.abs(v.y - f.y) < ROSTER[v.char].stats.height) dx = dir * Math.min(Math.abs(dx), Math.max(0, gap - STOP_SHORT));
  }
  return dx;
}

function physics(s: GameState, f: Fighter, emit: Emit) {
  const st = ROSTER[f.char].stats;
  const plats = STAGES[s.stage].platforms;

  const w2 = st.width / 2;
  // How far past an edge feet still hold. Landing and standing must agree, or a fighter lands again every frame.
  const edge = w2 * 0.8;

  // Still standing on something?
  if (f.grounded) {
    const p = plats[f.ground];
    const px = platformX(p, s.frame);
    if (f.vy < 0 || f.x < px - edge || f.x > px + p.w + edge) {
      leaveGround(f);
      if (f.state === ST.IDLE || f.state === ST.RUN || f.state === ST.LAND || f.state === ST.BLOCK) setState(f, ST.AIR);
    } else {
      f.y = p.y;
      f.vy = 0;
    }
  }

  if (!f.grounded) {
    const mv = moveOf(f);
    const floating = f.state === ST.DASH || (f.state === ST.BURST && f.stateFrame < 18) || (f.state === ST.DODGE && f.stateFrame < 16);
    if (!floating) {
      if (f.fastFall && f.state !== ST.HITSTUN) f.vy = Math.max(f.vy, st.fastFall);
      else {
        f.vy += st.gravity * (mv?.gravity ?? 1) * (f.state === ST.HITSTUN ? HITSTUN_GRAVITY : 1 + f.marks * (markOn(s, f)?.weight ?? 0));
        if (f.vy > st.maxFall && !mv?.ult && f.chase < 0) f.vy = st.maxFall;
      }
    }
  }

  // Launch velocity decays; on the ground it slides to a stop faster.
  f.lvx *= f.grounded ? 0.8 : LAUNCH_DECAY;
  f.lvy *= LAUNCH_DECAY;
  if (Math.abs(f.lvx) < 0.05) f.lvx = 0;
  if (Math.abs(f.lvy) < 0.05) f.lvy = 0;

  const h = st.height;
  const prevX = f.x;
  const prevY = f.y;

  // Horizontal pass against solid blocks.
  f.x += stopShort(s, f, f.vx + f.lvx);
  f.wallDir = 0;
  for (const p of plats) {
    if (p.soft) continue;
    const px = platformX(p, s.frame);
    if (!(f.y > p.y + 0.01 && f.y - h < p.y + p.h)) continue;
    if (f.x + w2 > px && f.x - w2 < px + p.w) {
      if (prevX <= px + p.w / 2) {
        f.x = px - w2;
        f.wallDir = 1;
      } else {
        f.x = px + p.w + w2;
        f.wallDir = -1;
      }
      if (f.state === ST.HITSTUN && Math.abs(f.lvx) > 3) f.lvx = -f.lvx * 0.5;
      else f.lvx = 0;
      f.vx = 0;
    } else if (!f.grounded) {
      if (f.x + w2 >= px - 6 && f.x < px) f.wallDir = 1;
      else if (f.x - w2 <= px + p.w + 6 && f.x > px + p.w) f.wallDir = -1;
    }
  }

  // Vertical pass: land on tops, bump heads on solid bottoms.
  if (!f.grounded) {
    const dy = f.vy + f.lvy;
    f.y += dy;
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      const px = platformX(p, s.frame);
      if (f.x < px - edge || f.x > px + p.w + edge) continue;
      if (dy >= 0 && prevY <= p.y + 0.01 && f.y >= p.y) {
        if (p.soft && f.dropTimer > 0) continue;
        f.y = p.y;
        land(s, f, i, dy, emit);
        break;
      }
      if (!p.soft && dy < 0 && prevY - h >= p.y + p.h - 0.01 && f.y - h < p.y + p.h) {
        f.y = p.y + p.h + h;
        f.vy = 0;
        f.lvy = 0;
      }
    }
  }
}

function land(s: GameState, f: Fighter, plat: number, impact: number, emit: Emit) {
  const ch = ROSTER[f.char];
  if (f.state === ST.HITSTUN && impact > 9) {
    // Hard landing in hitstun: bounce instead of sticking.
    f.lvy = -impact * 0.45;
    f.vy = 0;
    emit({ kind: 'land', slot: f.slot, x: f.x, y: f.y, char: f.char, dmg: impact, tag: `b${f.stateFrame}` });
    return;
  }
  f.grounded = true;
  f.ground = plat;
  f.vy = 0;
  f.lvy = 0;
  f.fastFall = false;
  f.jumpsLeft = ch.stats.airJumps;
  f.airDodgeUsed = f.airDashUsed = false;
  f.recoveryUsed = false;
  f.wallJumpUsed = false;
  if (impact > 3) emit({ kind: 'land', slot: f.slot, x: f.x, y: f.y, char: f.char, dmg: impact, tag: 'l' });
  if (f.state === ST.AIR) {
    setState(f, ST.LAND);
    f.timer = LAND_LAG;
  } else if (f.state === ST.DODGE) {
    setState(f, ST.LAND);
    f.timer = 8;
  }
}

function carryOnMovingPlatforms(s: GameState) {
  const plats = STAGES[s.stage].platforms;
  for (const f of s.fighters) {
    if (!f.grounded || f.ground < 0) continue;
    const p = plats[f.ground];
    if (p.move) f.x += platformOffset(p, s.frame) - platformOffset(p, s.frame - 1);
  }
  for (const c of s.crates) if (c.plat >= 0 && plats[c.plat].move) c.x += platformOffset(plats[c.plat], s.frame) - platformOffset(plats[c.plat], s.frame - 1);
}

// ---------- weapons ----------

/** The held weapon flies forward in an arc. */
function throwWeapon(s: GameState, f: Fighter, emit: Emit) {
  const st = ROSTER[f.char].stats;
  s.projectiles.push({
    id: s.nextId++,
    owner: f.slot,
    kind: f.weapon,
    x: f.x + f.facing * (st.width / 2 + 6),
    y: f.y - st.height * 0.6,
    vx: f.facing * THROW.speed,
    vy: -2,
    r: THROW.r,
    dmg: THROW.dmg,
    base: THROW.base,
    growth: THROW.growth,
    angle: THROW.angle,
    life: THROW.life,
    move: 63, // stale-move slot shared by all throws
  });
  f.weapon = 0;
  emit({ kind: 'throw', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: `${s.nextId}` });
}

export function touchesCrate(f: Fighter, c: Crate): boolean {
  const st = ROSTER[f.char].stats;
  return Math.abs(f.x - c.x) < (st.width + CRATE_SIZE) / 2 && f.y > c.y - CRATE_SIZE && f.y - st.height < c.y;
}

/** Crates drop every ~15 s at a PRNG-chosen spot. Grab picks up the one a fighter is touching (see tryActions). */
function updateCrates(s: GameState, emit: Emit) {
  const stage = STAGES[s.stage];
  if (s.nextCrate === 0) s.nextCrate = s.frame + (CRATE_EVERY >> 1);
  if (s.frame >= s.nextCrate) {
    if (s.crates.length < MAX_CRATES) {
      const x = stage.crateMin + rand(s) * (stage.crateMax - stage.crateMin);
      s.crates.push({ id: s.nextId++, x, y: CRATE_DROP_Y, vy: 0, kind: 1 + Math.floor(rand(s) * (WEAPON_MULT.length - 1)), grounded: false, plat: -1, life: CRATE_LIFE });
    }
    s.nextCrate = s.frame + CRATE_EVERY - 120 + Math.floor(rand(s) * 240);
  }
  for (const c of s.crates) {
    if (--c.life <= 0) continue;
    if (c.plat >= 0) {
      const p = stage.platforms[c.plat];
      const px = platformX(p, s.frame);
      if (c.x < px || c.x > px + p.w) {
        c.plat = -1;
        c.grounded = false;
      }
      continue;
    }
    const prevY = c.y;
    c.vy = Math.min(c.vy + 0.45, 10);
    c.y += c.vy;
    for (let i = 0; i < stage.platforms.length; i++) {
      const p = stage.platforms[i];
      const px = platformX(p, s.frame);
      if (prevY <= p.y && c.y >= p.y && c.x >= px && c.x <= px + p.w) {
        c.y = p.y;
        c.vy = 0;
        c.grounded = true;
        c.plat = i;
        emit({ kind: 'crate', slot: -1, x: c.x, y: c.y, char: -1, tag: `${c.id}` });
        break;
      }
    }
  }
  s.crates = s.crates.filter((c) => c.life > 0 && c.y < stage.blast.b);
}

export const touchesOrb = (s: GameState, f: Fighter) => !!s.orb && touches(s.orb.x, s.orb.y, ORB.r + 12, f);

export function catchOrb(s: GameState, f: Fighter, emit: Emit) {
  const o = s.orb!;
  s.orb = null;
  s.nextOrb = s.frame + ORB.every;
  f.ult = true;
  f.cds[4] = 0; // whatever a weapon's ability left there
  emit({ kind: 'catch', slot: f.slot, x: o.x, y: o.y, char: f.char, tag: `${o.id}` });
}

/** Drifts from one random spot over the stage to the next, and leaves through the top if nobody catches it. */
function updateOrb(s: GameState, emit: Emit) {
  const { crateMin, crateMax, blast } = STAGES[s.stage];
  let o = s.orb;
  if (!o) {
    if (s.frame < s.nextOrb || s.fighters.some((f) => f.ult)) return; // one ultimate at a time
    const x = crateMin + rand(s) * (crateMax - crateMin);
    o = s.orb = { id: s.nextId++, x, y: -480, vx: 0, vy: 2, tx: x, ty: -200, life: ORB.life };
    emit({ kind: 'orb', slot: -1, x, y: o.y, char: -1, tag: `${o.id}` });
  }
  const [dx, dy] = [o.tx - o.x, o.ty - o.y];
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (--o.life <= 0) o.ty = blast.t - 200;
  else if (dist < 70) {
    o.tx = crateMin - 60 + rand(s) * (crateMax - crateMin + 120);
    o.ty = -50 - rand(s) * 330;
  }
  o.vx = (o.vx + (dx / (dist || 1)) * ORB.accel) * ORB.drag;
  o.vy = (o.vy + (dy / (dist || 1)) * ORB.accel) * ORB.drag;
  o.x += o.vx;
  o.y += o.vy;
  if (o.y < blast.t) {
    s.orb = null;
    s.nextOrb = s.frame + ORB.every;
  }
}

// ---------- KOs, respawn, match end ----------

function checkBlastZone(s: GameState, f: Fighter, emit: Emit) {
  if (f.state === ST.DEAD || f.state === ST.OUT) return;
  const b = STAGES[s.stage].blast;
  // Only a launched fighter goes out through the top; anyone else falls back down.
  if (f.x > b.l && f.x < b.r && (f.y > b.t || f.state !== ST.HITSTUN) && f.y < b.b) return;
  const credit = f.lastHitBy >= 0 && s.frame - f.lastHitFrame <= KO_CREDIT_FRAMES ? f.lastHitBy : -1;
  if (credit >= 0 && credit !== f.slot) s.fighters[credit].kos++;
  f.falls++;
  if (s.stocks > 0) f.stocks--;
  const dx = f.x <= b.l ? -1 : f.x >= b.r ? 1 : 0;
  const dy = f.y <= b.t ? -1 : f.y >= b.b ? 1 : 0;
  emit({ kind: 'ko', slot: f.slot, x: f.x, y: f.y, dx, dy, char: f.char, victim: f.slot, tag: 'ko' });
  setState(f, f.stocks > 0 ? ST.DEAD : ST.OUT);
  f.timer = RESPAWN_WAIT;
  f.vx = f.vy = f.lvx = f.lvy = 0;
  f.hitstun = 0;
  f.hitstop = 0;
  f.move = -1;
  f.weapon = 0;
  f.ult = false;
  f.lastHitBy = -1;
  f.marks = f.stance = f.stanceRest = 0;
  endCombo(f);
}

function respawn(s: GameState, f: Fighter, emit: Emit) {
  const stage = STAGES[s.stage];
  const [x, y] = stage.spawns[f.slot % stage.spawns.length];
  f.x = x;
  f.y = y - RESPAWN_HEIGHT;
  f.facing = x <= 0 ? 1 : -1;
  setState(f, ST.RESPAWN);
  f.timer = RESPAWN_INVULN;
  f.invuln = RESPAWN_INVULN;
  f.percent = 0;
  f.cds.fill(0);
  f.posture = POSTURE;
  f.guts = s.breakouts;
  f.jumpsLeft = ROSTER[f.char].stats.airJumps;
  f.airDodgeUsed = f.airDashUsed = f.recoveryUsed = f.wallJumpUsed = f.fastFall = false;
  leaveGround(f);
  emit({ kind: 'spawn', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 's' });
}

function checkEnd(s: GameState) {
  if (s.timer) {
    if (--s.timeLeft <= 0) {
      let best = -1;
      let tie = false;
      for (const f of s.fighters) {
        if (best < 0) { best = f.slot; continue; }
        const b = s.fighters[best];
        if (f.stocks > b.stocks || (f.stocks === b.stocks && f.percent < b.percent)) { best = f.slot; tie = false; }
        else if (f.stocks === b.stocks && f.percent === b.percent) tie = true;
      }
      return endMatch(s, tie ? -1 : best);
    }
  }
  if (s.stocks === 0 || s.fighters.length < 2) return;
  const alive = s.fighters.filter((f) => f.state !== ST.OUT);
  if (alive.length <= 1) endMatch(s, alive.length ? alive[0].slot : -1);
}

function endMatch(s: GameState, winner: number) {
  s.phase = PHASE.OVER;
  s.winner = winner;
  s.endFrame = s.frame;
}
