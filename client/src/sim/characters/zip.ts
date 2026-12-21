import { defineCharacter, hurt, reach } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Zip: speedster. Light, three air jumps, fast multi-hits with low damage, the longest combos.
// Mechanic: move 2 is ready again as soon as it hits (up to three in a combo).
export default defineCharacter({
  id: 'zip',
  name: 'Zip',
  playstyle: 'Speedster. The longest combos, but light. His 2 is ready again whenever it hits.',
  bars: { speed: 5, power: 1, weight: 1, range: 2 },
  stats: {
    weight: 0.8, runSpeed: 8.2, runAccel: 1.3, friction: 0.75,
    airSpeed: 5.8, airAccel: 0.6, airFriction: 0.1,
    jumpVel: 14.8, shortHopVel: 9.8, airJumpVel: 12.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 3,
    width: 24, height: 58,
  },
  body: { headR: 8, neck: 3, torso: 21, upperArm: 12, foreArm: 12, thigh: 15, shin: 15, line: 3, accessory: 'scarf' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    a1: { name: 'Flurry', desc: 'Very fast jab. Keep pressing for the string.', startup: 2, active: 2, recovery: 7, pose: 'jab', next: 'a2',
      hitboxes: [{ x: 25, y: 38, r: 16, dmg: 1.7, base: 38, growth: 2, angle: 20, push: 0.14 }] },
    a2: { name: 'Flurry 2', desc: 'Second jab.', startup: 2, active: 2, recovery: 8, pose: 'jab2', next: 'a3',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 27, y: 36, r: 16, dmg: 1.7, base: 38, growth: 2, angle: 20, push: 0.15 }] },
    a3: { name: 'Blur', desc: 'Three rapid jabs.', startup: 2, active: 8, recovery: 8, pose: 'jab', next: 'a4',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 27, y: 38, r: 17, dmg: 1.1, base: 38, growth: 2, angle: 20, end: 9, hits: 3, every: 3 }] },
    a4: { name: 'Rising Flip', desc: 'Pops them up, ready for any move.', startup: 3, active: 3, recovery: 16, cd: 60, pose: 'upkick',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 19, y: 44, r: 18, dmg: 4.2, base: 48, growth: 16, angle: 84 }] },
    up: { name: 'Flick Up', desc: 'Takes both of you into the air.', startup: 3, active: 4, recovery: 12, cd: 80, pose: 'upkick',
      hitboxes: [{ x: 16, y: 46, r: 21, dmg: 2.8, base: 48, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Updraft', desc: 'Spins upward, hitting several times. Gets him back to the stage.', startup: 3, active: 12, recovery: 14, pose: 'rising', heavy: true, cd: 100,
      recoveryMove: true, gravity: 0.5, lunge: [{ frame: 3, vx: 3, vy: -14.5 }],
      hitboxes: [
        { x: 10, y: 44, r: 23, dmg: 1.7, base: 20, growth: 0, angle: 88, end: 11, hits: 3, every: 3 },
        { x: 10, y: 48, r: 26, dmg: 4.2, base: 48, growth: 18, angle: 84, start: 12 },
      ] },
    m2: { name: 'Dart', desc: 'Lunge that slips through projectiles. Ready again as soon as it hits, up to three times in a combo.', startup: 4, active: 6, recovery: 18, pose: 'dart', cd: 150,
      shotProof: { from: 1, to: 10 }, gravity: 0.2, lunge: [{ frame: 1, vx: 10, vy: 0 }],
      hitboxes: [{ x: 20, y: 34, r: 19, dmg: 5.1, base: 46, growth: 14, angle: 66 }] },
    m3: { name: 'Whirl Throw', desc: 'Grab. Catches them, whirls them around and lets go. Goes through blocks.', startup: 5, active: 5, recovery: 18, pose: 'clinch', heavy: true, cd: 240,
      gravity: 0.25, lunge: [{ frame: 1, vx: 7, vy: 0 }], grab: 'm3t', hitboxes: [reach(24, 34, 18)] },
    m3t: { name: 'Whirl Throw', desc: 'The throw.', startup: 20, active: 2, recovery: 12, pose: 'spin', heavy: true,
      gravity: 0.1, noDrift: true, hold: [[1, 28, 8], [5, -28, 12], [9, 28, 16], [13, -28, 20], [17, 28, 24], [21, 34, 28]],
      hitboxes: [hurt(5, 1.7), hurt(9, 1.7), hurt(13, 1.7), hurt(17, 1.7), { ...hurt(21, 5.1), base: 46, growth: 34, angle: 60 }] },
    m4: { name: 'Drill Kick', desc: 'Finisher. Drills through them, then sends them flying.', startup: 6, active: 10, recovery: 18, pose: 'sidekick', heavy: true, cd: 300,
      gravity: 0.2, lunge: [{ frame: 6, vx: 6, vy: 0 }],
      hitboxes: [
        { x: 28, y: 32, r: 20, dmg: 1.7, base: 20, growth: 0, angle: 30, end: 13, hits: 3, every: 3 },
        { x: 30, y: 32, r: 23, dmg: 8.4, base: 38, growth: 126, angle: 38, start: 15 },
      ] },
  },
  hooks: {
    onHit(f, victim, _s, key) {
      // Three Darts per combo, or he could juggle with nothing else.
      if (key === 'm2' && victim.comboMoves.filter((m) => m === f.slot * 64 + f.move).length < 3) f.cds[1] = 0;
    },
  },
  cpu: {
    preferredDist: 50,
    aggression: 0.7,
    dodgeChance: 0.4,
    favorites: [
      { move: 0, range: 40 }, { move: 1, range: 32, height: 60 }, { move: 2, range: 130 }, { move: 3, range: 60 }, { move: 4, range: 57 },
    ],
  },
  combos: [
    { name: 'Pinball', keys: 'J J J J 2 1 4', from: 0, to: 100, hits: 15 },
    { name: 'Hurricane', keys: 'J J W+J J J J J 2 1 3 4', from: 0, to: 100, hits: 23 },
  ],
  sound: 'zip',
});
