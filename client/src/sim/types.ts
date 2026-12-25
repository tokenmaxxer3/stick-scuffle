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
  moveHit: boolean; // current move connected
  hitMask: number; // bit per victim slot already hit by the current move
  target: number; // slot last hit, who a combo carries on against
  chase: number; // slot being chased during this move's startup, -1 if none
  charge: number; // frames the current move has been held back to charge it
  doom: number; // slot the finisher being wound up is meant for, at the end of a combo; -1 if none
  delay: number; // frames that finisher has been held back
  cds: number[]; // frames until each slot is ready: moves 1-5, basic, uptilt, low
  grab: number; // slot being held by the current throw, -1 if none
  posture: number; // what blocking can still take
  parry: number; // frames left in which a block parries
  parryCd: number;
  guts: number; // 0..breakouts: a way out of a combo, or one more number in your own
  slipLock: boolean; // tried to slip this finisher too early
  percent: number;
  stocks: number;
  jumpsLeft: number;
  airDodgeUsed: boolean;
  airDashUsed: boolean;
  recoveryUsed: boolean;
  wallJumpUsed: boolean;
  wallDir: number; // -1 / 1 when touching a wall on that side, else 0
  fastFall: boolean;
  dropTimer: number; // frames to ignore soft platforms
  downHeld: number; // frames down has been held while standing
  dodgeCd: number;
  dashCd: number;
  tap: number; // frames left for a second tap, negative for left
  invuln: number;
  hitstun: number;
  hitstop: number;
  prevInput: number;
  bufJump: number;
  bufMove: number; // how long the queue lives
  queue: number[]; // slots pressed, played in order
  stringNext: number; // move the basic attack continues with, -1 if none
  stringTimer: number;
  bufGrab: number;
  bufDodge: number;
  bufDash: number; // negative for left
  comboCount: number; // hits taken in the current combo
  comboDmg: number;
  comboBy: number;
  comboMult: number; // what the hit it began with makes of the rest
  comboMoves: number[]; // attacker * 64 + move index, per hit of the current combo
  lastHitBy: number;
  lastHitFrame: number;
  marks: number; // left on them by `markBy`'s moves, gone after `markLeft` frames
  markBy: number;
  markLeft: number;
  stance: number; // how far theirs is worn down by somebody with a `CharacterDef.stance`; at its `max` it is broken
  stanceBy: number;
  stanceRest: number; // frames until it starts to recover, or until it can be worn down again after it was broken
  breath: number; // rises while he stands still, for those who have a `CharacterDef.breath`. Full, his next hit counts as a counter hit; being hit takes it away
  kos: number;
  falls: number;
  damageDealt: number;
  longestCombo: number;
  weapon: number; // 0 none, 1 sword, 2 hammer, 3 gun
  ammo: number; // bullets left, only used while holding the gun
  ult: boolean; // caught the orb: 5 is the ultimate until it is used
  cpu: boolean; // has no say in skipping a cutscene
}

export interface Projectile {
  id: number;
  owner: number;
  kind: number; // 0 energy ball, 1-3 thrown weapon, 4 bullet, 5 web, 6 clone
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
  kind: number; // weapon inside, numbered like Fighter.weapon
  grounded: boolean;
  plat: number; // platform index it rests on, -1 while falling
  life: number;
}

/** Flies around until somebody catches it, and gives them their ultimate. */
export interface Orb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number; // where it is heading
  ty: number;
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
  /** EZ Mode: any move goes on into any other, and there are no parries, clashes, counter hits, wind-ups or steering out of a combo. */
  ez: boolean;
  /** Guts everybody has at most, and on every new life: that many ways out of a combo. */
  breakouts: number;
  timeLeft: number; // frames, only used with timer
  winner: number; // slot, -1 = draw / none
  endFrame: number;
  fighters: Fighter[];
  projectiles: Projectile[];
  crates: Crate[];
  nextCrate: number;
  orb: Orb | null;
  nextOrb: number;
  nextId: number;
  votes: number; // who wants to skip the cutscene that is on, one bit per slot
}

