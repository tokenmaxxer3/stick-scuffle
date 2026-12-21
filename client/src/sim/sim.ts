// Deterministic simulation. Reads only the state, constant data and this frame's inputs.
// No Date/performance/Math.random/DOM/audio here, and no trig or pow (see dirs.ts).
import {
  IN_LEFT, IN_RIGHT, IN_UP, IN_DOWN, IN_JUMP, IN_LIGHT, IN_HEAVY, IN_DODGE,
  ST, PHASE, COUNTDOWN_FRAMES, TIMER_FRAMES, BUFFER_FRAMES, JUMPSQUAT_FRAMES, LAND_LAG,
  DROP_HOLD_FRAMES, DROP_FRAMES, DODGE_INVULN_FROM, DODGE_INVULN_TO, SPOT_DODGE_FRAMES,
  AIR_DODGE_FRAMES, AIR_DODGE_SPEED, DODGE_COOLDOWN, WALL_JUMP_VX, RESPAWN_WAIT, RESPAWN_INVULN,
  RESPAWN_HEIGHT, LAUNCH_DECAY, MAX_CHARGE, KO_CREDIT_FRAMES, SQRT1_2, WEAPON_MULT, HITSTUN_GRAVITY,
  CRATE_EVERY, MAX_CRATES, CRATE_LIFE, CRATE_SIZE, CRATE_DROP_Y, THROW,
} from './constants';
import { resolveCombat, updateProjectiles, spawnProjectile } from './combat';
import { STAGES, platformX, platformOffset } from './stages';
import { ROSTER } from './characters';
import type { Crate, Fighter, GameState, SimEvent, FighterCtx, MoveDef } from './types';
import { seedRng, rand } from './prng';

export interface MatchConfig {
  stage: number;
  stocks: number; // 0 = endless (training)
  timer: boolean;
  weapons: boolean;
  seed: number;
  players: { char: number; color: number }[];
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
    timeLeft: TIMER_FRAMES,
    winner: -1,
    endFrame: -1,
    fighters: [],
    projectiles: [],
    crates: [],
    nextCrate: 0,
    nextId: 1,
  };
  cfg.players.forEach((p, i) => {
    const [x, y] = stage.spawns[i % stage.spawns.length];
    s.fighters.push(newFighter(i, p.char, p.color, x, y, cfg.stocks));
  });
  return s;
}

