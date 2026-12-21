import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Zip: speedster. Light, three air jumps, fast multi-hits with low damage, the longest combos.
// Mechanic: move 3 is ready again as soon as it hits (up to three in a combo).
export default defineCharacter({
  id: 'zip',
  name: 'Zip',
  playstyle: 'Speedster. The longest combos, but light. His 3 is ready again whenever it hits.',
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
    m1: { name: 'Flurry', desc: 'Very fast jab. Keep pressing 1 for the string.', startup: 2, active: 2, recovery: 7, pose: 'jab', next: 'm1b',
      hitboxes: [{ x: 24, y: 38, r: 14, dmg: 1.8, base: 38, growth: 2, angle: 20, push: 0.14 }] },
    m1b: { name: 'Flurry 2', desc: 'Second jab.', startup: 2, active: 2, recovery: 8, pose: 'jab2', next: 'm1c',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 26, y: 36, r: 14, dmg: 1.8, base: 38, growth: 2, angle: 20, push: 0.15 }] },
    m1c: { name: 'Blur', desc: 'Three rapid jabs.', startup: 2, active: 8, recovery: 8, pose: 'jab', next: 'm1d',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 26, y: 38, r: 15, dmg: 1.2, base: 38, growth: 2, angle: 20, end: 9, hits: 3, every: 3 }] },
    m1d: { name: 'Rising Flip', desc: 'Pops them up, ready for any other move.', startup: 3, active: 3, recovery: 16, cd: 60, pose: 'upkick',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 18, y: 44, r: 16, dmg: 4.5, base: 48, growth: 16, angle: 84 }] },
    m2: { name: 'Updraft', desc: 'Spins upward, hitting several times. Gets him back to the stage.', startup: 3, active: 12, recovery: 14, pose: 'rising', heavy: true, cd: 100,
      recoveryMove: true, gravity: 0.5, lunge: [{ frame: 3, vx: 3, vy: -14.5 }],
      hitboxes: [
        { x: 10, y: 44, r: 21, dmg: 1.8, base: 20, growth: 0, angle: 88, end: 11, hits: 3, every: 3 },
        { x: 10, y: 48, r: 24, dmg: 4.5, base: 48, growth: 18, angle: 84, start: 12 },
      ] },
    m3: { name: 'Dart', desc: 'Lunge that slips through projectiles. Ready again as soon as it hits, up to three times in a combo.', startup: 4, active: 6, recovery: 18, pose: 'dart', cd: 150,
      shotProof: { from: 1, to: 10 }, gravity: 0.2, lunge: [{ frame: 1, vx: 10, vy: 0 }],
      hitboxes: [{ x: 20, y: 34, r: 17, dmg: 5.5, base: 46, growth: 14, angle: 66 }] },
    m4: { name: 'Tornado', desc: 'Spinning kicks all around him, then a launch.', startup: 6, active: 14, recovery: 12, pose: 'spin', heavy: true, cd: 240,
      gravity: 0.25, hitboxes: [
        { x: 0, y: 30, r: 27, dmg: 1.8, base: 20, growth: 0, angle: 80, end: 16, hits: 4, every: 3 },
        { x: 0, y: 30, r: 29, dmg: 5.5, base: 46, growth: 34, angle: 68, start: 17 },
      ] },
    m5: { name: 'Drill Kick', desc: 'Finisher. Drills through them, then sends them flying.', startup: 6, active: 10, recovery: 18, pose: 'sidekick', heavy: true, cd: 300,
      gravity: 0.2, lunge: [{ frame: 6, vx: 6, vy: 0 }],
      hitboxes: [
        { x: 28, y: 32, r: 18, dmg: 1.8, base: 20, growth: 0, angle: 30, end: 13, hits: 3, every: 3 },
        { x: 30, y: 32, r: 21, dmg: 9, base: 38, growth: 136, angle: 38, start: 15 },
      ] },
  },
  hooks: {
    onHit(f, victim, _s, key) {
      // Three Darts per combo, or he could juggle with nothing else.
      if (key === 'm3' && victim.comboMoves.filter((m) => m === f.slot * 64 + f.move).length < 3) f.cds[2] = 0;
    },
  },
  cpu: {
    preferredDist: 50,
    aggression: 0.7,
    dodgeChance: 0.4,
    favorites: [
      { move: 1, range: 38 }, { move: 2, range: 32, height: 60 }, { move: 3, range: 130 }, { move: 4, range: 38 }, { move: 5, range: 55 },
    ],
  },
  combos: [
    { name: 'Pinball', keys: [1, 1, 1, 1, 3, 2, 5], from: 0, to: 100, hits: 15 },
    { name: 'Hurricane', keys: [1, 1, 1, 1, 2, 4, 3, 5], from: 0, to: 100, hits: 20 },
  ],
  sound: 'zip',
});