/** Things that happened during a step, for sound and visuals. Never fed back into the sim. */
export interface SimEvent {
  id: string; // unique per (frame, fighter, what): replays during rollback are deduped by id
  kind: 'hit' | 'ko' | 'jump' | 'land' | 'turn' | 'attack' | 'dodge' | 'counter' | 'breath' | 'open' | 'armor' | 'shoot' | 'gun' | 'spawn' | 'pickup' | 'throw' | 'crate' | 'walljump' | 'block' | 'break' | 'grab' | 'blink' | 'dash' | 'orb' | 'catch' | 'ult' | 'scene' | 'blast' | 'charge' | 'pop' | 'puff' | 'clash' | 'parry' | 'burst' | 'windup' | 'slip' | 'tech' | 'guts';
  frame: number;
  slot: number;
  x: number;
  y: number;
  char: number;
  dmg?: number;
  kb?: number;
  charge?: number; // 0..1, how far a move is charged
  marks?: number; // how many of them were set off
  stance?: number; // 0..1, how far their stance is worn down now
  move?: string; // which of the character's moves it came from
  dx?: number; // direction for hits / KOs, how far a teleport went
  dy?: number;
  victim?: number;
  heavy?: boolean;
  counter?: boolean; // caught them in the middle of a move
  weapon?: number; // what hit, swung or was picked up: numbered like Fighter.weapon, or a Projectile's kind, or LATE
}

// ---------- Character data ----------

export interface Stats {
  weight: number; // knockback taken is divided by this
  runSpeed: number;
  runAccel: number;
  dashSpeed: number;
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
  pull?: boolean; // the attacker rises with the victim
  push?: number; // launch distance multiplier (hitstun unchanged); < 1 keeps jabs and multi-hits close
  to?: [number, number]; // multi-hit: drags its victims toward this point, forward and up from the attacker
}

export interface MoveDef {
  name: string;
  desc: string;
  startup: number; // frames before the first active frame
  active: number;
  recovery: number;
  hitboxes: Hitbox[];
  heavy?: boolean;
  cd?: number; // cooldown in frames
  armor?: number; // during startup: hits below this damage cause no hitstun
  counter?: { from: number; to: number; strike: string };
  lunge?: { frame: number; vx: number; vy: number; add?: boolean }[];
  /** Until it strikes, it carries nobody past the opponent it is meant for. */
  stops?: boolean;
  projectile?: { frame: number; speed: number; r: number; dmg: number; base: number; growth: number; angle: number; life: number; max: number;
    volley?: [number, number][]; // [frame, direction in degrees from ahead] of each shot, instead of one at `frame`
    web?: boolean; // slows down, then hangs in the air until someone touches it
    clones?: number; // each shot is a copy of him that appears this far away from the nearest foe, in its `volley` direction, and rushes through them
  };
  /** Stays on frame `at` while 4 is held, up to `max` frames. Reach, damage and knockback grow by up to `power`; full, it breaks a block. */
  charge?: { at: number; max: number; power: number };
  leash?: number; // a grab that also catches anyone this near who is on his thread (see `strung`)
  aimed?: boolean; // the projectile is a bullet that flies where the gun points
  /** Vanishes on these frames. Reappears `behind` whoever he holds, chases or has within `dist` ahead (straight ahead if nobody), otherwise up, or diagonally with a direction held; `zig` alternates between the two sides on the way. */
  teleport?: { at: number[]; dist: number; behind?: boolean; zig?: boolean };
  next?: string; // string: attacking again continues here
  duck?: number; // how much of their height is left to hit while it runs
  bounce?: number; // the attacker is thrown up this fast when it lands
  final?: boolean; // a combo before it doesn't weaken it, and it can't be shaken off
  repeat?: number; // how often it fits into a combo, instead of once
  grab?: string; // catches instead of hitting (also through a block) and goes on with this throw
  /** A throw: [frame, forward, up] keys for where the victim is held. Its hitboxes hurt only the victim, each on its `start` frame; the last one lets go. */
  hold?: [number, number, number][];
  breaks?: boolean; // breaks a block outright
  /** An ultimate: time stops for everyone else while it winds up. Nothing blocks, counters or interrupts it, and combos don't weaken it. */
  ult?: boolean;
  cutscene?: number; // an ultimate's throw: the whole match stands still for this many frames
  lead?: number; // this many of them pass on the stage, where you see them get caught (render/catches.ts), before the cutscene itself
  recoveryMove?: boolean; // usable once per time in the air
  gravity?: number; // gravity multiplier while the move runs
  noDrift?: boolean;
  invulnFrom?: number;
  invulnTo?: number;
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
  accessory: 'headband' | 'helmet' | 'scarf' | 'antenna' | 'spikes' | 'tophat' | 'kj' | 'jun' | 'shinji' | 'arsen' | 'sen' | 'vesper';
}

