// Input bitmask per player per frame. MAX_INPUT in shared is the largest value the server accepts.
export const IN_LEFT = 1;
export const IN_RIGHT = 2;
export const IN_DOWN = 4;
export const IN_JUMP = 8;
export const IN_DODGE = 16;
export const IN_GRAB = 32;
/** Moves 1-5; 5 is the held weapon's ability. */
export const IN_MOVES = [64, 128, 256, 512, 1024];
export const IN_UP = 2048; // only turns the basic attack into the uptilt
export const IN_ATTACK = 4096;
export const IN_BLOCK = 8192;
/** Aiming the gun: left, right, up, down. They do nothing else. */
export const IN_AIM = [16384, 32768, 65536, 131072];
/** Queue and cooldown slots after moves 1-5 (0-4): the basic attack (string, dash and air attack), the uptilt, and down + attack (low, or a dive in the air). */
export const BASIC = 5;
export const UPTILT = 6;
export const LOW = 7;

export const ST = {
  IDLE: 0,
  RUN: 1,
  JUMPSQUAT: 2,
  AIR: 3,
  ATTACK: 4,
  HITSTUN: 5,
  DODGE: 6,
  LAND: 7,
  DEAD: 8,
  RESPAWN: 9,
  OUT: 10,
  BLOCK: 11,
  BREAK: 12, // posture broken: helpless for a moment
  GRABBED: 13,
  DASH: 14,
  BURST: 15, // breaking out of a combo
} as const;
export const STATE_NAMES = ['idle', 'run', 'jumpsquat', 'air', 'attack', 'hitstun', 'dodge', 'land', 'dead', 'respawn', 'out', 'block', 'broken', 'grabbed', 'dash', 'burst'];

export const PHASE = { COUNTDOWN: 0, PLAY: 1, OVER: 2 } as const;

export const FPS = 60;
export const INTRO_FRAMES = 200; // the versus screen; offline it can be skipped
export const READY_FRAMES = 90; // Ready, Set, Fight!
export const COUNTDOWN_FRAMES = INTRO_FRAMES + READY_FRAMES;
export const TIMER_FRAMES = 3 * 60 * FPS;

export const BUFFER_FRAMES = 6;
export const MOVE_BUFFER_FRAMES = 10; // longer, so combos don't need exact timing
export const EZ_QUEUE = 8; // and in EZ Mode: type it, mash it, it all counts
export const MOVE_QUEUE = 3; // presses remembered in order while a combo lands: enough to stay ahead, too few to type a whole combo blindly
export const STRING_FRAMES = 24; // attacking this long after a hit of the string ended still continues it
export const CHASE_RANGE = 170; // a target farther away than this has to be reached on foot
export const CHASE_SPEED = 30; // px/frame cap while a combo pulls the attacker to the target
export const CHASE_DRIFT = 10;
export const HOLD_PULL = 26; // px/frame at most while a throw moves its victim around
export const BEHIND = 30; // how far past a foe a teleport ends
export const JUMPSQUAT_FRAMES = 4;
export const LAND_LAG = 4;
export const DROP_HOLD_FRAMES = 4;
export const DROP_FRAMES = 12;

// Blocking stops every hit but not grabs. Posture is the damage it can take: about one string.
export const POSTURE = 14;
export const POSTURE_DRAIN = 0.07; // per frame of holding block
export const POSTURE_REGEN = 0.04;
export const BLOCK_DROP = 5; // frames to lower the guard
export const BREAK_FRAMES = 75;

// Blocking at the last moment: nothing gets through, the attacker staggers, and what was shot flies back.
export const PARRY_FRAMES = 7; // how long a fresh block parries
export const PARRY_AGAIN = 40; // so that tapping block over and over does not work
export const STAGGER_FRAMES = 30;

// Guts: earned by hitting and by being hit. One buys a way out of a combo, or one more number in your own. The match decides how many there are (`breakouts`).
export const GUTS_TAKEN = 1 / 42; // per % taken
export const GUTS_DEALT = 1 / 95; // per % dealt
export const GUTS_PARRY = 0.35;
export const GUTS_SLIP = 0.25;
export const RETURNED = 60; // `move` of every shot a parry has sent back: it is nobody's move any more
export const STOP_SHORT = 26; // how far in front of somebody a dash attack comes to a halt
export const BURST_AFTER = 2; // hits before anybody can break out
export const BURST = { at: 5, frames: 36, invuln: 15, r: 96, dmg: 3, base: 66, angle: 38 };
/** Wearing down a stance (see CharacterDef.stance): what a blocked and a parried or countered hit are worth, how long it lasts, and how it breaks. */
export const STANCE = { blocked: 1.5, caught: 15, rest: 80, regen: 0.3, open: 84, hitstop: 20, calm: 330, reach: 150 };
/** The finisher at the end of a combo is seen coming: this many frames before it lands, and up to `DELAY` more while 4 is held. */
export const WINDUP = 24;
export const DELAY = 16;
/** Dodging this close to the blow slips it. Any earlier and there is no second try. */
export const SLIP_WINDOW = 9;
export const SLIP_SPEED = 9;
export const TECH_FRAMES = 9; // to shake off a grab
/** A combo that began with a quick attack is worth less than one that began with something they could have seen; catching them in the middle of a move is worth more. */
export const LIGHT_START = 0.82;
export const COUNTER_MULT = 1.25;
export const CLASH = { slack: 2, hitstop: 11, push: 8, lag: 7 }; // `slack`: this many frames too late still counts as at the same time
/** How far the launched can bend their flight by holding a direction. */
export const STEER = 0.15;

