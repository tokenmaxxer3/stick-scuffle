import { defineCharacter, hurt, reach } from './define';

/** Frames the 21 Series cutscene lasts. render/cutscene.ts is cut to this length. */
export const SCENE = 1236;

// KJ: bare hands. Few hits, all of them heavy, from someone who looks bored throughout.
// Mechanic: his ultimate is a dash that has to catch somebody. If it does, nobody else moves until it is over.
export default defineCharacter({
  id: 'kj',
  name: 'KJ',
  title: 'The undefeated',
  playstyle: 'Bare fists. Slower to start than most, but every hit is heavy. His ultimate has to catch someone, and whoever it catches is gone.',
  bars: { speed: 3, power: 5, weight: 4, range: 3 },
  stats: {
    weight: 1.12, runSpeed: 6.2, runAccel: 0.9, dashSpeed: 15.5, friction: 0.72,
    airSpeed: 4.7, airAccel: 0.42, airFriction: 0.08,
    jumpVel: 14.2, shortHopVel: 9.4, airJumpVel: 13,
    gravity: 0.63, maxFall: 11.5, fastFall: 16.5, airJumps: 2,
    width: 29, height: 67,
  },
  body: { headR: 10, neck: 3, torso: 25, upperArm: 14, foreArm: 14, thigh: 16, shin: 15, line: 4.5, accessory: 'kj' },
  moves: {
    a1: { name: 'Straight', desc: 'One plain punch. Keep pressing for the string.', startup: 3, active: 2, recovery: 9, next: 'a2',
      hitboxes: [{ x: 25, y: 44, r: 16, dmg: 3.2, base: 40, growth: 3, angle: 20, push: 0.14 }] },
    a2: { name: 'Backfist', desc: 'Spins and brings the back of his other hand around.', startup: 4, active: 2, recovery: 10, next: 'a3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 26, y: 44, r: 17, dmg: 3.2, base: 40, growth: 3, angle: 20, push: 0.15 }] },
    a3: { name: 'Swift Sweep', desc: 'Drops low and takes their legs away.', startup: 4, active: 3, recovery: 10, next: 'a4',
      lunge: [{ frame: 1, vx: 3.5, vy: 0 }],
      hitboxes: [{ x: 26, y: 20, r: 20, dmg: 3.2, base: 42, growth: 3, angle: 40, push: 0.2 }] },
    a4: { name: 'Knee', desc: 'Pops them up, ready for any move.', startup: 4, active: 3, recovery: 18, cd: 60,
      lunge: [{ frame: 1, vx: 3.5, vy: 0 }],
      hitboxes: [{ x: 24, y: 44, r: 21, dmg: 6, base: 51, growth: 18, angle: 82 }] },
    up: { name: 'Skyward', desc: 'An uppercut that takes both of you into the air.', startup: 5, active: 4, recovery: 16, cd: 95,
      hitboxes: [{ x: 19, y: 52, r: 24, dmg: 4.6, base: 51, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Stoic Bomb', desc: 'Folds his arms and goes off like a bomb, straight up on a pillar of light. Gets him back to the stage.', startup: 6, active: 11, recovery: 18, heavy: true, cd: 125,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 6, vx: 3, vy: -18 }],
      hitboxes: [{ x: 0, y: 6, r: 36, dmg: 9.2, base: 52, growth: 22, angle: 84, end: 9 }, { x: 8, y: 46, r: 25, dmg: 9.2, base: 52, growth: 22, angle: 84 }] },
    m2: { name: 'Ravage', desc: 'Grab. Three blows to the body, then he drives them into the floor and it cracks. Goes through blocks.', startup: 7, active: 6, recovery: 22, heavy: true, cd: 240,
      gravity: 0.3, lunge: [{ frame: 1, vx: 9.5, vy: 0 }], grab: 'm2t', hitboxes: [reach(26, 38, 20)] },
    m2t: { name: 'Ravage', desc: 'The beating.', startup: 27, active: 2, recovery: 15, heavy: true,
      gravity: 0.08, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hold: [[1, 32, 6], [5, 32, 8], [8, 36, 12], [12, 32, 8], [15, 36, 14], [21, 22, 66], [24, 26, 60], [28, 34, 0]],
      hitboxes: [hurt(6, 1.8), hurt(10, 1.8), hurt(14, 1.8), { ...hurt(28, 8.5), base: 52, growth: 32, angle: 70 }] },
    m3: { name: 'Five Seasons', desc: 'More fists than anyone can count, each bigger than a man, all straight ahead.', startup: 11, active: 21, recovery: 19, heavy: true, cd: 330,
      gravity: 0.1, noDrift: true,
      hitboxes: [
        { x: 70, y: 40, r: 48, dmg: 2, base: 42, growth: 0, angle: 30, end: 28, hits: 5, every: 4, push: 0.1 },
        { x: 78, y: 42, r: 52, dmg: 6.5, base: 50, growth: 30, angle: 52, start: 31 },
      ] },
    m4: { name: '20 Series', desc: 'Finisher. One punch, thrown with his whole body. The air in front of his fist hits as hard as the fist.', startup: 15, active: 4, recovery: 30, heavy: true, cd: 400,
      gravity: 0.12, noDrift: true, lunge: [{ frame: 14, vx: 9, vy: 0 }, { frame: 19, vx: 2, vy: 0 }],
      hitboxes: [{ x: 48, y: 42, r: 32, dmg: 17, base: 37, growth: 165, angle: 34 }, { x: 98, y: 42, r: 26, dmg: 13, base: 35, growth: 138, angle: 34 }] },
    ult: { name: 'Unlimited Flex Works', desc: 'Ultimate. The 21 Series. A dash that grabs the first person in its way. If it misses, that was it. If it catches someone, no one can help them any more, whatever their %.', startup: 52, active: 17, recovery: 30, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 72, gravity: 0, noDrift: true, grab: 'ult2',
      lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 52, vx: 29, vy: 0 }, { frame: 69, vx: 7, vy: 0 }],
      hitboxes: [reach(22, 38, 27)] },
    ult2: { name: 'Unlimited Flex Works', desc: 'The last punch they will see.', startup: SCENE, active: 3, recovery: 40, heavy: true,
      ult: true, cutscene: SCENE, invulnFrom: 1, invulnTo: SCENE + 43, gravity: 0, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hold: [[1, 34, 6], [SCENE - 20, 52, 12]],
      // Out from anywhere on any stage at 0%, and nothing takes away from it: see ultimates.test.ts.
      hitboxes: [{ ...hurt(SCENE + 1, 100), base: 460, growth: 0, angle: 20 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 60,
    aggression: 0.55,
    dodgeChance: 0.26,
    favorites: [
      { move: 0, range: 46 }, { move: 1, range: 36, height: 75 }, { move: 2, range: 100 }, { move: 3, range: 112 }, { move: 4, range: 116 },
    ],
  },
  combos: [
    { name: 'Bored already', keys: 'J J J J 2 4', from: 0, to: 100, hits: 9 },
    { name: 'All the seasons', keys: 'J J W+J J J J J 1 3 2 4', from: 0, to: 100, hits: 18 },
  ],
  sound: 'kj',
});
