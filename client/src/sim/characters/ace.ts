import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Ace: the all-rounder and the tuning baseline for everyone else.
// Mechanic: move 4 counters. If he is hit while winding it up, he slips past and strikes back.
export default defineCharacter({
  id: 'ace',
  name: 'Ace',
  playstyle: 'All-rounder. Every move links into every other, and his 4 counters.',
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
    m1: { name: 'Jab', desc: 'Quick punch. Keep pressing 1 for the string.', startup: 3, active: 2, recovery: 9, pose: 'jab', next: 'm1b',
      hitboxes: [{ x: 22, y: 42, r: 14, dmg: 2.5, base: 40, growth: 3, angle: 20, push: 0.14 }] },
    m1b: { name: 'Cross', desc: 'Second punch.', startup: 3, active: 2, recovery: 10, pose: 'jab2', next: 'm1c',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 24, y: 40, r: 14, dmg: 2.5, base: 40, growth: 3, angle: 20, push: 0.15 }] },
    m1c: { name: 'Rising Kick', desc: 'Pops them up, ready for any other move.', startup: 4, active: 3, recovery: 18, cd: 60, pose: 'upkick',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 25, y: 46, r: 19, dmg: 5, base: 50, growth: 18, angle: 82 }] },
    m2: { name: 'Rising Uppercut', desc: 'Launches them and carries Ace up. Gets him back to the stage.', startup: 4, active: 10, recovery: 16, pose: 'rising', heavy: true, cd: 120,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 4, vx: 2, vy: -15 }],
      hitboxes: [{ x: 14, y: 48, r: 21, dmg: 7, base: 50, growth: 22, angle: 82 }] },
    m3: { name: 'Shoulder Rush', desc: 'Charges forward, on the ground or in the air.', startup: 6, active: 8, recovery: 16, pose: 'dash', heavy: true, cd: 180,
      gravity: 0.3, lunge: [{ frame: 1, vx: 9, vy: 0 }],
      hitboxes: [{ x: 22, y: 38, r: 18, dmg: 7, base: 46, growth: 26, angle: 60 }] },
    m4: { name: 'Slip Strike', desc: 'Spinning strike. Get hit while winding up and Ace slips past and strikes back harder.', startup: 9, active: 5, recovery: 18, pose: 'spin', heavy: true, cd: 330,
      gravity: 0.5, counter: { from: 2, to: 9, strike: 'counterStrike' },
      hitboxes: [{ x: 10, y: 36, r: 30, dmg: 9, base: 46, growth: 38, angle: 65 }] },
    counterStrike: { name: 'Counter Strike', desc: 'The strike after a successful counter.', startup: 2, active: 5, recovery: 16, pose: 'dash', heavy: true,
      invulnFrom: 1, invulnTo: 10, lunge: [{ frame: 1, vx: 10, vy: 0 }],
      hitboxes: [{ x: 28, y: 40, r: 24, dmg: 12, base: 46, growth: 70, angle: 40 }] },
    m5: { name: 'Spin Kick', desc: 'Finisher. Sends them flying sideways.', startup: 11, active: 4, recovery: 24, pose: 'spinkick', heavy: true, cd: 360,
      gravity: 0.4, hitboxes: [{ x: 34, y: 36, r: 23, dmg: 15, base: 36, growth: 156, angle: 36 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 60,
    aggression: 0.55,
    dodgeChance: 0.3,
    favorites: [
      { move: 1, range: 42 }, { move: 2, range: 35, height: 70 }, { move: 3, range: 120 }, { move: 4, range: 45 }, { move: 5, range: 60 },
    ],
  },
  combos: [
    { name: 'Bread and butter', keys: [1, 1, 1, 2, 5], from: 0, to: 100, hits: 5 },
    { name: 'Everything', keys: [1, 1, 1, 2, 4, 3, 5], from: 0, to: 100, hits: 7 },
  ],
  sound: 'ace',
});
