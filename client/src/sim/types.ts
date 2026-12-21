// All game state is plain data (numbers, booleans, arrays, plain objects) so it can be
// cloned for rollback snapshots and hashed for desync checks.

export interface Fighter {
  slot: number;
  char: number; // index into ROSTER
  color: number;
  x: number; // feet center
  y: number; // feet (y grows downward)
  vx: number; // own movement velocity
  vy: number;
  lvx: number; // launch velocity from knockback, decays each frame
  lvy: number;
  facing: number; // 1 right, -1 left
  grounded: boolean;
  ground: number; // platform index, -1 if airborne
  state: number;
  stateFrame: number;
  timer: number; // generic state timer (landing lag, respawn wait, jump squat)
  move: number; // index into the character's move list, -1 if none
  moveFrame: number; // 1-based frame of the current move
  moveHold: number; // frames left of a startup hold (weapon slowdown)
  charge: number; // frames a heavy was charged
  charging: boolean;
  moveHit: boolean; // current move connected
  hitMask: number; // bit per victim slot already hit by the current move
  percent: number;
  stocks: number;
  jumpsLeft: number;
  airDodgeUsed: boolean;
  recoveryUsed: boolean;
  wallJumpUsed: boolean;
  wallDir: number; // -1 / 1 when touching a wall on that side, else 0
  fastFall: boolean;
  dropTimer: number; // frames to ignore soft platforms
  downHeld: number; // frames down has been held while standing
  dodgeCd: number;
  invuln: number;
  hitstun: number;
  hitstop: number;
  prevInput: number;
  bufJump: number;
  bufLight: number;
  bufHeavy: number;
  bufDodge: number;
  comboCount: number; // hits taken in the current combo
  comboDmg: number;
  comboBy: number;
  comboMoves: number[]; // attacker * 64 + move index, per hit of the current combo
  lastHitBy: number;
  lastHitFrame: number;
  kos: number;
  falls: number;
  damageDealt: number;
  longestCombo: number;
  weapon: number; // 0 none, 1 sword, 2 hammer
  mech: number[]; // character-specific mechanic values
}

export interface Projectile {
  id: number;
  owner: number;
  kind: number; // 0 energy ball, 1 thrown sword, 2 thrown hammer
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  base: number;
  growth: number;
  angle: number;
  life: number;
  move: number; // owner's move index (for combo staleness)
}

export interface Crate {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: number; // 1 sword, 2 hammer
  grounded: boolean;
  plat: number; // platform index it rests on, -1 while falling
  life: number;
}

export interface GameState {
  frame: number;
  phase: number; // see PHASE
  phaseTimer: number;
  rng: number;
  stage: number;
  stocks: number;
  timer: boolean;
  weapons: boolean;
  timeLeft: number; // frames, only used with timer
  winner: number; // slot, -1 = draw / none
  endFrame: number;
  fighters: Fighter[];
  projectiles: Projectile[];
  crates: Crate[];
  nextCrate: number;
  nextId: number;
}

/** Things that happened during a step, for sound and visuals. Never fed back into the sim. */
export interface SimEvent {
  id: string; // unique per (frame, fighter, what): replays during rollback are deduped by id
  kind: 'hit' | 'ko' | 'jump' | 'land' | 'turn' | 'attack' | 'dodge' | 'counter' | 'armor' | 'shoot' | 'spawn' | 'pickup' | 'throw' | 'crate' | 'walljump';
  frame: number;
  slot: number;
  x: number;
  y: number;
  char: number;
  dmg?: number;
  kb?: number;
  dx?: number; // direction for hits / KOs
  dy?: number;
  victim?: number;
  heavy?: boolean;
}

// ---------- Character data ----------

export interface Stats {
  weight: number; // knockback taken is divided by this
  runSpeed: number;
  runAccel: number;
  friction: number;
  airSpeed: number;
  airAccel: number;
  airFriction: number;
  jumpVel: number; // full hop
  shortHopVel: number;
  airJumpVel: number;
  gravity: number;
  maxFall: number;
  fastFall: number;
  airJumps: number;
  width: number; // hurtbox
  height: number;
}

