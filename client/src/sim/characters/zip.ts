import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';
import { ST, IN_LEFT, IN_RIGHT, IN_UP, IN_DOWN, IN_JUMP, IN_LIGHT, IN_HEAVY, IN_DODGE } from '../constants';
import type { Character } from '../types';

// Zip: speedster. Light, three air jumps, fast multi-hit lights with low damage, the longest combos.
// Mechanic: when a light attack hits, Dodge (or tapping a direction) dashes out of its recovery.
const zip: Character = defineCharacter({
  id: 'zip',
  name: 'Zip',
  playstyle: 'Speedster. Long combos, light body. After a light hits, Dodge dashes out of it.',
  bars: { speed: 5, power: 1, weight: 1, range: 2 },
  stats: {
    weight: 0.8, runSpeed: 8.2, runAccel: 1.3, friction: 0.75,
    airSpeed: 5.8, airAccel: 0.6, airFriction: 0.1,
    jumpVel: 14.8, shortHopVel: 9.8, airJumpVel: 12.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 3,
    width: 24, height: 58,
  },
  body: { headR: 8, neck: 3, torso: 21, upperArm: 12, foreArm: 12, thigh: 15, shin: 15, line: 3, accessory: 'scarf' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {
    // ----- ground light -----
    nL: { name: 'Flurry', desc: 'Very fast jab. Press again to continue the string.', startup: 2, active: 2, recovery: 7, pose: 'jab', next: 'jab2',
      hitboxes: [{ x: 20, y: 38, r: 13, dmg: 1.5, base: 18, growth: 2, angle: 20, push: 0.3 }] },
    jab2: { name: 'Flurry 2', desc: 'Second jab of the string.', startup: 2, active: 2, recovery: 8, pose: 'jab2', next: 'jab3',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 22, y: 36, r: 13, dmg: 1.5, base: 20, growth: 2, angle: 20, push: 0.3 }] },
    jab3: { name: 'Blur', desc: 'A burst of three rapid jabs.', startup: 2, active: 8, recovery: 8, pose: 'jab', next: 'jab4',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 22, y: 38, r: 14, dmg: 1, base: 18, growth: 2, angle: 20, push: 0.3, end: 9, hits: 3, every: 3 }] },
    jab4: { name: 'Rising Flip', desc: 'String finisher that launches upward.', startup: 3, active: 3, recovery: 16, pose: 'upkick',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 18, y: 44, r: 16, dmg: 4, base: 42, growth: 34, angle: 84 }] },
    sL: { name: 'Snap Kick', desc: 'Quick forward kick.', startup: 3, active: 2, recovery: 9, pose: 'sidekick',
      hitboxes: [{ x: 28, y: 28, r: 14, dmg: 4, base: 22, growth: 22, angle: 35 }] },
    uL: { name: 'Flick Up', desc: 'Fast upward kick for juggles.', startup: 3, active: 3, recovery: 9, pose: 'uppercut',
      hitboxes: [{ x: 8, y: 58, r: 15, dmg: 3.5, base: 34, growth: 20, angle: 88 }] },
    dL: { name: 'Ankle Tap', desc: 'Low kick that pops opponents up.', startup: 3, active: 2, recovery: 9, pose: 'sweep',
      hitboxes: [{ x: 26, y: 6, r: 14, dmg: 3.5, base: 30, growth: 18, angle: 72 }] },
    // ----- ground heavy (hold to charge) -----
    nH: { name: 'Palm Burst', desc: 'Quick palm strike. Charge it for power.', startup: 9, active: 3, recovery: 18, pose: 'bigpunch', heavy: true, chargeable: true,
      hitboxes: [{ x: 28, y: 36, r: 17, dmg: 10, base: 30, growth: 80, angle: 40 }] },
    sH: { name: 'Drill Kick', desc: 'Spinning multi-hit kick that ends in a launch.', startup: 10, active: 10, recovery: 18, pose: 'spinkick', heavy: true, chargeable: true,
      lunge: [{ frame: 10, vx: 6, vy: 0 }],
      hitboxes: [
        { x: 28, y: 32, r: 17, dmg: 1.7, base: 18, growth: 0, angle: 30, end: 17, hits: 3, every: 3, push: 0.3 },
        { x: 30, y: 32, r: 18, dmg: 6, base: 34, growth: 68, angle: 38, start: 19 },
      ] },
    uH: { name: 'Spiral Up', desc: 'Upward spin: several hits, then a launch.', startup: 9, active: 10, recovery: 18, pose: 'rising', heavy: true, chargeable: true,
      hitboxes: [
        { x: 6, y: 62, r: 20, dmg: 2, base: 18, growth: 0, angle: 88, end: 16, hits: 3, every: 3, push: 0.3 },
        { x: 6, y: 66, r: 21, dmg: 5, base: 32, growth: 78, angle: 88, start: 17 },
      ] },
    dH: { name: 'Split Sweep', desc: 'Kicks both sides at once.', startup: 8, active: 4, recovery: 18, pose: 'sweep', heavy: true, chargeable: true,
      hitboxes: [{ x: 30, y: 8, r: 16, dmg: 8, base: 30, growth: 70, angle: 30 }, { x: -30, y: 8, r: 16, dmg: 8, base: 30, growth: 70, angle: 150 }] },
    dash: { name: 'Dart', desc: 'Running lunge. Slips through attacks as it starts and through projectiles until it ends.', startup: 4, active: 6, recovery: 20, pose: 'dart',
      invulnFrom: 1, invulnTo: 4, shotProof: { from: 1, to: 10 },
      lunge: [{ frame: 1, vx: 9, vy: 0 }],
      hitboxes: [{ x: 20, y: 34, r: 16, dmg: 4.5, base: 34, growth: 30, angle: 55 }] },
    // ----- air light -----
    anL: { name: 'Whirl', desc: 'Spinning kicks all around.', startup: 3, active: 10, recovery: 8, pose: 'airkick', landLag: 5,
      hitboxes: [
        { x: 0, y: 30, r: 22, dmg: 2, base: 16, growth: 0, angle: 80, end: 8, hits: 2, every: 4, push: 0.3 },
        { x: 0, y: 30, r: 22, dmg: 3, base: 26, growth: 30, angle: 45, start: 10 },
      ] },
    asL: { name: 'Jab Kick', desc: 'Fast forward kick in the air.', startup: 4, active: 3, recovery: 9, pose: 'airpunch', landLag: 5,
      hitboxes: [{ x: 26, y: 32, r: 15, dmg: 4.5, base: 20, growth: 28, angle: 40 }] },
    auL: { name: 'Scissor Up', desc: 'Upward scissor kick for juggles.', startup: 4, active: 4, recovery: 9, pose: 'bicycle', landLag: 5,
      hitboxes: [{ x: 6, y: 62, r: 16, dmg: 4, base: 28, growth: 24, angle: 86 }] },
    adL: { name: 'Pogo', desc: 'Kicks down and forward.', startup: 5, active: 3, recovery: 10, pose: 'downkick', landLag: 6,
      hitboxes: [{ x: 6, y: -2, r: 15, dmg: 4, base: 24, growth: 22, angle: 290 }] },
    // ----- air heavy -----
    anH: { name: 'Tornado', desc: 'Spinning multi-hit that ends in a launch.', startup: 6, active: 14, recovery: 12, pose: 'spin', heavy: true, landLag: 10,
      hitboxes: [
        { x: 0, y: 30, r: 24, dmg: 1.5, base: 16, growth: 0, angle: 80, end: 16, hits: 4, every: 3, push: 0.3 },
        { x: 0, y: 30, r: 25, dmg: 5, base: 32, growth: 70, angle: 45, start: 17 },
      ] },
    asH: { name: 'Flying Knee', desc: 'Strong forward knee.', startup: 8, active: 4, recovery: 14, pose: 'swing', heavy: true, landLag: 10,
      hitboxes: [{ x: 26, y: 34, r: 17, dmg: 9, base: 26, growth: 80, angle: 38 }] },
    auH: { name: 'Updraft', desc: 'Recovery: spins upward, hitting several times. Once per jump.', startup: 3, active: 12, recovery: 14, pose: 'rising', heavy: true, landLag: 12,
      recoveryMove: true, gravity: 0.5, lunge: [{ frame: 3, vx: 3, vy: -14.5 }],
      hitboxes: [
        { x: 6, y: 52, r: 18, dmg: 1.5, base: 18, growth: 0, angle: 88, end: 11, hits: 3, every: 3, push: 0.3 },
        { x: 6, y: 56, r: 19, dmg: 4, base: 34, growth: 46, angle: 85, start: 12 },
      ] },
    adH: { name: 'Needle Drop', desc: 'Spike: dives feet first and drives opponents down.', startup: 10, active: 5, recovery: 16, pose: 'meteor', heavy: true, landLag: 14,
      lunge: [{ frame: 10, vx: 0, vy: 9, add: true }],
      hitboxes: [{ x: 4, y: 0, r: 16, dmg: 8, base: 26, growth: 76, angle: 270 }] },
    // ----- mechanic -----
    blink: { name: 'Blink Step', desc: 'Dash out of a light attack that hit (Dodge or a direction).', startup: 1, active: 0, recovery: 9, pose: 'dart', noDrift: true, gravity: 0.15,
      lunge: [{ frame: 1, vx: 10, vy: 0 }, { frame: 3, vx: 9, vy: 0 }, { frame: 5, vx: 7, vy: 0 }],
      hitboxes: [] },
  },
  hooks: {
    onUpdate(f, _s, ctx) {
      if (f.state !== ST.ATTACK || !f.moveHit || f.move < 0) return;
      const mv = zip.moveList[f.move];
      if (mv.heavy || zip.moveKeys[f.move] === 'blink' || f.moveFrame <= mv.startup + mv.active) return;
      const tap = ctx.pressed & IN_RIGHT ? 1 : ctx.pressed & IN_LEFT ? -1 : 0;
      if (!tap && !f.bufDodge) return;
      const held = ctx.input & IN_RIGHT ? 1 : ctx.input & IN_LEFT ? -1 : 0;
      f.bufDodge = 0;
      f.facing = tap || held || f.facing;
      ctx.startMove(f, 'blink');
    },
  },
  cpu: {
    preferredDist: 55,
    aggression: 0.7,
    dodgeChance: 0.5,
    favorites: [
      { move: 'nL', range: 35 }, { move: 'sL', range: 45 }, { move: 'uL', range: 30, height: 55 },
      { move: 'sH', range: 50 }, { move: 'anL', range: 35 }, { move: 'auL', range: 35, height: 60 }, { move: 'anH', range: 40 },
      { move: 'dash', range: 140 },
    ],
  },
  combos: [
    { name: 'Blink sweep', inputs: 'Down+Light, Dodge+Forward (blink), Forward+Heavy', from: 0, to: 110, hits: 4,
      script: [[0, IN_DOWN | IN_LIGHT, 3], [15, IN_DODGE | IN_RIGHT, 3], [30, IN_RIGHT | IN_HEAVY, 3]] },
    { name: 'Whirlwind', inputs: 'Up+Light, full jump, Heavy (Tornado)', from: 20, to: 110, hits: 5,
      script: [[0, IN_UP | IN_LIGHT, 3], [6, IN_JUMP, 10], [12, IN_HEAVY, 3]] },
  ],
  sound: 'zip',
});
export default zip;
