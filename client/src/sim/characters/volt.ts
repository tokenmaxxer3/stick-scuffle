import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Volt: zoner. Average speed, light-ish, weak up close.
// Mechanics: move 4 fires an energy ball (two on screen at most); move 2 teleports.
export default defineCharacter({
  id: 'volt',
  name: 'Volt',
  playstyle: 'Zoner. Keeps you away with energy balls and long reach; weak up close.',
  bars: { speed: 3, power: 2, weight: 2, range: 5 },
  stats: {
    weight: 0.9, runSpeed: 5.8, runAccel: 0.8, friction: 0.7,
    airSpeed: 4.8, airAccel: 0.42, airFriction: 0.08,
    jumpVel: 14.0, shortHopVel: 9.2, airJumpVel: 12.6,
    gravity: 0.6, maxFall: 10.5, fastFall: 15, airJumps: 2,
    width: 26, height: 62,
  },
  body: { headR: 9, neck: 4, torso: 23, upperArm: 13, foreArm: 14, thigh: 15, shin: 15, line: 4, accessory: 'antenna' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    m1: { name: 'Spark Tap', desc: 'Weak jab. Keep pressing 1 for the string.', startup: 4, active: 2, recovery: 10, pose: 'jab', next: 'm1b',
      hitboxes: [{ x: 22, y: 40, r: 14, dmg: 2, base: 42, growth: 3, angle: 20, push: 0.17 }] },
    m1b: { name: 'Spark Tap 2', desc: 'Second tap.', startup: 4, active: 2, recovery: 10, pose: 'jab2', next: 'm1c',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 22, y: 40, r: 14, dmg: 2, base: 42, growth: 3, angle: 20, push: 0.18 }] },
    m1c: { name: 'Static Pop', desc: 'Pops them up, ready for any other move.', startup: 4, active: 3, recovery: 18, cd: 60, pose: 'uppercut',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 20, y: 48, r: 17, dmg: 4, base: 50, growth: 16, angle: 80 }] },
    m2: { name: 'Blink', desc: 'Shocks everyone close, then teleports up (hold a direction to go diagonally). Gets him back to the stage.', startup: 5, active: 3, recovery: 20, pose: 'guard', heavy: true, cd: 150,
      recoveryMove: true, gravity: 0.15, noDrift: true, invulnFrom: 8, invulnTo: 12, teleport: { frame: 9, dist: 150 },
      hitboxes: [{ x: 4, y: 34, r: 30, dmg: 5, base: 48, growth: 20, angle: 84 }] },
    m3: { name: 'Arc Lash', desc: 'Electric lash with the longest reach.', startup: 7, active: 4, recovery: 15, pose: 'bigpunch', cd: 100,
      gravity: 0.4, hitboxes: [{ x: 48, y: 36, r: 16, dmg: 7, base: 46, growth: 26, angle: 58 }, { x: 24, y: 36, r: 15, dmg: 5, base: 46, growth: 24, angle: 58 }] },
    m4: { name: 'Volt Ball', desc: 'Fires an energy ball. Two at most.', startup: 11, active: 1, recovery: 22, pose: 'shoot', heavy: true, cd: 78,
      gravity: 0.4, projectile: { frame: 11, speed: 7.5, r: 12, dmg: 6, base: 42, growth: 40, angle: 48, life: 110, max: 2 },
      hitboxes: [] },
    m5: { name: 'Coil Burst', desc: 'Finisher. A blast well in front of him; strongest at the tip.', startup: 11, active: 4, recovery: 24, pose: 'swing', heavy: true, cd: 360,
      gravity: 0.4, hitboxes: [{ x: 52, y: 40, r: 20, dmg: 13, base: 36, growth: 132, angle: 38 }, { x: 28, y: 40, r: 17, dmg: 10, base: 34, growth: 113, angle: 38 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 220,
    aggression: 0.45,
    dodgeChance: 0.3,
    shoots: true,
    favorites: [
      { move: 1, range: 38 }, { move: 2, range: 36, height: 60 }, { move: 3, range: 66 }, { move: 4, range: 400 }, { move: 5, range: 74 },
    ],
  },
  combos: [
    { name: 'Short circuit', keys: [1, 1, 1, 3, 5], from: 0, to: 100, hits: 5 },
    { name: 'Overload', keys: [1, 1, 1, 2, 4, 3, 5], from: 0, to: 100, hits: 7 },
  ],
  sound: 'volt',
});