export interface Hitbox {
  x: number; // forward offset from feet center
  y: number; // height above feet
  r: number;
  dmg: number;
  base: number;
  growth: number;
  angle: number; // degrees, 0 forward, 90 up, 270 down (spike)
  start?: number; // override the move's active window (1-based move frames, inclusive)
  end?: number;
  hits?: number; // multi-hit: re-hit every `every` frames
  every?: number;
  push?: number; // launch distance multiplier (hitstun unchanged); < 1 keeps jabs and multi-hits close
}

export interface MoveDef {
  name: string;
  desc: string;
  startup: number; // frames before the first active frame
  active: number;
  recovery: number;
  hitboxes: Hitbox[];
  pose: string; // key into the character's attack poses
  heavy?: boolean;
  chargeable?: boolean; // ground heavies: hold up to 60 frames
  chargeAt?: number; // move frame at which charging holds
  armor?: number; // while charging: hits below this damage cause no hitstun
  counter?: { from: number; to: number; strike: string };
  lunge?: { frame: number; vx: number; vy: number; add?: boolean }[];
  projectile?: { frame: number; speed: number; r: number; dmg: number; base: number; growth: number; angle: number; life: number; max: number; chargeGrow?: boolean };
  teleport?: { frame: number; dist: number };
  next?: string; // jab chain: pressing light during recovery continues here
  landLag?: number;
  recoveryMove?: boolean; // usable once per time in the air
  gravity?: number; // gravity multiplier while the move runs
  noDrift?: boolean;
  invulnFrom?: number;
  invulnTo?: number;
  /** Move frames during which projectiles pass through (other attacks still hit). */
  shotProof?: { from: number; to: number };
}

/** Joint angles in degrees: [torso lean, back shoulder, back elbow, front shoulder, front elbow, back hip, back knee, front hip, front knee]. */
export type Pose = number[];

export interface AttackPose {
  wind: Pose;
  hit: Pose;
}

export interface Body {
  headR: number;
  neck: number;
  torso: number;
  upperArm: number;
  foreArm: number;
  thigh: number;
  shin: number;
  line: number; // stroke width
  accessory: 'headband' | 'helmet' | 'scarf' | 'antenna';
}

export interface CpuProfile {
  preferredDist: number;
  aggression: number; // 0..1, how often it attacks when in range
  dodgeChance: number; // 0..1, chance to dodge an incoming attack
  favorites: { move: string; range: number; height?: number }[];
  shoots?: boolean;
}

export interface FighterCtx {
  startMove(f: Fighter, key: string): void;
  emit(e: Omit<SimEvent, 'id' | 'frame'> & { tag: string }): void;
  input: number;
  pressed: number;
}

export interface Hooks {
  onUpdate?(f: Fighter, s: GameState, ctx: FighterCtx): void;
  onHit?(f: Fighter, victim: Fighter, s: GameState, moveKey: string): void;
  onLand?(f: Fighter, s: GameState): void;
}

export interface CharacterDef {
  id: string;
  name: string;
  playstyle: string;
  /** 1..5 bars on the select screen */
  bars: { speed: number; power: number; weight: number; range: number };
  stats: Stats;
  body: Body;
  poses: { idle: Pose; run: Pose[]; attacks: Record<string, AttackPose> };
  moves: Record<string, MoveDef>;
  hooks: Hooks;
  cpu: CpuProfile;
  /** Verified combos (see combos.test.ts), measured from up close on Ace. */
  combos: ComboDef[];
  sound: 'ace' | 'brick' | 'zip' | 'volt';
}

export interface ComboDef {
  name: string;
  inputs: string;
  /** Victim % range where it works. */
  from: number;
  to: number;
  hits: number;
  /** [frame, input mask, frames held], starting from standing next to the opponent. */
  script: [number, number, number][];
}

/** A character with its moves indexed for fast lookup by number. */
export interface Character extends CharacterDef {
  moveKeys: string[];
  moveList: MoveDef[];
  moveIndex: Record<string, number>;
}
