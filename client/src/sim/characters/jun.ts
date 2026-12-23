import { cutscene, defineCharacter, hurt, reach } from './define';

/** Frames the No More Games cutscene lasts. render/scenes/jun.ts and his score are cut to this length. */
export const SCENE = 1032;

// Jun: open hands, one dagger, and more of himself than there should be. Quick, close and precise.
// Mechanics: move 1 goes to wherever his dagger flies, twice; move 3 is copies of him that attack from every side at once.
export default defineCharacter({
  id: 'jun',
  name: 'Jun',
  title: 'The last wolf',
  playstyle: 'Open hands, a dagger and his own clones. Attacks from every side at once, but has to be close enough to touch for the finisher.',
  bars: { speed: 4, power: 4, weight: 3, range: 2 },
  stats: {
    weight: 1.01, runSpeed: 7.1, runAccel: 1.05, dashSpeed: 16.6, friction: 0.74,
    airSpeed: 5, airAccel: 0.48, airFriction: 0.09,
    jumpVel: 14.4, shortHopVel: 9.5, airJumpVel: 12.8,
    gravity: 0.64, maxFall: 11.7, fastFall: 16.7, airJumps: 2,
    width: 27, height: 64,
  },
  body: { headR: 9.5, neck: 3, torso: 24, upperArm: 13.5, foreArm: 13.5, thigh: 16, shin: 15, line: 4, accessory: 'jun' },
  moves: {
    a1: { name: 'Open Palm', desc: 'The heel of his hand, straight to the chest. Keep pressing for the string.', startup: 3, active: 2, recovery: 8, next: 'a2',
      hitboxes: [{ x: 25, y: 42, r: 16, dmg: 2.6, base: 39, growth: 3, angle: 20, push: 0.14 }] },
    a2: { name: 'Elbow', desc: 'Steps in behind it.', startup: 3, active: 2, recovery: 9, next: 'a3',
      lunge: [{ frame: 1, vx: 3.2, vy: 0 }],
      hitboxes: [{ x: 24, y: 44, r: 17, dmg: 2.6, base: 39, growth: 3, angle: 20, push: 0.15 }] },
    a3: { name: 'Wolf Claw', desc: 'Three swipes, three lines each.', startup: 3, active: 8, recovery: 8, next: 'a4',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 28, y: 42, r: 19, dmg: 1.4, base: 39, growth: 2, angle: 20, end: 10, hits: 3, every: 3 }] },
    a4: { name: 'Heaven Kick', desc: 'Drops onto one hand and kicks straight up. Pops them up, ready for any move.', startup: 4, active: 3, recovery: 17, cd: 60,
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 25, y: 46, r: 21, dmg: 5, base: 50, growth: 17, angle: 83 }] },
    up: { name: 'Jawbreaker', desc: 'An uppercut that shows everyone their skull. Takes both of you into the air.', startup: 4, active: 4, recovery: 15, cd: 90,
      hitboxes: [{ x: 20, y: 52, r: 23, dmg: 4, base: 50, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Follow the Knife', desc: 'Throws his dagger and is there to catch it, twice, cutting around him each time. Goes up; hold a direction to go diagonally. Gets him back to the stage.', startup: 5, active: 12, recovery: 17, heavy: true, cd: 140,
      recoveryMove: true, gravity: 0.12, noDrift: true, teleport: { at: [8, 13], dist: 90 },
      hitboxes: [
        { x: 12, y: 44, r: 29, dmg: 7, base: 57, growth: 16, angle: 84, end: 7 },
        { x: 4, y: 38, r: 34, dmg: 7, base: 57, growth: 16, angle: 84, start: 9, end: 11 },
        { x: 4, y: 38, r: 36, dmg: 7, base: 57, growth: 16, angle: 84, start: 14 },
      ] },
    m2: { name: 'Lights Out', desc: 'Grab. Draws the dagger and the world goes black. Thin white lines go through them, he is behind them, and the blade is back in its sheath. Goes through blocks.', startup: 6, active: 6, recovery: 21, heavy: true, cd: 235,
      gravity: 0.3, lunge: [{ frame: 1, vx: 9.2, vy: 0 }], grab: 'm2t', hitboxes: [reach(25, 38, 19)] },
    m2t: { name: 'Lights Out', desc: 'The dark.', startup: 32, active: 2, recovery: 14, heavy: true,
      gravity: 0.08, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }], teleport: { at: [28], dist: 0, behind: true },
      hold: [[1, 30, 6], [7, 56, 24], [33, 56, 28]],
      hitboxes: [hurt(11, 1.4), hurt(15, 1.4), hurt(19, 1.4), hurt(23, 1.4), { ...hurt(33, 7), base: 50, growth: 30, angle: 64 }] },
    m3: { name: 'Pack of One', desc: 'One hand seal, a burst of black smoke, and five of him. They appear all around whoever is near and rush in one after another, the last from the sky.', startup: 8, active: 17, recovery: 18, heavy: true, cd: 300,
      gravity: 0.1, noDrift: true,
      projectile: { frame: 8, speed: 16, r: 19, dmg: 2.3, base: 32, growth: 8, angle: 72, life: 0, max: 5, clones: 112, volley: [[8, 180], [12, 0], [16, 140], [20, 40], [24, 90]] },
      hitboxes: [] },
    m4: { name: 'One Inch', desc: 'Finisher. His fist is already touching them. It moves one inch.', startup: 13, active: 3, recovery: 27, heavy: true, cd: 350,
      gravity: 0.12, noDrift: true, lunge: [{ frame: 1, vx: 5, vy: 0 }, { frame: 8, vx: 0, vy: 0 }],
      hitboxes: [{ x: 32, y: 40, r: 27, dmg: 17, base: 38, growth: 168, angle: 32 }] },
    ult: { name: 'No More Games', desc: 'Ultimate. Runs low with the whole pack around him and grabs the first person in his way. If he misses, that was it. If he catches someone, they do not get up again, whatever their %.', startup: 52, active: 17, recovery: 30, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 72, gravity: 0, noDrift: true, grab: 'ult2',
      lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 52, vx: 28, vy: 0 }, { frame: 69, vx: 7, vy: 0 }],
      hitboxes: [reach(22, 38, 27)] },
    // As final as KJ's: see ultimates.test.ts.
    ult2: cutscene('No More Games', 'Both hands, and everything he has.', 50, SCENE, { dmg: 100, base: 460, growth: 0, angle: 20 }),
  },
  mark: { name: 'Pressure Points', desc: 'Every move but the finisher presses a point that goes numb. One Inch wakes them all up.', dmg: 1.8, kb: 0.05 },
  hooks: {},
  cpu: {
    ult: 420,
    preferredDist: 55,
    aggression: 0.62,
    dodgeChance: 0.35,
    favorites: [
      { move: 0, range: 42 }, { move: 1, range: 34, height: 75 }, { move: 2, range: 95 }, { move: 3, range: 210 }, { move: 4, range: 52 },
    ],
  },
  combos: [
    { name: 'Surrounded', keys: 'J J J J 3 4', from: 0, to: 100, hits: 12 },
    { name: 'Every bone', keys: 'J J W+J J J J J 1 3 2 4', from: 0, to: 100, hits: 21 },
  ],
  sound: 'jun',
});
