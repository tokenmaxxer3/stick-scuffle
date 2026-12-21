import { defineCharacter, hurt, reach } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Brick: heavyweight. Slow, one air jump, huge knockback, short combos.
// Mechanic: armor while winding up 2, 3 and 4 (weaker on 2). Hits under 8% still deal damage but don't stop him.
export default defineCharacter({
  id: 'brick',
  name: 'Brick',
  playstyle: 'Heavyweight. Slow but KOs early. Weak hits do not stop his 2, 3 and 4.',
  bars: { speed: 1, power: 5, weight: 5, range: 3 },
  stats: {
    weight: 1.3, runSpeed: 5.5, runAccel: 0.65, friction: 0.8,
    airSpeed: 4.0, airAccel: 0.35, airFriction: 0.06,
    jumpVel: 13.8, shortHopVel: 9.0, airJumpVel: 14.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 1,
    width: 36, height: 70,
  },
  body: { headR: 11, neck: 3, torso: 28, upperArm: 15, foreArm: 15, thigh: 16, shin: 16, line: 6, accessory: 'helmet' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    a1: { name: 'Hammer Fist', desc: 'Heavy jab. Keep pressing for the string.', startup: 5, active: 3, recovery: 14, pose: 'jab', next: 'a2',
      hitboxes: [{ x: 27, y: 46, r: 19, dmg: 4.5, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    a2: { name: 'Backhand', desc: 'Second hit.', startup: 5, active: 3, recovery: 14, pose: 'jab2', next: 'a3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 27, y: 46, r: 19, dmg: 4.5, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    a3: { name: 'Rising Elbow', desc: 'Pops them up, ready for any move.', startup: 5, active: 4, recovery: 20, cd: 60, pose: 'uppercut',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 21, y: 56, r: 21, dmg: 7.8, base: 54, growth: 18, angle: 82 }] },
    up: { name: 'Heave', desc: 'Takes both of you into the air.', startup: 6, active: 4, recovery: 18, cd: 100, pose: 'raise',
      hitboxes: [{ x: 20, y: 54, r: 26, dmg: 6.4, base: 54, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Rocket Leap', desc: 'Leaps fist first and launches them. Gets him back to the stage.', startup: 6, active: 10, recovery: 20, pose: 'rising', heavy: true, cd: 150,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 6, vx: 4.5, vy: -21 }],
      hitboxes: [{ x: 17, y: 52, r: 26, dmg: 8.9, base: 54, growth: 24, angle: 84 }] },
    m2: { name: 'Bulldozer', desc: 'Grab. Charges through weak hits, scoops them up and slams them into the floor. Goes through blocks.', startup: 9, active: 9, recovery: 26, pose: 'clinch', heavy: true, armor: 5, cd: 270,
      gravity: 0.3, lunge: [{ frame: 1, vx: 8, vy: 0 }], grab: 'm2t', hitboxes: [reach(28, 42, 23)] },
    m2t: { name: 'Bulldozer', desc: 'The slam.', startup: 16, active: 3, recovery: 18, pose: 'slam', heavy: true,
      gravity: 0.1, noDrift: true, hold: [[1, 28, 2], [8, 6, 72], [12, 6, 72], [17, 36, 0]],
      hitboxes: [{ ...hurt(17, 11.7), base: 54, growth: 34, angle: 74 }] },
    m3: { name: 'Ground Pound', desc: 'Armored. Smashes both sides; in the air he drops onto them.', startup: 11, active: 5, recovery: 26, pose: 'slam', heavy: true, armor: 8, cd: 360,
      lunge: [{ frame: 11, vx: 0, vy: 9 }],
      hitboxes: [{ x: 27, y: 18, r: 30, dmg: 12.2, base: 50, growth: 42, angle: 68 }, { x: -27, y: 18, r: 30, dmg: 12.2, base: 50, growth: 42, angle: 112 }] },
    m4: { name: 'Wrecking Swing', desc: 'Armored finisher. The hardest hit in the game.', startup: 15, active: 5, recovery: 30, pose: 'bigpunch', heavy: true, armor: 8, cd: 420,
      gravity: 0.4, hitboxes: [{ x: 39, y: 42, r: 28, dmg: 19, base: 38, growth: 156, angle: 36 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 70,
    aggression: 0.45,
    dodgeChance: 0.2,
    favorites: [
      { move: 0, range: 50 }, { move: 1, range: 40, height: 80 }, { move: 2, range: 110 }, { move: 3, range: 57 }, { move: 4, range: 68 },
    ],
  },
  combos: [
    { name: 'Demolition', keys: 'J J J 4', from: 0, to: 100, hits: 4 },
    { name: 'Rocket ride', keys: 'J J W+J J J J 2 1 3 4', from: 0, to: 100, hits: 10 },
  ],
  sound: 'brick',
});