export interface CpuProfile {
  preferredDist: number;
  ult: number; // how far away its ultimate still catches somebody
  aggression: number; // 0..1, how often it attacks when in range
  dodgeChance: number; // 0..1, chance to dodge an incoming attack
  /** Moves it opens with, by distance: 0 is the basic attack, 1-4 the moves. `height` is for targets above. */
  favorites: { move: number; range: number; height?: number }[];
  shoots?: boolean;
}

/** Moves 1-3 leave one on whoever they hit, once per combo each. The finisher sets them all off. */
export interface Mark {
  name: string;
  desc: string;
  dmg: number; // extra damage per mark when they go off
  kb: number; // extra knockback per mark, as a share
  burn?: number; // damage per mark every half second
  weight?: number; // they fall this much faster per mark
  chain?: number; // setting them off also strikes everyone this close to the victim
  refresh?: number; // frames taken off all cooldowns per mark
  leash?: boolean; // keeps them on his thread
  all?: boolean; // plain attacks leave them too
  breath?: number; // what each gives back of his breath
  fuse?: number; // this many frames after the last one was left they go off by themselves, one after another, as hits that nobody has to be there for; armor that shrugs off a hit gets three of them
}

export interface Hooks {
  onHit?(f: Fighter, victim: Fighter, s: GameState, moveKey: string): void;
}

export interface CharacterDef {
  id: string;
  name: string;
  /** What they are called on the versus screen. */
  title: string;
  playstyle: string;
  /** 1..5 bars on the select screen */
  bars: { speed: number; power: number; weight: number; range: number };
  stats: Stats;
  body: Body;
  /** m1..m4 are the moves, a1.. the basic string, `up` W + attack, `low` S + attack, `dive` the same in the air, `rush` an attack out of a dash, `air` one in the air, ult the ultimate; other keys are throws and counter strikes. */
  moves: Record<string, MoveDef>;
  mark?: Mark;
  /** Frames he has to stand still until he holds his breath (see Fighter.breath). */
  breath?: number;
  /** What he can wear down until it breaks, and how much it takes (see Fighter.stance). */
  stance?: { name: string; desc: string; max: number };
  /** How many of 1-3 fit into one combo. Every one after that costs guts. */
  flow: number;
  /** What a landed move can go straight on into: J the string, W and S those plus attack, X the dive, D the attack out of a dash or in the air, 1-4. This is what makes everybody's combos their own. */
  links: Record<string, string>;
  hooks: Hooks;
  cpu: CpuProfile;
  /** Verified combos (see combos.test.ts), measured from up close on Ace. */
  combos: ComboDef[];
  /** The same for EZ Mode, where everything goes into everything. */
  ezCombos: ComboDef[];
  sound: 'ace' | 'brick' | 'zip' | 'volt' | 'comet' | 'twine' | 'kj' | 'jun' | 'shinji' | 'arsen' | 'sen' | 'vesper';
}

export interface ComboDef {
  name: string;
  keys: string; // what to press: J, W+J, S+J, D D (a dash) or a number
  /** Victim % range where it works. */
  from: number;
  to: number;
  hits: number;
}

/** A character with its moves indexed for fast lookup by number. */
export interface Character extends CharacterDef {
  moveKeys: string[];
  moveList: MoveDef[];
  moveIndex: Record<string, number>;
  /** What each move counts as in a combo: 0 a plain attack, 1-4 a number, 5 a weapon's ability, 6 an ultimate. */
  groups: number[];
  /** The letter each move goes by in `links`. */
  kinds: string[];
}