export const DODGE_INVULN_FROM = 3;
export const DODGE_INVULN_TO = 14; // 12 invincible frames
export const SPOT_DODGE_FRAMES = 22;
export const AIR_DODGE_FRAMES = 26;
export const AIR_DODGE_SPEED = 9;
export const DODGE_COOLDOWN = 60;

export const TAP_FRAMES = 15; // the second tap has to come this soon after the first
export const DASH_FRAMES = 10;
export const DASH_DECAY = 0.94;
export const DASH_COOLDOWN = 30;

export const WALL_JUMP_VX = 6.5;
export const RESPAWN_WAIT = 60;
export const RESPAWN_INVULN = 120;
export const RESPAWN_HEIGHT = 170;

// Knockback: kb = (base + growth * (percent + damage) / 100) / weight
export const LAUNCH_SCALE = 0.32; // px/frame of launch speed per unit of kb
export const LAUNCH_DECAY = 0.955;
export const HITSTUN_GRAVITY = 0.45; // launched fighters fall slower so launches carry
export const HITSTUN_PER_KB = 0.55;
/** At full strength, combos kill light fighters early and never finish heavy ones. */
export const WEIGHT_EFFECT = 0.35;
export const JUGGLE_LIFT = 0.65;
export const MAX_PERCENT = 999;
export const KO_CREDIT_FRAMES = 300;

export const SQRT1_2 = 0.7071067811865476;

/** COMBO_DMG[n] = 0.87^n, COMBO_KB[n] = 0.95^n but at least 0.7 (long combos can still finish), built by multiplication (no Math.pow in the sim). */
export const COMBO_DMG: number[] = [];
export const COMBO_KB: number[] = [];
for (let i = 0, d = 1, s = 1; i < 64; i++, d *= 0.87, s *= 0.95) {
  COMBO_DMG.push(d);
  COMBO_KB.push(Math.max(0.7, s));
}
export const STALE_MULT = 0.82;

export const CRATE_EVERY = 15 * FPS;
export const MAX_CRATES = 2;
export const CRATE_LIFE = 20 * FPS;
export const CRATE_SIZE = 30;
export const CRATE_DROP_Y = -560;
export const THROW = { dmg: 8, base: 26, growth: 4, angle: 35, speed: 13, r: 14, life: 50 };
/** Weapon multipliers on the holder's own moves: [none, sword, hammer, gun]. */
export const WEAPON_MULT = [
  { range: 1, dmg: 1, kb: 1, slow: 0 },
  { range: 1.4, dmg: 1.1, kb: 1.0, slow: 0 },
  { range: 1.2, dmg: 1.25, kb: 1.45, slow: 5 },
  { range: 1, dmg: 1, kb: 1, slow: 0 },
];
/** The orb that grants an ultimate. */
export const ORB = { first: 14 * FPS, every: 32 * FPS, life: 24 * FPS, r: 24, accel: 0.17, drag: 0.97 };
export const ULT_FREEZE = 50; // frames everyone else is frozen while an ultimate winds up
/** Skipping a cutscene: votes count from this many frames into it (until then people still mash Jump to get away), and a skipped one goes on this many before its end. */
export const SKIP = { from: 30, last: 20 };
export const ULT_HITSTOP = 14; // its last hit; the others don't stop anyone
export const ULT_DRAG = 0.24; // how much of the way to a hitbox's `to` a victim is thrown per hit
export const GUN = 3;
export const AMMO = 6;
/** Projectile kind of a bullet; 0 is an energy ball and 1-3 are thrown weapons. */
export const BULLET = 4;
/** One that stops and hangs in the air. */
export const WEB = 5;
export const WEB_DRAG = 0.86;
/** One that is a copy of its owner. Clones look for somebody this near, and stay this many frames after they got there. */
export const CLONE = 6;
export const CLONE_SIGHT = 300;
export const CLONE_STAY = 7;
/** Frames someone stays on the thread of a fighter with a leash after a hit. */
export const STRUNG = 150;
/** What moves 1-3 leave behind (see `Mark`): how many fit on one victim, and how long they stay. */
export const MARKS = { max: 3, life: 300, burnEvery: 30 };
/** What a hit is made of when it is a mark with a `fuse` going off, and the frames between one and the next. */
export const LATE = 7;
/** Weapon number of somebody breaking out of a combo. */
export const BREAKOUT = 8;
export const LATE_GAP = 8;
