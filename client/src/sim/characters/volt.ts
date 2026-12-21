import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';
import { IN_RIGHT as R, IN_UP as U, IN_LIGHT as L, IN_JUMP as J } from '../constants';

// Volt: zoner. Average speed, light-ish, weak up close.
// Mechanics: neutral heavy fires an energy ball (charge it: bigger and slower; two on screen at most);
// the recovery is a short teleport in the held direction.
export default defineCharacter({
  id: 'volt',
  name: 'Volt',
  playstyle: 'Zoner. Keeps you away with energy balls; weak up close. Teleports to recover.',
  bars: { speed: 3, power: 2, weight: 2, range: 5 },
  stats: {
    weight: 0.9, runSpeed: 5.8, runAccel: 0.8, friction: 0.7,
    airSpeed: 4.8, airAccel: 0.42, airFriction: 0.08,
    jumpVel: 14.0, shortHopVel: 9.2, airJumpVel: 12.6,
    gravity: 0.6, maxFall: 10.5, fastFall: 15, airJumps: 2,
    width: 26, height: 62,
  },
  body: { headR: 9, neck: 4, torso: 23, upperArm: 13, foreArm: 14, thigh: 15, shin: 15, line: 4, accessory: 'antenna' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    // ----- ground light (deliberately weak) -----
    nL: { name: 'Spark Tap', desc: 'Weak jab. Press again to continue the string.', startup: 4, active: 2, recovery: 10, pose: 'jab', next: 'jab2',
      hitboxes: [{ x: 22, y: 40, r: 14, dmg: 2, base: 20, growth: 3, angle: 20, push: 0.35 }] },
    jab2: { name: 'Spark Tap 2', desc: 'Second tap of the string.', startup: 4, active: 2, recovery: 10, pose: 'jab2', next: 'jab3',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 22, y: 40, r: 14, dmg: 2, base: 20, growth: 3, angle: 20, push: 0.35 }] },
    jab3: { name: 'Static Pop', desc: 'String finisher that pops opponents up.', startup: 4, active: 3, recovery: 18, pose: 'uppercut',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 20, y: 48, r: 16, dmg: 4, base: 42, growth: 34, angle: 80 }] },
    sL: { name: 'Arc Lash', desc: 'Long-reaching electric lash.', startup: 7, active: 3, recovery: 14, pose: 'sidekick',
      hitboxes: [{ x: 26, y: 34, r: 13, dmg: 4, base: 22, growth: 28, angle: 30 }, { x: 46, y: 34, r: 13, dmg: 5, base: 22, growth: 30, angle: 30 }] },
    uL: { name: 'Antenna Zap', desc: 'Zaps the air above.', startup: 5, active: 4, recovery: 12, pose: 'raise',
      hitboxes: [{ x: 4, y: 74, r: 17, dmg: 4, base: 32, growth: 24, angle: 88 }] },
    dL: { name: 'Ground Spark', desc: 'Low spark along the floor.', startup: 6, active: 3, recovery: 12, pose: 'sweep',
      hitboxes: [{ x: 38, y: 6, r: 15, dmg: 4, base: 28, growth: 22, angle: 70 }] },
    // ----- ground heavy -----
    nH: { name: 'Volt Ball', desc: 'Fires an energy ball. Charge: bigger, slower, stronger. Two at most.', startup: 16, active: 1, recovery: 24, pose: 'shoot', heavy: true, chargeable: true, chargeAt: 6,
      projectile: { frame: 14, speed: 7.5, r: 11, dmg: 8.5, base: 28, growth: 66, angle: 35, life: 110, max: 2, chargeGrow: true },
      hitboxes: [] },
    sH: { name: 'Coil Burst', desc: 'Long-range forward blast.', startup: 12, active: 4, recovery: 24, pose: 'bigpunch', heavy: true, chargeable: true,
      hitboxes: [{ x: 30, y: 40, r: 16, dmg: 10, base: 28, growth: 84, angle: 38 }, { x: 52, y: 40, r: 19, dmg: 13, base: 30, growth: 102, angle: 38 }] },
    uH: { name: 'Thunderhead', desc: 'Lightning above his head.', startup: 12, active: 6, recovery: 24, pose: 'raise', heavy: true, chargeable: true,
      hitboxes: [{ x: 4, y: 88, r: 26, dmg: 12, base: 30, growth: 92, angle: 88 }] },
    dH: { name: 'Ground Surge', desc: 'Electricity bursts out on both sides.', startup: 14, active: 6, recovery: 24, pose: 'slam', heavy: true, chargeable: true,
      hitboxes: [{ x: 42, y: 8, r: 20, dmg: 11, base: 34, growth: 82, angle: 50 }, { x: -42, y: 8, r: 20, dmg: 11, base: 34, growth: 82, angle: 130 }] },
    dash: { name: 'Lightning Slide', desc: 'Running slide.', startup: 6, active: 6, recovery: 18, pose: 'dash',
      lunge: [{ frame: 1, vx: 8, vy: 0 }],
      hitboxes: [{ x: 22, y: 20, r: 17, dmg: 6, base: 36, growth: 40, angle: 60 }] },
    // ----- air light -----
    anL: { name: 'Static Ring', desc: 'Ring of static around him.', startup: 5, active: 6, recovery: 12, pose: 'airkick', landLag: 7,
      hitboxes: [{ x: 0, y: 32, r: 25, dmg: 5, base: 22, growth: 26, angle: 45 }] },
    asL: { name: 'Air Arc', desc: 'Forward arc with good reach.', startup: 6, active: 3, recovery: 12, pose: 'airpunch', landLag: 8,
      hitboxes: [{ x: 38, y: 36, r: 16, dmg: 5.5, base: 22, growth: 30, angle: 40 }] },
    auL: { name: 'Spark Crown', desc: 'Upward zap for juggles.', startup: 5, active: 4, recovery: 12, pose: 'bicycle', landLag: 7,
      hitboxes: [{ x: 4, y: 74, r: 18, dmg: 5, base: 28, growth: 26, angle: 86 }] },
    adL: { name: 'Drop Shock', desc: 'Downward zap.', startup: 7, active: 3, recovery: 14, pose: 'downkick', landLag: 9,
      hitboxes: [{ x: 6, y: -4, r: 16, dmg: 6, base: 24, growth: 30, angle: 290 }] },
    // ----- air heavy -----
    anH: { name: 'Air Volt Ball', desc: 'Fires a smaller energy ball in the air. Two at most.', startup: 12, active: 1, recovery: 20, pose: 'shoot', heavy: true, landLag: 12,
      projectile: { frame: 12, speed: 7, r: 10, dmg: 7, base: 28, growth: 50, angle: 40, life: 80, max: 2 },
      hitboxes: [] },
    asH: { name: 'Overload Palm', desc: 'Strong forward palm.', startup: 12, active: 4, recovery: 20, pose: 'swing', heavy: true, landLag: 12,
      hitboxes: [{ x: 32, y: 36, r: 19, dmg: 11, base: 28, growth: 88, angle: 38 }] },
    auH: { name: 'Blink', desc: 'Recovery: teleports in the held direction (up if none). Once per jump.', startup: 8, active: 1, recovery: 18, pose: 'guard', heavy: true, landLag: 14,
      recoveryMove: true, gravity: 0.15, noDrift: true, invulnFrom: 7, invulnTo: 11, teleport: { frame: 9, dist: 150 },
      hitboxes: [] },
    adH: { name: 'Lightning Rod', desc: 'Spike: a bolt straight down.', startup: 14, active: 4, recovery: 20, pose: 'meteor', heavy: true, landLag: 16,
      hitboxes: [{ x: 4, y: -2, r: 18, dmg: 10, base: 26, growth: 80, angle: 270 }] },
  },
  hooks: {},
  cpu: {
    preferredDist: 220,
    aggression: 0.45,
    dodgeChance: 0.3,
    shoots: true,
    favorites: [
      { move: 'sL', range: 60 }, { move: 'nH', range: 400 }, { move: 'sH', range: 70 },
      { move: 'uL', range: 30, height: 70 }, { move: 'asL', range: 55 }, { move: 'anH', range: 300 },
    ],
  },
  combos: [
    { name: 'Spark lift', inputs: 'Up+Light, full jump, Light', from: 30, to: 90, hits: 2,
      script: [[0, U | L, 3], [10, J, 10], [16, L, 3]] },
    { name: 'Chain lightning', inputs: 'Up+Light, full jump holding forward, Up+Light', from: 40, to: 130, hits: 2,
      script: [[0, U | L, 3], [10, J, 10], [10, R, 40], [18, U | L, 3]] },
  ],
  sound: 'volt',
});
