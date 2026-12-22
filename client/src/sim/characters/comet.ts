import { defineCharacter, hurt, reach } from './define';

// Comet: starlight. Fast and aggressive, a little light, with one big gamble.
// Mechanic: holding 4 keeps gathering light (up to a second): more reach, damage and knockback, and full it breaks a block.
export default defineCharacter({
  id: 'comet',
  name: 'Comet',
  title: 'The last wish',
  playstyle: 'Starlight. Rushes in, blinks around and shoots volleys. Hold his 4 to charge it into the biggest blast there is.',
  bars: { speed: 4, power: 3, weight: 2, range: 4 },
  stats: {
    weight: 0.96, runSpeed: 6.8, runAccel: 1.0, dashSpeed: 16, friction: 0.7,
    airSpeed: 5.2, airAccel: 0.5, airFriction: 0.08,
    jumpVel: 14.4, shortHopVel: 9.5, airJumpVel: 12.8,
    gravity: 0.62, maxFall: 11, fastFall: 16, airJumps: 2,
    width: 27, height: 63,
  },
  body: { headR: 9, neck: 3, torso: 24, upperArm: 13, foreArm: 13, thigh: 15, shin: 15, line: 4.5, accessory: 'spikes' },
  moves: {
    a1: { name: 'Glint', desc: 'Quick palm strike. Keep pressing for the string.', startup: 3, active: 2, recovery: 8, next: 'a2',
      hitboxes: [{ x: 23, y: 42, r: 16, dmg: 2.5, base: 39, growth: 3, angle: 20, push: 0.14 }] },
    a2: { name: 'Glare', desc: 'Second hit.', startup: 3, active: 2, recovery: 9, next: 'a3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 25, y: 40, r: 16, dmg: 2.5, base: 39, growth: 3, angle: 20, push: 0.15 }] },
    a3: { name: 'Meteor Shower', desc: 'Three hits too fast to see.', startup: 3, active: 8, recovery: 8, next: 'a4',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 26, y: 40, r: 18, dmg: 1.4, base: 39, growth: 2, angle: 20, end: 10, hits: 3, every: 3 }] },
    a4: { name: 'Moonrise', desc: 'Pops them up, ready for any move.', startup: 4, active: 3, recovery: 18, cd: 60,
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 25, y: 46, r: 21, dmg: 5, base: 50, growth: 17, angle: 82 }] },
    up: { name: 'Zenith', desc: 'Takes both of you into the air.', startup: 4, active: 4, recovery: 15, cd: 90,
      hitboxes: [{ x: 20, y: 50, r: 23, dmg: 3.8, base: 50, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Shooting Star', desc: 'Turns into a shooting star and streaks up and forward, straight through them. Gets him back to the stage.', startup: 4, active: 11, recovery: 16, heavy: true, cd: 130,
      recoveryMove: true, gravity: 0.55, lunge: [{ frame: 4, vx: 6.5, vy: -14 }],
      hitboxes: [{ x: 14, y: 44, r: 25, dmg: 7.4, base: 50, growth: 21, angle: 80 }] },
    m2: { name: 'Vanishing Point', desc: 'Grab. Kicks them into the sky, vanishes, is there before they are and hammers them back down. Goes through blocks.', startup: 6, active: 6, recovery: 20, heavy: true, cd: 220,
      gravity: 0.3, lunge: [{ frame: 1, vx: 9, vy: 0 }], grab: 'm2t', hitboxes: [reach(25, 38, 19)] },
    m2t: { name: 'Vanishing Point', desc: 'The hammer.', startup: 23, active: 2, recovery: 14, heavy: true,
      gravity: 0.08, noDrift: true, teleport: { at: [11], dist: 96 }, lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 18, vx: 0, vy: 6 }],
      // He reappears 96 higher at 11, so from there the same place in the air is 96 lower to him. Then he comes down with the blow.
      hold: [[1, 26, 6], [4, 26, 10], [10, 30, 76], [11, 30, -20], [17, 28, -14], [23, 30, -62]],
      hitboxes: [hurt(5, 3), { ...hurt(24, 7), base: 50, growth: 30, angle: 66 }] },
    m3: { name: 'Star Barrage', desc: 'A volley of five stars from both hands.', startup: 8, active: 13, recovery: 18, heavy: true, cd: 210,
      gravity: 0.25, projectile: { frame: 8, speed: 12, r: 11, dmg: 2.3, base: 30, growth: 10, angle: 48, life: 38, max: 5, volley: [[8, 5], [11, 355], [14, 10], [17, 350], [20, 0]] },
      hitboxes: [] },
    m4: { name: 'Supernova', desc: 'Finisher. Gathers starlight between his hands and lets it burst. Hold 4 to charge: bigger, stronger, and full it breaks a block.', startup: 13, active: 6, recovery: 25, heavy: true, cd: 360,
      gravity: 0.12, noDrift: true, charge: { at: 8, max: 60, power: 0.42 },
      hitboxes: [{ x: 60, y: 40, r: 38, dmg: 15, base: 36, growth: 146, angle: 38 }, { x: 26, y: 40, r: 20, dmg: 14, base: 35, growth: 132, angle: 38 }] },
    // Rises 196, throws the star at the ground below and sinks back to where he stood.
    ult: { name: 'Morning Star', desc: 'Ultimate. High above the world he asks everything alive for a little of its light, gathers it into a new star over his head and drops it on everybody.', startup: 56, active: 76, recovery: 32, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 164, gravity: 0, noDrift: true,
      lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 57, vx: 0, vy: -14 }, { frame: 71, vx: 0, vy: 0 }, { frame: 142, vx: 0, vy: 14 }],
      hitboxes: [
        { x: 150, y: 70, r: 300, dmg: 2.2, base: 66, growth: 0, angle: 80, end: 68, hits: 2, every: 6, to: [165, 40] },
        { x: 150, y: -110, r: 300, dmg: 2.2, base: 66, growth: 0, angle: 80, start: 72, end: 118, hits: 8, every: 6, to: [165, -140] },
        { x: 165, y: -130, r: 290, dmg: 14, base: 62, growth: 130, angle: 68, start: 128 },
      ] },
  },
  hooks: {},
  cpu: {
    preferredDist: 60,
    aggression: 0.6,
    dodgeChance: 0.32,
    shoots: true,
    favorites: [
      { move: 0, range: 42 }, { move: 1, range: 45, height: 70 }, { move: 2, range: 92 }, { move: 3, range: 260 }, { move: 4, range: 92 },
    ],
  },
  combos: [
    { name: 'Light show', keys: 'J J J J 2 4', from: 0, to: 100, hits: 9 },
    { name: 'Seven wishes', keys: 'J J W+J J J J J 1 3 2 4', from: 0, to: 100, hits: 17 },
  ],
  sound: 'comet',
});
