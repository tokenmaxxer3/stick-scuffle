import type { Hitbox } from '../types';
import { cutscene, defineCharacter, hurt, reach } from './define';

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
    weight: 1.4, runSpeed: 5.8, runAccel: 0.65, dashSpeed: 13, friction: 0.8,
    airSpeed: 4.0, airAccel: 0.35, airFriction: 0.06,
    jumpVel: 13.8, shortHopVel: 9.0, airJumpVel: 14.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 1,
    width: 36, height: 70,
  },
  body: { headR: 11, neck: 3, torso: 28, upperArm: 15, foreArm: 15, thigh: 16, shin: 16, line: 6, accessory: 'helmet' },
  moves: {
    a1: { name: 'Hammer Fist', desc: 'Heavy jab. Keep pressing for the string.', startup: 4, active: 3, recovery: 12, next: 'a2',
      hitboxes: [{ x: 27, y: 46, r: 19, dmg: 4, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    a2: { name: 'Headbutt', desc: 'Second hit.', startup: 4, active: 3, recovery: 13, next: 'a3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 27, y: 46, r: 19, dmg: 4, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    a3: { name: 'Stone Pop', desc: 'Stomps, and a rock pops them up.', startup: 5, active: 4, recovery: 20, cd: 60,
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 21, y: 56, r: 21, dmg: 8.4, base: 54, growth: 18, angle: 82 }] },
    up: { name: 'Heave', desc: 'Takes both of you into the air.', startup: 6, active: 4, recovery: 18, cd: 100,
      hitboxes: [{ x: 20, y: 54, r: 26, dmg: 6.4, base: 54, growth: 8, angle: 86, pull: true }] },
    low: { name: 'Tremor', desc: 'One stamp, and the floor jumps up under them. Weak hits do not stop him.', startup: 9, active: 5, recovery: 16, cd: 60, armor: 5,
      hitboxes: [{ x: 24, y: 8, r: 21, dmg: 7, base: 54, growth: 10, angle: 80 }, { x: 58, y: 8, r: 19, dmg: 6, base: 54, growth: 10, angle: 80 }] },
    rush: { name: 'Avalanche', desc: 'Out of a dash: his shoulder, with all of him behind it. Weak hits do not stop him.', startup: 7, active: 12, recovery: 20, cd: 50, armor: 7,
      lunge: [{ frame: 1, vx: 12.5, vy: 0 }, { frame: 8, vx: 11, vy: 0 }],
      hitboxes: [{ x: 22, y: 42, r: 25, dmg: 9, base: 54, growth: 32, angle: 44 }] },
    air: { name: 'Double Hammer', desc: 'Both fists, from over his head.', startup: 8, active: 5, recovery: 15,
      hitboxes: [{ x: 24, y: 34, r: 27, dmg: 8, base: 52, growth: 18, angle: 288 }] },
    dive: { name: 'Landslide', desc: 'Curls up and drops like a boulder.', startup: 11, active: 26, recovery: 22, cd: 70, armor: 6,
      noDrift: true, lunge: [{ frame: 1, vx: 0, vy: -4 }, { frame: 11, vx: 2, vy: 20 }],
      hitboxes: [{ x: 0, y: 14, r: 32, dmg: 10, base: 56, growth: 22, angle: 78 }] },
    m1: { name: 'Pillar', desc: 'A stone pillar bursts out of the ground and shoots him up. Gets him back to the stage.', startup: 6, active: 10, recovery: 20, heavy: true, armor: 5, cd: 150,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 6, vx: 4.5, vy: -21 }],
      hitboxes: [{ x: 17, y: 52, r: 26, dmg: 8.9, base: 54, growth: 24, angle: 84 }, { x: 8, y: 0, r: 30, dmg: 8.9, base: 54, growth: 24, angle: 84, end: 9 }] }, // the second one is the pillar
    m2: { name: 'Gravity Grip', desc: 'Grab from afar. Lifts them off their feet without touching them and slams them into the floor. Goes through blocks.', startup: 13, active: 5, recovery: 28, heavy: true, armor: 6, cd: 240,
      gravity: 0.3, grab: 'm2t', hitboxes: [reach(46, 42, 24), reach(88, 42, 24), reach(126, 42, 20)] },
    m2t: { name: 'Gravity Grip', desc: 'The slam.', startup: 22, active: 3, recovery: 18, heavy: true,
      gravity: 0.1, noDrift: true, hold: [[1, 66, 6], [9, 66, 80], [17, 66, 88], [22, 62, 0]],
      hitboxes: [{ ...hurt(23, 11.7), base: 54, growth: 34, angle: 74 }] },
    m3: { name: 'Quake', desc: 'Armored. Smashes the ground, and rocks burst out on both sides, farther and farther out. In the air he drops first.', startup: 11, active: 9, recovery: 24, heavy: true, armor: 6, cd: 430,
      lunge: [{ frame: 11, vx: 0, vy: 9 }], hitboxes: [...quake(1), ...quake(-1)] },
    m4: { name: 'Meteor', desc: 'Armored finisher. Calls down a meteor right in front of him. The hardest hit in the game.', startup: 16, active: 5, recovery: 30, heavy: true, armor: 6, cd: 380,
      gravity: 0.15, noDrift: true, hitboxes: [{ x: 58, y: 34, r: 38, dmg: 19, base: 38, growth: 170, angle: 36 }] },
    ult: { name: 'Colossus', desc: 'Ultimate. Everything close to him, in front and behind, loses its weight and falls toward him. Whoever he gets hold of finds out how big a mountain is.', startup: 52, active: 14, recovery: 32, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 80, gravity: 0, noDrift: true, grab: 'ult2',
      lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [reach(16, 62, 185)] },
    ult2: cutscene('Colossus', 'The mountain gets up.', 54, 1116, { base: 52, growth: 124, angle: 62 }),
  },
  flow: 1,
  links: { J: 'JWS24', W: 'X2', S: 'W14', X: 'S2', D: '2', 1: 'X4', 2: 'S4', 3: '14' },
  mark: { name: 'Weight', desc: 'Every move but the finisher makes them heavier, so they fall faster. Meteor lands harder on them.', dmg: 2.2, kb: 0.06, weight: 0.08 },
  hooks: {},
  cpu: {
    ult: 185,
    preferredDist: 70,
    aggression: 0.45,
    dodgeChance: 0.2,
    favorites: [
      { move: 0, range: 50 }, { move: 1, range: 40, height: 80 }, { move: 2, range: 125 }, { move: 3, range: 100 }, { move: 4, range: 80 },
    ],
  },
  combos: [
    { name: 'Demolition', keys: 'J J J 4', from: 0, to: 100, hits: 4 },
    { name: 'Ground up', keys: 'S+J 1 4', from: 0, to: 100, hits: 3 },
    { name: 'Rockfall', keys: 'J W+J S+J 2 4', from: 0, to: 100, hits: 5 },
  ],
  ezCombos: [
    { name: 'Demolition', keys: 'J J J 4', from: 0, to: 100, hits: 4 },
    { name: 'Rocket ride', keys: 'J J W+J J J J 2 1 3 4', from: 0, to: 100, hits: 10 },
  ],
  sound: 'brick',
});
