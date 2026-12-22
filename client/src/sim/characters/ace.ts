import { defineCharacter, hurt, reach } from './define';

// Ace: fire. The all-rounder and the tuning baseline for everyone else.
// Mechanic: move 3 counters. If he is hit while winding it up, he appears behind the attacker and strikes back.
export default defineCharacter({
  id: 'ace',
  name: 'Ace',
  title: 'The burning fist',
  playstyle: 'Fire. An all-rounder whose moves all link, and whose 3 counters with a teleport.',
  bars: { speed: 3, power: 3, weight: 3, range: 4 },
  stats: {
    weight: 0.95, runSpeed: 6.2, runAccel: 0.9, dashSpeed: 15, friction: 0.7,
    airSpeed: 5.0, airAccel: 0.45, airFriction: 0.08,
    jumpVel: 14.2, shortHopVel: 9.4, airJumpVel: 12.8,
    gravity: 0.62, maxFall: 11, fastFall: 16, airJumps: 2,
    width: 28, height: 64,
  },
  body: { headR: 9, neck: 3, torso: 24, upperArm: 13, foreArm: 13, thigh: 15, shin: 15, line: 4, accessory: 'headband' },
  moves: {
    a1: { name: 'Jab', desc: 'Quick punch. Keep pressing for the string.', startup: 3, active: 2, recovery: 9, next: 'a2',
      hitboxes: [{ x: 23, y: 42, r: 16, dmg: 2.5, base: 40, growth: 3, angle: 20, push: 0.14 }] },
    a2: { name: 'Side Kick', desc: 'Second hit.', startup: 3, active: 2, recovery: 10, next: 'a3',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 25, y: 40, r: 16, dmg: 2.5, base: 40, growth: 3, angle: 20, push: 0.15 }] },
    a3: { name: 'Rising Kick', desc: 'Pops them up, ready for any move.', startup: 4, active: 3, recovery: 18, cd: 60,
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 26, y: 46, r: 21, dmg: 5, base: 50, growth: 18, angle: 82 }] },
    up: { name: 'Lift Punch', desc: 'Takes both of you into the air.', startup: 4, active: 4, recovery: 15, cd: 90,
      hitboxes: [{ x: 18, y: 50, r: 23, dmg: 4, base: 50, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Phoenix Rise', desc: 'Shoots up on burning wings and launches them. Gets him back to the stage.', startup: 4, active: 10, recovery: 16, heavy: true, cd: 120,
      recoveryMove: true, gravity: 0.6, lunge: [{ frame: 4, vx: 2, vy: -15 }],
      hitboxes: [{ x: 15, y: 48, r: 23, dmg: 7, base: 50, growth: 22, angle: 82 }] },
    m2: { name: 'Falling Star', desc: 'Grab. Carries them into the sky and crashes down with them in a ball of fire. Goes through blocks.', startup: 6, active: 7, recovery: 20, heavy: true, cd: 210,
      gravity: 0.3, lunge: [{ frame: 1, vx: 8.5, vy: 0 }], grab: 'm2t', hitboxes: [reach(26, 38, 20)] },
    m2t: { name: 'Falling Star', desc: 'The crash.', startup: 25, active: 2, recovery: 14, heavy: true,
      gravity: 0.1, noDrift: true, lunge: [{ frame: 3, vx: 0, vy: -13 }, { frame: 14, vx: 0, vy: 11 }],
      hold: [[1, 26, 4], [6, 12, 34], [14, 10, 36], [18, 16, -4], [26, 26, 0]],
      hitboxes: [{ ...hurt(26, 9), base: 50, growth: 28, angle: 62 }] },
    m3: { name: 'Mirage', desc: 'A ring of fire all around. Get hit while winding up and Ace vanishes, appears behind the attacker and strikes back harder.', startup: 9, active: 5, recovery: 18, heavy: true, cd: 330,
      gravity: 0.5, counter: { from: 2, to: 9, strike: 'counterStrike' },
      hitboxes: [{ x: 6, y: 36, r: 37, dmg: 9, base: 46, growth: 38, angle: 65 }] },
    counterStrike: { name: 'Counter Strike', desc: 'The strike after a successful counter.', startup: 2, active: 5, recovery: 16, heavy: true,
      invulnFrom: 1, invulnTo: 10, teleport: { at: [1], dist: 0, behind: true },
      hitboxes: [{ x: 28, y: 40, r: 26, dmg: 12, base: 46, growth: 70, angle: 40 }] },
    m4: { name: 'Sun Cannon', desc: 'Finisher. A beam of fire from both hands; strongest up close.', startup: 14, active: 8, recovery: 24, heavy: true, cd: 360,
      gravity: 0.15, noDrift: true,
      hitboxes: [{ x: 40, y: 38, r: 24, dmg: 15, base: 36, growth: 148, angle: 36 }, ...[80, 118, 156].map((x) => ({ x, y: 38, r: 21, dmg: 12, base: 34, growth: 118, angle: 36 }))] },
    // Flies a loop and comes back to where he took off, so it never throws him off the stage.
    // Every turn falls on a hit (each 5 frames), or he would leave the people he carries behind.
    ult: { name: 'Firebird', desc: 'Ultimate. Turns into a giant bird of flame, sweeps everyone up in a loop across the stage and dives back down with them as an exploding sun.', startup: 56, active: 62, recovery: 34, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 152, gravity: 0, noDrift: true,
      lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 57, vx: 24, vy: -2 }, { frame: 72, vx: 9, vy: -17 }, { frame: 82, vx: -24, vy: -3 }, { frame: 97, vx: -9, vy: 24.5 }, { frame: 107, vx: 0, vy: 0 }],
      hitboxes: [
        { x: 0, y: 44, r: 100, dmg: 2.2, base: 62, growth: 0, angle: 80, end: 110, hits: 11, every: 5, to: [20, 50] },
        { x: 0, y: 40, r: 215, dmg: 14, base: 64, growth: 132, angle: 66, start: 113 },
      ] },
  },
  hooks: {},
  cpu: {
    preferredDist: 60,
    aggression: 0.55,
    dodgeChance: 0.3,
    favorites: [
      { move: 0, range: 44 }, { move: 1, range: 35, height: 70 }, { move: 2, range: 95 }, { move: 3, range: 45 }, { move: 4, range: 150 },
    ],
  },
  combos: [
    { name: 'Bread and butter', keys: 'J J J 2 4', from: 0, to: 100, hits: 5 },
    { name: 'Everything', keys: 'J J W+J J J J 1 3 2 4', from: 0, to: 100, hits: 10 },
  ],
  sound: 'ace',
});
