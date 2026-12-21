import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';
import { IN_RIGHT as R, IN_UP as U, IN_DOWN as D, IN_LIGHT as L, IN_HEAVY as H, IN_JUMP as J } from '../constants';

// Brick: heavyweight. Slow, one air jump, huge knockback, short combos.
// Mechanic: armor while charging a ground heavy. Hits under 8% still deal damage but cause no hitstun.
export default defineCharacter({
  id: 'brick',
  name: 'Brick',
  playstyle: 'Heavyweight. Slow but KOs early. Charging heavies shrug off hits under 8%.',
  bars: { speed: 1, power: 5, weight: 5, range: 3 },
  stats: {
    weight: 1.3, runSpeed: 5.4, runAccel: 0.65, friction: 0.8,
    airSpeed: 4.0, airAccel: 0.35, airFriction: 0.06,
    jumpVel: 13.8, shortHopVel: 9.0, airJumpVel: 14.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 1,
    width: 36, height: 70,
  },
  body: { headR: 11, neck: 3, torso: 28, upperArm: 15, foreArm: 15, thigh: 16, shin: 16, line: 6, accessory: 'helmet' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    // ----- ground light -----
    nL: { name: 'Hammer Fist', desc: 'Heavy jab. Press again to continue the string.', startup: 5, active: 3, recovery: 14, pose: 'jab', next: 'jab2',
      hitboxes: [{ x: 26, y: 46, r: 17, dmg: 4, base: 24, growth: 4, angle: 25, push: 0.4 }] },
    jab2: { name: 'Backhand', desc: 'Second hit of the string.', startup: 5, active: 3, recovery: 14, pose: 'jab2', next: 'jab3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 26, y: 46, r: 17, dmg: 4, base: 24, growth: 4, angle: 25, push: 0.4 }] },
    jab3: { name: 'Rising Elbow', desc: 'String finisher that launches upward.', startup: 5, active: 4, recovery: 20, pose: 'uppercut',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 20, y: 56, r: 19, dmg: 7, base: 44, growth: 40, angle: 82 }] },
    sL: { name: 'Shove', desc: 'Two-handed push with good reach.', startup: 7, active: 4, recovery: 14, pose: 'bigpunch',
      hitboxes: [{ x: 36, y: 40, r: 18, dmg: 8, base: 30, growth: 36, angle: 30 }] },
    uL: { name: 'Helmet Butt', desc: 'Upward headbutt.', startup: 6, active: 4, recovery: 14, pose: 'raise',
      hitboxes: [{ x: 6, y: 80, r: 19, dmg: 7, base: 36, growth: 32, angle: 88 }] },
    dL: { name: 'Stomp', desc: 'Low stomp that pops opponents up.', startup: 6, active: 3, recovery: 15, pose: 'sweep',
      hitboxes: [{ x: 32, y: 8, r: 18, dmg: 7, base: 34, growth: 28, angle: 74 }] },
    // ----- ground heavy (hold to charge, armored while charging) -----
    nH: { name: 'Boulder Punch', desc: 'Huge straight punch. Armored while charging.', startup: 15, active: 5, recovery: 28, pose: 'bigpunch', heavy: true, chargeable: true, armor: 8,
      lunge: [{ frame: 15, vx: 3, vy: 0 }],
      hitboxes: [{ x: 38, y: 44, r: 22, dmg: 18, base: 36, growth: 106, angle: 40 }] },
    sH: { name: 'Wrecking Swing', desc: 'His strongest sideways launcher. Armored while charging.', startup: 16, active: 5, recovery: 30, pose: 'swing', heavy: true, chargeable: true, armor: 8,
      hitboxes: [{ x: 42, y: 40, r: 23, dmg: 20, base: 34, growth: 112, angle: 35 }] },
    uH: { name: 'Skyward Heave', desc: 'Two-fisted upward smash. Armored while charging.', startup: 14, active: 6, recovery: 28, pose: 'raise', heavy: true, chargeable: true, armor: 8,
      hitboxes: [{ x: 6, y: 84, r: 25, dmg: 17, base: 34, growth: 108, angle: 88 }, { x: 22, y: 52, r: 18, dmg: 14, base: 32, growth: 96, angle: 80 }] },
    dH: { name: 'Ground Pound', desc: 'Smashes the floor and hits both sides. Armored while charging.', startup: 15, active: 4, recovery: 30, pose: 'slam', heavy: true, chargeable: true, armor: 8,
      hitboxes: [{ x: 34, y: 10, r: 22, dmg: 16, base: 40, growth: 88, angle: 55 }, { x: -34, y: 10, r: 22, dmg: 16, base: 40, growth: 88, angle: 125 }] },
    dash: { name: 'Bulldozer', desc: 'Running shoulder tackle.', startup: 8, active: 8, recovery: 22, pose: 'dash',
      lunge: [{ frame: 1, vx: 7, vy: 0 }],
      hitboxes: [{ x: 24, y: 42, r: 21, dmg: 11, base: 44, growth: 58, angle: 45 }] },
    // ----- air light -----
    anL: { name: 'Body Spin', desc: 'Spins with arms out.', startup: 6, active: 6, recovery: 14, pose: 'spin', landLag: 8,
      hitboxes: [{ x: 0, y: 38, r: 28, dmg: 8, base: 26, growth: 34, angle: 45 }] },
    asL: { name: 'Big Hook', desc: 'Wide hook in the air.', startup: 7, active: 3, recovery: 16, pose: 'airpunch', landLag: 9,
      hitboxes: [{ x: 34, y: 42, r: 19, dmg: 9, base: 26, growth: 40, angle: 38 }] },
    auL: { name: 'Helmet Bash', desc: 'Upward bash for juggles.', startup: 6, active: 4, recovery: 14, pose: 'bicycle', landLag: 8,
      hitboxes: [{ x: 6, y: 80, r: 21, dmg: 8, base: 30, growth: 34, angle: 86 }] },
    adL: { name: 'Knee Drop', desc: 'Drops a knee down and forward.', startup: 9, active: 4, recovery: 16, pose: 'downkick', landLag: 12,
      hitboxes: [{ x: 8, y: -2, r: 19, dmg: 9, base: 28, growth: 36, angle: 295 }] },
    // ----- air heavy -----
    anH: { name: 'Cannonball', desc: 'Curls up and crashes outward.', startup: 12, active: 6, recovery: 18, pose: 'airkick', heavy: true, landLag: 14,
      hitboxes: [{ x: 0, y: 38, r: 30, dmg: 15, base: 30, growth: 94, angle: 40 }] },
    asH: { name: 'Anvil Swing', desc: 'Massive forward swing.', startup: 14, active: 4, recovery: 22, pose: 'swing', heavy: true, landLag: 14,
      hitboxes: [{ x: 36, y: 40, r: 24, dmg: 17, base: 30, growth: 102, angle: 36 }] },
    auH: { name: 'Rocket Leap', desc: 'Recovery: a big jump with a fist up. Once per jump.', startup: 6, active: 10, recovery: 20, pose: 'rising', heavy: true, landLag: 16,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 6, vx: 2.5, vy: -18 }],
      hitboxes: [{ x: 8, y: 66, r: 21, dmg: 10, base: 40, growth: 56, angle: 84 }] },
    adH: { name: 'Meteor Drop', desc: 'Spike: drops like a stone and slams opponents down.', startup: 16, active: 6, recovery: 22, pose: 'meteor', heavy: true, landLag: 20,
      lunge: [{ frame: 16, vx: 0, vy: 8, add: true }],
      hitboxes: [{ x: 4, y: 0, r: 22, dmg: 16, base: 30, growth: 88, angle: 270 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 75,
    aggression: 0.45,
    dodgeChance: 0.2,
    favorites: [
      { move: 'nL', range: 45 }, { move: 'sL', range: 60 }, { move: 'dL', range: 45 },
      { move: 'sH', range: 70 }, { move: 'nH', range: 60 }, { move: 'asL', range: 55 }, { move: 'auL', range: 40, height: 80 },
    ],
  },
  combos: [
    { name: 'Sweep and swat', inputs: 'Down+Light, full jump holding forward, Light', from: 20, to: 70, hits: 2,
      script: [[0, D | L, 3], [11, J, 10], [11, R, 40], [17, L, 3]] },
    { name: 'Rocket', inputs: 'Up+Light, full jump, Up+Heavy (Rocket Leap)', from: 20, to: 150, hits: 2,
      script: [[0, U | L, 3], [12, J, 10], [20, U | H, 3]] },
  ],
  sound: 'brick',
});
