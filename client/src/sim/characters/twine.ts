import type { Hitbox } from '../types';
import { defineCharacter, hurt, reach } from './define';

// Twine: living thread. A tall puppeteer who controls space; slow on his feet and light.
// Mechanic: whoever he hit in the last two and a half seconds is on his thread, and his 2 reels them in from far away.
export default defineCharacter({
  id: 'twine',
  name: 'Twine',
  title: 'The smiling puppeteer',
  playstyle: 'Living thread. A puppeteer: anyone he hits is on his string for a while, and his 2 yanks them back from across the stage.',
  bars: { speed: 2, power: 3, weight: 2, range: 5 },
  stats: {
    weight: 0.95, runSpeed: 5.7, runAccel: 0.8, dashSpeed: 14, friction: 0.7,
    airSpeed: 4.7, airAccel: 0.42, airFriction: 0.08,
    jumpVel: 14.2, shortHopVel: 9.3, airJumpVel: 12.8,
    gravity: 0.6, maxFall: 10.5, fastFall: 15, airJumps: 2,
    width: 26, height: 70,
  },
  body: { headR: 8, neck: 5, torso: 27, upperArm: 16, foreArm: 17, thigh: 17, shin: 18, line: 3, accessory: 'tophat' },
  moves: {
    a1: { name: 'Needle', desc: 'A long, thin jab. Keep pressing for the string.', startup: 4, active: 2, recovery: 10, next: 'a2',
      hitboxes: [{ x: 32, y: 46, r: 19, dmg: 2.3, base: 42, growth: 3, angle: 20, push: 0.16 }] },
    a2: { name: 'Cross Stitch', desc: 'Second hit.', startup: 4, active: 2, recovery: 10, next: 'a3',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 32, y: 44, r: 19, dmg: 2.3, base: 42, growth: 3, angle: 20, push: 0.17 }] },
    a3: { name: 'Pulled Thread', desc: 'Pops them up, ready for any move.', startup: 4, active: 3, recovery: 18, cd: 60,
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 28, y: 50, r: 22, dmg: 4.7, base: 50, growth: 16, angle: 82 }] },
    up: { name: 'On Strings', desc: 'Takes both of you into the air.', startup: 5, active: 4, recovery: 15, cd: 90,
      hitboxes: [{ x: 26, y: 54, r: 24, dmg: 4, base: 50, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Skyhook', desc: 'Shoots a thread into the sky and swings up on it, feet first. Gets him back to the stage.', startup: 5, active: 13, recovery: 16, heavy: true, cd: 140,
      recoveryMove: true, gravity: 0.5, lunge: [{ frame: 5, vx: 2, vy: -10 }, { frame: 10, vx: 6, vy: -14 }],
      hitboxes: [{ x: 18, y: 44, r: 27, dmg: 6.8, base: 50, growth: 20, angle: 82 }] },
    m2: { name: 'Puppet Show', desc: 'Grab. Strings them up and slams them into the floor on one side, then the other. Reaches anyone on his thread, however far. Goes through blocks.', startup: 9, active: 3, recovery: 26, heavy: true, cd: 270,
      gravity: 0.3, grab: 'm2t', leash: 430, hitboxes: [reach(34, 42, 20), reach(64, 42, 18)] },
    m2t: { name: 'Puppet Show', desc: 'The show.', startup: 36, active: 2, recovery: 14, heavy: true,
      gravity: 0.08, noDrift: true, hold: [[1, 62, 8], [9, 54, 108], [15, 62, 0], [22, 20, 112], [28, -60, 0], [31, -50, 20], [37, 44, 70]],
      hitboxes: [hurt(16, 3), hurt(29, 3), { ...hurt(37, 4.6), base: 50, growth: 24, angle: 72 }] },
    m3: { name: 'Tripwire', desc: 'Throws out a web that stays in the air. Whoever touches it is flung up and on his thread. Two at most.', startup: 12, active: 1, recovery: 19, heavy: true, cd: 200,
      gravity: 0.3, projectile: { frame: 12, speed: 12, r: 22, dmg: 6, base: 56, growth: 10, angle: 82, life: 330, max: 2, web: true },
      hitboxes: [] },
    m4: { name: "Cat's Cradle", desc: 'Finisher. A net of thread criss-crosses in front of him and snaps shut; strongest at its far end.', startup: 14, active: 4, recovery: 25, heavy: true, cd: 360,
      gravity: 0.15, noDrift: true,
      hitboxes: [{ x: 108, y: 44, r: 27, dmg: 15.5, base: 36, growth: 146, angle: 38 }, { x: 68, y: 44, r: 25, dmg: 13, base: 35, growth: 126, angle: 38 }, { x: 30, y: 42, r: 21, dmg: 11, base: 34, growth: 112, angle: 38 }] },
    ult: { name: 'Curtain Call', desc: 'Ultimate. The curtain rises on a giant theatre. Huge hands string everyone up, make them dance across the stage, and cut every thread at once.', startup: 56, active: 80, recovery: 28, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 164, gravity: 0, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [
        { x: 150, y: 80, r: 320, dmg: 2, base: 66, growth: 0, angle: 85, end: 68, hits: 2, every: 6, to: [180, 150] },
        // The dance: thrown from side to side, three times.
        ...[[290, 170], [70, 170], [290, 60]].map((to, i): Hitbox => ({ x: 170, y: 110, r: 320, dmg: 2, base: 66, growth: 0, angle: 85, start: 72 + i * 15, end: 84 + i * 15, hits: 2, every: 7, to: to as [number, number] })),
        { x: 180, y: 110, r: 340, dmg: 2, base: 66, growth: 0, angle: 85, start: 118, end: 126, hits: 1, every: 9, to: [180, 130] },
        { x: 180, y: 110, r: 340, dmg: 14, base: 62, growth: 130, angle: 70, start: 132 },
      ] },
  },
  hooks: {},
  cpu: {
    preferredDist: 95,
    aggression: 0.5,
    dodgeChance: 0.3,
    favorites: [
      { move: 0, range: 50 }, { move: 1, range: 40, height: 70 }, { move: 2, range: 84 }, { move: 3, range: 190 }, { move: 4, range: 135 },
    ],
  },
  combos: [
    { name: 'Opening act', keys: 'J J J 2 4', from: 0, to: 100, hits: 7 },
    { name: 'Tangled up', keys: 'J J W+J J J J 1 3 2 4', from: 0, to: 100, hits: 12 },
  ],
  sound: 'twine',
});