function newFighter(slot: number, char: number, color: number, x: number, y: number, stocks: number): Fighter {
  return {
    slot, char, color, x, y, vx: 0, vy: 0, lvx: 0, lvy: 0,
    facing: x <= 0 ? 1 : -1, grounded: true, ground: 0, state: ST.IDLE, stateFrame: 0, timer: 0,
    move: -1, moveFrame: 0, moveHold: 0, charge: 0, charging: false, moveHit: false, hitMask: 0,
    percent: 0, stocks: stocks || 1,
    jumpsLeft: ROSTER[char].stats.airJumps, airDodgeUsed: false, recoveryUsed: false, wallJumpUsed: false,
    wallDir: 0, fastFall: false, dropTimer: 0, downHeld: 0, dodgeCd: 0, invuln: 0, hitstun: 0, hitstop: 0,
    prevInput: 0, bufJump: 0, bufLight: 0, bufHeavy: 0, bufDodge: 0,
    comboCount: 0, comboDmg: 0, comboBy: -1, comboMoves: [], lastHitBy: -1, lastHitFrame: -1000,
    kos: 0, falls: 0, damageDealt: 0, longestCombo: 0, weapon: 0, mech: [0, 0, 0, 0],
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

  carryOnMovingPlatforms(s);
  for (const f of s.fighters) updateFighter(s, f, inputs[f.slot] ?? 0, emit);
  resolveCombat(s, emit);
  updateProjectiles(s, emit);
  if (s.weapons) updateCrates(s, emit);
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

export function isInvulnerable(f: Fighter): boolean {
  if (f.invuln > 0 || f.state === ST.DEAD || f.state === ST.OUT) return true;
  if (f.state === ST.DODGE) return f.stateFrame >= DODGE_INVULN_FROM && f.stateFrame <= DODGE_INVULN_TO;
  const mv = moveOf(f);
  return !!(mv && mv.invulnFrom && f.moveFrame >= mv.invulnFrom && f.moveFrame <= (mv.invulnTo ?? 0));
}

export function setState(f: Fighter, state: number) {
  f.state = state;
  f.stateFrame = 0;
}

function horiz(input: number) {
  return (input & IN_RIGHT ? 1 : 0) - (input & IN_LEFT ? 1 : 0);
}
function vert(input: number) {
  return (input & IN_DOWN ? 1 : 0) - (input & IN_UP ? 1 : 0); // +1 = down
}

function updateFighter(s: GameState, f: Fighter, input: number, emit: Emit) {
  const pressed = input & ~f.prevInput;
  f.prevInput = input;
  if (f.state === ST.OUT) return;

  // Hitstop freezes the fighter; presses are still buffered and the buffer doesn't run down.
  if (f.hitstop > 0) {
    f.hitstop--;
    bufferPresses(f, pressed);
    return;
  }
  if (f.bufJump > 0) f.bufJump--;
  if (f.bufLight > 0) f.bufLight--;
  if (f.bufHeavy > 0) f.bufHeavy--;
  if (f.bufDodge > 0) f.bufDodge--;
  bufferPresses(f, pressed);
  if (f.invuln > 0) f.invuln--;
  if (f.dodgeCd > 0) f.dodgeCd--;
  if (f.dropTimer > 0) f.dropTimer--;
  f.stateFrame++;

  const ch = ROSTER[f.char];
  const st = ch.stats;
  const hx = horiz(input);
  const hy = vert(input);
  const ctx: FighterCtx = { startMove: (ff, key) => startMove(s, ff, key, emit), emit, input, pressed };

  if (f.state === ST.DEAD) {
    if (--f.timer <= 0) respawn(s, f, emit);
    return;
  }
  if (f.state === ST.RESPAWN) {
    if (--f.timer <= 0 || pressed) setState(f, ST.AIR);
    else return;
  }

  ch.hooks.onUpdate?.(f, s, ctx);

  switch (f.state) {
    case ST.IDLE:
    case ST.RUN:
      if (!tryActions(s, f, input, hx, hy, emit)) groundMove(s, f, hx, hy, emit);
      break;
    case ST.AIR:
      if (!tryActions(s, f, input, hx, hy, emit)) airMove(f, hx, pressed, st.airAccel);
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
      updateAttack(s, f, input, hx, hy, pressed, emit);
      break;
    case ST.HITSTUN:
      if (f.grounded) friction(f, st.friction * 0.5);
      if (--f.hitstun <= 0) {
        setState(f, f.grounded ? ST.IDLE : ST.AIR);
        endCombo(f);
      }
      break;
    case ST.DODGE:
      if (f.grounded) friction(f, st.friction);
      else {
        f.vx *= 0.88;
        f.vy *= 0.88;
      }
      if (--f.timer <= 0) setState(f, f.grounded ? ST.IDLE : ST.AIR);
      break;
    case ST.LAND:
      friction(f, st.friction);
      if (--f.timer <= 0) setState(f, ST.IDLE);
      break;
  }

  physics(s, f, emit);
}

function bufferPresses(f: Fighter, pressed: number) {
  if (pressed & IN_JUMP) f.bufJump = BUFFER_FRAMES;
  if (pressed & IN_LIGHT) f.bufLight = BUFFER_FRAMES;
  if (pressed & IN_HEAVY) f.bufHeavy = BUFFER_FRAMES;
  if (pressed & IN_DODGE) f.bufDodge = BUFFER_FRAMES;
}

export function endCombo(f: Fighter) {
  f.comboCount = 0;
  f.comboDmg = 0;
  f.comboBy = -1;
  f.comboMoves.length = 0;
}

function friction(f: Fighter, amount: number) {
  if (f.vx > amount) f.vx -= amount;
  else if (f.vx < -amount) f.vx += amount;
  else f.vx = 0;
}

function groundMove(s: GameState, f: Fighter, hx: number, hy: number, emit: Emit) {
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
  if (hy > 0 && hx === 0 && plat && plat.soft) {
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

/** Buffered actions in priority order. Returns true if one started. */
function tryActions(s: GameState, f: Fighter, input: number, hx: number, hy: number, emit: Emit): boolean {
  const ch = ROSTER[f.char];
  const st = ch.stats;

  if (f.weapon && (f.bufLight || f.bufHeavy) && (input & BOTH_ATTACKS) === BOTH_ATTACKS) {
    f.bufLight = f.bufHeavy = 0;
    throwWeapon(s, f, emit);
    return true;
  }
  if (f.bufLight && !f.weapon) {
    const c = s.crates.find((k) => k.life > 0 && touchesCrate(f, k));
    if (c) {
      f.bufLight = 0;
      f.weapon = c.kind;
      c.life = 0;
      emit({ kind: 'pickup', slot: f.slot, x: c.x, y: c.y - CRATE_SIZE / 2, char: f.char, tag: `${c.id}` });
      return true;
    }
  }
  if (f.bufDodge && f.dodgeCd === 0 && (f.grounded || !f.airDodgeUsed)) {
    f.bufDodge = 0;
    startDodge(f, hx, hy, emit);
    return true;
  }
  if (f.bufHeavy || f.bufLight) {
    const heavy = f.bufHeavy > 0;
    const key = pickMove(f, heavy, hx, hy);
    if (key && ch.moveIndex[key] !== undefined) {
      if (heavy) f.bufHeavy = 0;
      else f.bufLight = 0;
      // Side attacks and the up-heavy recovery turn toward the held direction.
      if (key === 'sL' || key === 'sH' || key === 'asL' || key === 'asH' || key === 'auH') {
        if (hx !== 0) f.facing = hx;
      }
      startMove(s, f, key, emit);
      return true;
    }
  }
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
  return false;
}

function pickMove(f: Fighter, heavy: boolean, hx: number, hy: number): string | null {
  const d = hy < 0 ? 'u' : hy > 0 ? 'd' : hx !== 0 ? 's' : 'n';
  const st = ROSTER[f.char].stats;
  if (f.grounded) {
    if (!heavy && d === 's' && f.state === ST.RUN && Math.abs(f.vx) > st.runSpeed * 0.75) return 'dash';
    return d + (heavy ? 'H' : 'L');
  }
  if (heavy && d === 'u' && f.recoveryUsed) return null;
  return 'a' + d + (heavy ? 'H' : 'L');
}

function startDodge(f: Fighter, hx: number, hy: number, emit: Emit) {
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
    const diag = hx !== 0 && hy !== 0 ? SQRT1_2 : 1;
    f.vx = hx * AIR_DODGE_SPEED * diag;
    f.vy = hy * AIR_DODGE_SPEED * diag;
  }
  emit({ kind: 'dodge', slot: f.slot, x: f.x, y: f.y, char: f.char, tag: 'd' });
}

export function startMove(s: GameState, f: Fighter, key: string, emit: Emit) {
  const ch = ROSTER[f.char];
  const idx = ch.moveIndex[key];
  if (idx === undefined) return;
  const mv = ch.moveList[idx];
  setState(f, ST.ATTACK);
  f.move = idx;
  f.moveFrame = 1;
  f.moveHold = WEAPON_MULT[f.weapon].slow;
  f.charge = 0;
  f.charging = false;
  f.moveHit = false;
  f.hitMask = 0;
  f.downHeld = 0;
  if (mv.recoveryMove) f.recoveryUsed = true;
  if (!f.grounded) f.fastFall = false;
  onMoveFrame(s, f, mv, emit);
}

function updateAttack(s: GameState, f: Fighter, input: number, hx: number, hy: number, pressed: number, emit: Emit) {
  const ch = ROSTER[f.char];
  const st = ch.stats;
  const mv = ch.moveList[f.move];
  const total = mv.startup + mv.active + mv.recovery;
  const inRecovery = f.moveFrame > mv.startup + mv.active;

  if (f.weapon && f.moveFrame <= 3 && (input & BOTH_ATTACKS) === BOTH_ATTACKS && pressed & BOTH_ATTACKS) {
    f.move = -1;
    f.charging = false;
    f.bufLight = f.bufHeavy = 0;
    setState(f, f.grounded ? ST.IDLE : ST.AIR);
    throwWeapon(s, f, emit);
    return;
  }

  // Jab chain: light continues the string once the jab connects, or during recovery on whiff.
  if (mv.next && f.bufLight && f.grounded && (inRecovery || (f.moveHit && f.moveFrame > mv.startup))) {
    f.bufLight = 0;
    startMove(s, f, mv.next, emit);
    return;
  }
  if (inRecovery) {
    if (f.moveHit) {
      // On hit: lights cancel into heavies, and anything can jump-cancel.
      if (!mv.heavy && f.bufHeavy) {
        const key = pickMove(f, true, hx, hy);
        if (key && ch.moveIndex[key] !== undefined) {
          f.bufHeavy = 0;
          if (hx !== 0 && (key === 'sH' || key === 'asH')) f.facing = hx;
          startMove(s, f, key, emit);
          return;
        }
      }
      if (f.bufJump && (f.grounded || f.jumpsLeft > 0)) {
        f.move = -1;
        setState(f, f.grounded ? ST.IDLE : ST.AIR);
        tryActions(s, f, input, hx, hy, emit);
        return;
      }
    }
  }

  if (f.grounded) friction(f, st.friction);
  else if (!mv.noDrift) airMove(f, hx, pressed, st.airAccel * 0.8);

  if (f.moveHold > 0) {
    f.moveHold--;
  } else if (f.charging) {
    if (input & IN_HEAVY && f.charge < MAX_CHARGE) f.charge++;
    else f.charging = false;
  } else {
    f.moveFrame++;
    if (f.moveFrame > total) {
      f.move = -1;
      setState(f, f.grounded ? ST.IDLE : ST.AIR);
      return;
    }
    onMoveFrame(s, f, mv, emit);
  }
}

/** Building blocks that fire on a specific move frame. */
function onMoveFrame(s: GameState, f: Fighter, mv: MoveDef, emit: Emit) {
  const fr = f.moveFrame;
  // Multi-hit boxes re-arm every `every` move frames (once per frame advance, so hitstop can't re-trigger them),
  // and in a multi-hit move a later hitbox (the launch finisher) re-arms when it starts.
  const multi = mv.hitboxes.some((hb) => hb.every);
  for (const hb of mv.hitboxes) {
    const start = hb.start ?? mv.startup + 1;
    if (hb.every && fr > start && (fr - start) % hb.every === 0 && fr <= (hb.end ?? mv.startup + mv.active)) f.hitMask = 0;
    if (multi && !hb.every && hb.start === fr) f.hitMask = 0;
  }
  if (mv.chargeable && f.grounded && fr === (mv.chargeAt ?? 2) && f.prevInput & IN_HEAVY) f.charging = true;
  if (mv.lunge) {
    for (const l of mv.lunge) {
      if (l.frame !== fr) continue;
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
    emit({ kind: 'attack', slot: f.slot, x: f.x, y: f.y, char: f.char, heavy: !!mv.heavy, tag: `${f.move}` });
  }
  if (mv.teleport && fr === mv.teleport.frame) teleport(s, f, mv.teleport.dist);
  if (mv.projectile && fr === mv.projectile.frame) spawnProjectile(s, f, mv, emit);
}

function teleport(s: GameState, f: Fighter, dist: number) {
  const input = f.prevInput;
  let dx = horiz(input);
  let dy = vert(input);
  if (dx === 0 && dy === 0) dy = -1;
  const diag = dx !== 0 && dy !== 0 ? SQRT1_2 : 1;
  const st = ROSTER[f.char].stats;
  const stepLen = 8;
  const steps = Math.floor(dist / stepLen);
  // Walk in small steps and stop before entering solid ground.
  for (let i = 0; i < steps; i++) {
    const nx = f.x + dx * diag * stepLen;
    const ny = f.y + dy * diag * stepLen;
    if (overlapsSolid(s, nx, ny, st.width, st.height)) break;
    f.x = nx;
    f.y = ny;
  }
  if (dx !== 0) f.facing = dx;
  f.vx = dx * diag * 2;
  f.vy = dy * diag * 2;
  if (f.grounded && dy < 0) leaveGround(f);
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
      if (f.state === ST.IDLE || f.state === ST.RUN || f.state === ST.LAND) setState(f, ST.AIR);
    } else {
      f.y = p.y;
      f.vy = 0;
    }
  }

  if (!f.grounded) {
    const mv = moveOf(f);
    const floatDodge = f.state === ST.DODGE && f.stateFrame < 16;
    if (!floatDodge) {
      if (f.fastFall && f.state !== ST.HITSTUN) f.vy = Math.max(f.vy, st.fastFall);
      else {
        f.vy += st.gravity * (mv?.gravity ?? 1) * (f.state === ST.HITSTUN ? HITSTUN_GRAVITY : 1);
        if (f.vy > st.maxFall) f.vy = st.maxFall;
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
  f.x += f.vx + f.lvx;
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
  f.airDodgeUsed = false;
  f.recoveryUsed = false;
  f.wallJumpUsed = false;
  if (impact > 3) emit({ kind: 'land', slot: f.slot, x: f.x, y: f.y, char: f.char, dmg: impact, tag: 'l' });
  if (f.state === ST.AIR) {
    setState(f, ST.LAND);
    f.timer = LAND_LAG;
  } else if (f.state === ST.ATTACK) {
    const key = ch.moveKeys[f.move];
    if (key.startsWith('a')) {
      const mv = ch.moveList[f.move];
      f.move = -1;
      setState(f, ST.LAND);
      f.timer = mv.landLag ?? 8;
    }
  } else if (f.state === ST.DODGE) {
    setState(f, ST.LAND);
    f.timer = 8;
  }
  ch.hooks.onLand?.(f, s);
}

function carryOnMovingPlatforms(s: GameState) {
  const plats = STAGES[s.stage].platforms;
  for (const f of s.fighters) {
    if (!f.grounded || f.ground < 0) continue;
    const p = plats[f.ground];
    if (p.move) f.x += platformOffset(p, s.frame) - platformOffset(p, s.frame - 1);
  }
}

// ---------- weapons ----------

const BOTH_ATTACKS = IN_LIGHT | IN_HEAVY;

/** Light + Heavy together: the held weapon flies forward in an arc. */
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

/** Crates drop every ~15 s at a PRNG-chosen spot. Light picks up the one a fighter is touching (see tryActions). */
function updateCrates(s: GameState, emit: Emit) {
  const stage = STAGES[s.stage];
  if (s.nextCrate === 0) s.nextCrate = s.frame + (CRATE_EVERY >> 1);
  if (s.frame >= s.nextCrate) {
    if (s.crates.length < MAX_CRATES) {
      const x = stage.crateMin + rand(s) * (stage.crateMax - stage.crateMin);
      s.crates.push({ id: s.nextId++, x, y: CRATE_DROP_Y, vy: 0, kind: rand(s) < 0.5 ? 1 : 2, grounded: false, plat: -1, life: CRATE_LIFE });
    }
    s.nextCrate = s.frame + CRATE_EVERY - 120 + Math.floor(rand(s) * 240);
  }
  for (const c of s.crates) {
    if (--c.life <= 0) continue;
    if (c.plat >= 0) {
      const p = stage.platforms[c.plat];
      if (p.move) c.x += platformOffset(p, s.frame) - platformOffset(p, s.frame - 1);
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

// ---------- KOs, respawn, match end ----------

function checkBlastZone(s: GameState, f: Fighter, emit: Emit) {
  if (f.state === ST.DEAD || f.state === ST.OUT) return;
  const b = STAGES[s.stage].blast;
  if (f.x > b.l && f.x < b.r && f.y > b.t && f.y < b.b) return;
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
  f.charging = false;
  f.weapon = 0;
  f.lastHitBy = -1;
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
  f.jumpsLeft = ROSTER[f.char].stats.airJumps;
  f.airDodgeUsed = f.recoveryUsed = f.wallJumpUsed = f.fastFall = false;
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
