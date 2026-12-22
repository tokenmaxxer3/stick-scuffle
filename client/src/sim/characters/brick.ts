import type { Hitbox } from '../types';
import { defineCharacter, hurt, reach } from './define';

/** Three rocks to one side, each a moment after the last. The nearest one hits hardest. */
const quake = (side: number): Hitbox[] => [[30, 12.2, 30], [74, 9, 26], [114, 7, 24]].map(([x, dmg, r], i) => (
  { x: x * side, y: 22, r, dmg, base: 50, growth: 42, angle: side > 0 ? 68 : 112, start: 12 + i * 3, end: 14 + i * 3 }));

// Brick: stone and gravity. Heavyweight: slow, one air jump, huge knockback, short combos.
// Mechanic: armor while winding up 2, 3 and 4 (weaker on 2). Hits under 8% still deal damage but don't stop him.
export default defineCharacter({
  id: 'brick',
  name: 'Brick',
  title: 'The falling mountain',
  playstyle: 'Stone and gravity. A heavyweight: slow, but KOs early. Weak hits do not stop his 2, 3 and 4.',
  bars: { speed: 1, power: 5, weight: 5, range: 4 },
  stats: {
    weight: 1.34, runSpeed: 5.5, runAccel: 0.65, dashSpeed: 13, friction: 0.8,
    airSpeed: 4.0, airAccel: 0.35, airFriction: 0.06,
    jumpVel: 13.8, shortHopVel: 9.0, airJumpVel: 14.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 1,
    width: 36, height: 70,
  },
  body: { headR: 11, neck: 3, torso: 28, upperArm: 15, foreArm: 15, thigh: 16, shin: 16, line: 6, accessory: 'helmet' },
  moves: {
    a1: { name: 'Hammer Fist', desc: 'Heavy jab. Keep pressing for the string.', startup: 5, active: 3, recovery: 14, next: 'a2',
      hitboxes: [{ x: 27, y: 46, r: 19, dmg: 4, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    a2: { name: 'Headbutt', desc: 'Second hit.', startup: 5, active: 3, recovery: 14, next: 'a3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 27, y: 46, r: 19, dmg: 4, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    a3: { name: 'Stone Pop', desc: 'Stomps, and a rock pops them up, ready for any move.', startup: 5, active: 4, recovery: 20, cd: 60,
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 21, y: 56, r: 21, dmg: 7.8, base: 54, growth: 18, angle: 82 }] },
    up: { name: 'Heave', desc: 'Takes both of you into the air.', startup: 6, active: 4, recovery: 18, cd: 100,
      hitboxes: [{ x: 20, y: 54, r: 26, dmg: 6.4, base: 54, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Pillar', desc: 'A stone pillar bursts out of the ground and shoots him up. Gets him back to the stage.', startup: 6, active: 10, recovery: 20, heavy: true, cd: 150,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 6, vx: 4.5, vy: -21 }],
      hitboxes: [{ x: 17, y: 52, r: 26, dmg: 8.9, base: 54, growth: 24, angle: 84 }, { x: 8, y: 0, r: 30, dmg: 8.9, base: 54, growth: 24, angle: 84, end: 9 }] }, // the second one is the pillar
    m2: { name: 'Gravity Grip', desc: 'Grab from afar. Lifts them off their feet without touching them and slams them into the floor. Goes through blocks.', startup: 13, active: 5, recovery: 28, heavy: true, armor: 5, cd: 270,
      gravity: 0.3, grab: 'm2t', hitboxes: [reach(46, 42, 24), reach(88, 42, 24), reach(126, 42, 20)] },
    m2t: { name: 'Gravity Grip', desc: 'The slam.', startup: 22, active: 3, recovery: 18, heavy: true,
      gravity: 0.1, noDrift: true, hold: [[1, 66, 6], [9, 66, 80], [17, 66, 88], [22, 62, 0]],
      hitboxes: [{ ...hurt(23, 11.7), base: 54, growth: 34, angle: 74 }] },
    m3: { name: 'Quake', desc: 'Armored. Smashes the ground, and rocks burst out on both sides, farther and farther out. In the air he drops first.', startup: 11, active: 9, recovery: 24, heavy: true, armor: 6, cd: 430,
      lunge: [{ frame: 11, vx: 0, vy: 9 }], hitboxes: [...quake(1), ...quake(-1)] },
    m4: { name: 'Meteor', desc: 'Armored finisher. Calls down a meteor right in front of him. The hardest hit in the game.', startup: 16, active: 5, recovery: 30, heavy: true, armor: 6, cd: 420,
      gravity: 0.15, noDrift: true, hitboxes: [{ x: 58, y: 34, r: 38, dmg: 19, base: 38, growth: 156, angle: 36 }] },
    ult: { name: 'Colossus', desc: 'Ultimate. A stone giant rises behind the stage. Its pull lifts everyone near into its reach, then it claps, punches and brings both fists down.', startup: 56, active: 78, recovery: 30, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 164, gravity: 0, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [
        { x: 140, y: 90, r: 330, dmg: 1.2, base: 66, growth: 0, angle: 85, end: 84, hits: 5, every: 6, to: [170, 130] },
        { x: 170, y: 120, r: 190, dmg: 8, base: 66, growth: 0, angle: 85, start: 90, end: 92, hits: 1, every: 9, to: [170, 130] },
        { x: 170, y: 120, r: 190, dmg: 8, base: 66, growth: 0, angle: 85, start: 106, end: 108, hits: 1, every: 9, to: [170, 90] },
        { x: 170, y: 90, r: 240, dmg: 15, base: 64, growth: 132, angle: 72, start: 128 },
      ] },
  },
  hooks: {},
  cpu: {
    preferredDist: 70,
    aggression: 0.45,
    dodgeChance: 0.2,
    favorites: [
      { move: 0, range: 50 }, { move: 1, range: 40, height: 80 }, { move: 2, range: 125 }, { move: 3, range: 100 }, { move: 4, range: 80 },
    ],
  },
  combos: [
    { name: 'Demolition', keys: 'J J J 4', from: 0, to: 100, hits: 4 },
    { name: 'Rocket ride', keys: 'J J W+J J J J 2 1 3 4', from: 0, to: 100, hits: 10 },
  ],
  sound: 'brick',
});
