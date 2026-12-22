import { defineCharacter, hurt, reach } from './define';
import type { Hitbox } from '../types';

// Volt: lightning. Zoner: average speed, light-ish, weak up close.
// Mechanics: move 3 fires an energy ball (two on screen at most); move 1 teleports.
export default defineCharacter({
  id: 'volt',
  name: 'Volt',
  title: 'The living storm',
  playstyle: 'Lightning. Keeps you away with energy balls and long reach; weak up close.',
  bars: { speed: 3, power: 2, weight: 3, range: 5 },
  stats: {
    weight: 1.0, runSpeed: 6.2, runAccel: 0.8, dashSpeed: 14.5, friction: 0.7,
    airSpeed: 4.8, airAccel: 0.42, airFriction: 0.08,
    jumpVel: 14.0, shortHopVel: 9.2, airJumpVel: 12.6,
    gravity: 0.6, maxFall: 10.5, fastFall: 15, airJumps: 2,
    width: 26, height: 62,
  },
  body: { headR: 9, neck: 4, torso: 23, upperArm: 13, foreArm: 14, thigh: 15, shin: 15, line: 4, accessory: 'antenna' },
  moves: {
    a1: { name: 'Spark Tap', desc: 'Weak jab. Keep pressing for the string.', startup: 4, active: 2, recovery: 10, next: 'a2',
      hitboxes: [{ x: 23, y: 40, r: 16, dmg: 2.4, base: 42, growth: 3, angle: 20, push: 0.17 }] },
    a2: { name: 'Spark Kick', desc: 'Second hit.', startup: 4, active: 2, recovery: 10, next: 'a3',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 23, y: 40, r: 16, dmg: 2.4, base: 42, growth: 3, angle: 20, push: 0.18 }] },
    a3: { name: 'Static Pop', desc: 'Pops them up, ready for any move.', startup: 4, active: 3, recovery: 18, cd: 60,
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 21, y: 48, r: 19, dmg: 4.8, base: 50, growth: 16, angle: 80 }] },
    up: { name: 'Static Lift', desc: 'Takes both of you into the air.', startup: 5, active: 4, recovery: 15, cd: 90,
      hitboxes: [{ x: 24, y: 50, r: 23, dmg: 4.2, base: 50, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Blink', desc: 'Shocks everyone close, then teleports up (hold a direction to go diagonally). Gets him back to the stage.', startup: 5, active: 3, recovery: 20, heavy: true, cd: 150,
      recoveryMove: true, gravity: 0.15, noDrift: true, invulnFrom: 8, invulnTo: 12, teleport: { at: [9], dist: 150 },
      hitboxes: [{ x: 4, y: 34, r: 33, dmg: 6, base: 48, growth: 20, angle: 84 }] },
    m2: { name: 'Live Wire', desc: 'Grab. A long electric lash that catches them, reels them in and shocks them. Goes through blocks.', startup: 8, active: 4, recovery: 24, heavy: true, cd: 210,
      gravity: 0.3, grab: 'm2t', hitboxes: [reach(60, 36, 19), reach(30, 36, 17)] },
    m2t: { name: 'Live Wire', desc: 'The shock.', startup: 20, active: 2, recovery: 14, heavy: true,
      gravity: 0.1, noDrift: true, hold: [[1, 62, 2], [9, 28, 6], [21, 28, 8]],
      hitboxes: [hurt(10, 1.8), hurt(14, 1.8), hurt(18, 1.8), { ...hurt(21, 4.8), base: 48, growth: 24, angle: 66 }] },
    m3: { name: 'Volt Ball', desc: 'Fires an energy ball. Two at most.', startup: 11, active: 1, recovery: 22, heavy: true, cd: 66,
      gravity: 0.4, projectile: { frame: 11, speed: 7.5, r: 13, dmg: 6.6, base: 42, growth: 30, angle: 48, life: 110, max: 2 },
      hitboxes: [] },
    m4: { name: 'Thunderbolt', desc: 'Finisher. Lightning strikes a step in front of him and hits everything below it; weaker right next to him.', startup: 12, active: 4, recovery: 24, heavy: true, cd: 360,
      gravity: 0.15, noDrift: true,
      hitboxes: [...[40, 84, 128, 172].map((y) => ({ x: 56, y, r: 24, dmg: 15.5, base: 36, growth: 145, angle: 38 })), { x: 28, y: 40, r: 19, dmg: 12, base: 34, growth: 126, angle: 38 }] },
    ult: { name: 'Storm Dragon', desc: 'Ultimate. Calls a dragon of lightning out of the sky. It rushes across the stage, coils around everyone it caught and strikes through the coil from above.', startup: 56, active: 76, recovery: 28, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 160, gravity: 0, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [
        ...[-90, 60, 210, 360].map((x, i): Hitbox => ({ x, y: 60, r: 115, dmg: 2.4, base: 66, growth: 0, angle: 80, start: 57 + i * 4, end: 60 + i * 4, hits: 1, every: 9, to: [210, 90] })),
        { x: 210, y: 130, r: 230, dmg: 2.2, base: 66, growth: 0, angle: 80, start: 74, end: 116, hits: 8, every: 6, to: [210, 130] },
        { x: 210, y: 90, r: 235, dmg: 14, base: 58, growth: 120, angle: 75, start: 126 },
      ] },
  },
  hooks: {},
  cpu: {
    preferredDist: 220,
    aggression: 0.45,
    dodgeChance: 0.3,
    shoots: true,
    favorites: [
      { move: 0, range: 40 }, { move: 1, range: 36 }, { move: 2, range: 78 }, { move: 3, range: 400 }, { move: 4, range: 76 },
    ],
  },
  combos: [
    { name: 'Short circuit', keys: 'J J J 2 4', from: 0, to: 100, hits: 8 },
    { name: 'Overload', keys: 'J J W+J J J J 1 3 2 4', from: 0, to: 100, hits: 13 },
  ],
  sound: 'volt',
});
