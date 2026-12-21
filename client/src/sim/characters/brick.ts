import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Brick: heavyweight. Slow, one air jump, huge knockback, short combos.
// Mechanic: armor while winding up 3, 4 and 5 (weaker on 3). Hits under 8% still deal damage but don't stop him.
export default defineCharacter({
  id: 'brick',
  name: 'Brick',
  playstyle: 'Heavyweight. Slow but KOs early. Weak hits do not stop his 3, 4 and 5.',
  bars: { speed: 1, power: 5, weight: 5, range: 3 },
  stats: {
    weight: 1.3, runSpeed: 5.2, runAccel: 0.65, friction: 0.8,
    airSpeed: 3.8, airAccel: 0.35, airFriction: 0.06,
    jumpVel: 13.8, shortHopVel: 9.0, airJumpVel: 14.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 1,
    width: 36, height: 70,
  },
  body: { headR: 11, neck: 3, torso: 28, upperArm: 15, foreArm: 15, thigh: 16, shin: 16, line: 6, accessory: 'helmet' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    m1: { name: 'Hammer Fist', desc: 'Heavy jab. Keep pressing 1 for the string.', startup: 5, active: 3, recovery: 14, pose: 'jab', next: 'm1b',
      hitboxes: [{ x: 26, y: 46, r: 17, dmg: 4.2, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    m1b: { name: 'Backhand', desc: 'Second hit.', startup: 5, active: 3, recovery: 14, pose: 'jab2', next: 'm1c',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 26, y: 46, r: 17, dmg: 4.2, base: 46, growth: 4, angle: 25, push: 0.2 }] },
    m1c: { name: 'Rising Elbow', desc: 'Pops them up, ready for any other move.', startup: 5, active: 4, recovery: 20, cd: 60, pose: 'uppercut',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 20, y: 56, r: 19, dmg: 7.4, base: 54, growth: 18, angle: 82 }] },
    m2: { name: 'Rocket Leap', desc: 'Leaps fist first and launches them. Gets him back to the stage.', startup: 6, active: 10, recovery: 20, pose: 'rising', heavy: true, cd: 150,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 6, vx: 4.5, vy: -21 }],
      hitboxes: [{ x: 16, y: 52, r: 24, dmg: 8.4, base: 54, growth: 24, angle: 84 }] },
    m3: { name: 'Bulldozer', desc: 'Tackle that shrugs off the lightest hits, on the ground or in the air.', startup: 8, active: 8, recovery: 22, pose: 'dash', heavy: true, armor: 5, cd: 210,
      gravity: 0.3, lunge: [{ frame: 1, vx: 8, vy: 0 }],
      hitboxes: [{ x: 24, y: 42, r: 21, dmg: 9.5, base: 50, growth: 34, angle: 55 }] },
    m4: { name: 'Ground Pound', desc: 'Armored. Smashes both sides; in the air he drops onto them.', startup: 11, active: 5, recovery: 26, pose: 'slam', heavy: true, armor: 8, cd: 360,
      lunge: [{ frame: 11, vx: 0, vy: 9 }],
      hitboxes: [{ x: 26, y: 18, r: 27, dmg: 11.5, base: 50, growth: 42, angle: 68 }, { x: -26, y: 18, r: 27, dmg: 11.5, base: 50, growth: 42, angle: 112 }] },
    m5: { name: 'Wrecking Swing', desc: 'Armored finisher. The hardest hit in the game.', startup: 15, active: 5, recovery: 30, pose: 'bigpunch', heavy: true, armor: 8, cd: 420,
      gravity: 0.4, hitboxes: [{ x: 38, y: 42, r: 26, dmg: 18, base: 38, growth: 156, angle: 36 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 70,
    aggression: 0.45,
    dodgeChance: 0.2,
    favorites: [
      { move: 1, range: 48 }, { move: 2, range: 40, height: 80 }, { move: 3, range: 120 }, { move: 4, range: 55 }, { move: 5, range: 66 },
    ],
  },
  combos: [
    { name: 'Demolition', keys: [1, 1, 1, 5], from: 0, to: 100, hits: 4 },
    { name: 'Rocket ride', keys: [1, 1, 1, 3, 2, 4, 5], from: 0, to: 100, hits: 7 },
  ],
  sound: 'brick',
});
