import { defineCharacter, hurt, reach } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Ace: the all-rounder and the tuning baseline for everyone else.
// Mechanic: move 3 counters. If he is hit while winding it up, he slips past and strikes back.
export default defineCharacter({
  id: 'ace',
  name: 'Ace',
  playstyle: 'All-rounder. Every move links into every other, and his 3 counters.',
  bars: { speed: 3, power: 3, weight: 3, range: 3 },
  stats: {
    weight: 1.0, runSpeed: 6.2, runAccel: 0.9, friction: 0.7,
    airSpeed: 5.0, airAccel: 0.45, airFriction: 0.08,
    jumpVel: 14.2, shortHopVel: 9.4, airJumpVel: 12.8,
    gravity: 0.62, maxFall: 11, fastFall: 16, airJumps: 2,
    width: 28, height: 64,
  },
  body: { headR: 9, neck: 3, torso: 24, upperArm: 13, foreArm: 13, thigh: 15, shin: 15, line: 4, accessory: 'headband' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    a1: { name: 'Jab', desc: 'Quick punch. Keep pressing for the string.', startup: 3, active: 2, recovery: 9, pose: 'jab', next: 'a2',
      hitboxes: [{ x: 23, y: 42, r: 16, dmg: 2.5, base: 40, growth: 3, angle: 20, push: 0.14 }] },
    a2: { name: 'Cross', desc: 'Second punch.', startup: 3, active: 2, recovery: 10, pose: 'jab2', next: 'a3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 25, y: 40, r: 16, dmg: 2.5, base: 40, growth: 3, angle: 20, push: 0.15 }] },
    a3: { name: 'Rising Kick', desc: 'Pops them up, ready for any move.', startup: 4, active: 3, recovery: 18, cd: 60, pose: 'upkick',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 26, y: 46, r: 21, dmg: 5, base: 50, growth: 18, angle: 82 }] },
    up: { name: 'Lift Punch', desc: 'Takes both of you into the air.', startup: 4, active: 4, recovery: 15, cd: 90, pose: 'uppercut',
      hitboxes: [{ x: 18, y: 50, r: 23, dmg: 4, base: 50, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Rising Uppercut', desc: 'Launches them and carries Ace up. Gets him back to the stage.', startup: 4, active: 10, recovery: 16, pose: 'rising', heavy: true, cd: 120,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 4, vx: 2, vy: -15 }],
      hitboxes: [{ x: 15, y: 48, r: 23, dmg: 7, base: 50, growth: 22, angle: 82 }] },
    m2: { name: 'Hip Toss', desc: 'Grab. Steps in, catches them and throws them over his hip. Goes through blocks.', startup: 6, active: 7, recovery: 20, pose: 'clinch', heavy: true, cd: 210,
      gravity: 0.3, lunge: [{ frame: 1, vx: 8.5, vy: 0 }], grab: 'm2t', hitboxes: [reach(26, 38, 20)] },
    m2t: { name: 'Hip Toss', desc: 'The throw.', startup: 12, active: 2, recovery: 14, pose: 'toss', heavy: true,
      gravity: 0.1, noDrift: true, hold: [[1, 26, 2], [7, -4, 58], [13, 34, 26]],
      hitboxes: [{ ...hurt(13, 9), base: 50, growth: 28, angle: 62 }] },
    m3: { name: 'Slip Strike', desc: 'Spinning strike. Get hit while winding up and Ace slips past and strikes back harder.', startup: 9, active: 5, recovery: 18, pose: 'spin', heavy: true, cd: 330,
      gravity: 0.5, counter: { from: 2, to: 9, strike: 'counterStrike' },
      hitboxes: [{ x: 10, y: 36, r: 33, dmg: 9, base: 46, growth: 38, angle: 65 }] },
    counterStrike: { name: 'Counter Strike', desc: 'The strike after a successful counter.', startup: 2, active: 5, recovery: 16, pose: 'dash', heavy: true,
      invulnFrom: 1, invulnTo: 10, lunge: [{ frame: 1, vx: 10, vy: 0 }],
      hitboxes: [{ x: 28, y: 40, r: 26, dmg: 12, base: 46, growth: 70, angle: 40 }] },
    m4: { name: 'Spin Kick', desc: 'Finisher. Sends them flying sideways.', startup: 11, active: 4, recovery: 24, pose: 'spinkick', heavy: true, cd: 360,
      gravity: 0.4, hitboxes: [{ x: 35, y: 36, r: 25, dmg: 15, base: 36, growth: 148, angle: 36 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 60,
    aggression: 0.55,
    dodgeChance: 0.3,
    favorites: [
      { move: 0, range: 44 }, { move: 1, range: 35, height: 70 }, { move: 2, range: 95 }, { move: 3, range: 45 }, { move: 4, range: 62 },
    ],
  },
  combos: [
    { name: 'Bread and butter', keys: 'J J J 2 4', from: 0, to: 100, hits: 5 },
    { name: 'Everything', keys: 'J J W+J J J J 1 3 2 4', from: 0, to: 100, hits: 10 },
  ],
  sound: 'ace',
});
