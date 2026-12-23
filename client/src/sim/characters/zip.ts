import { cutscene, defineCharacter, hurt, reach } from './define';

// Zip: wind and shadows. Speedster: light, three air jumps, fast multi-hits with low damage, the longest combos.
// Mechanic: move 2 is ready again as soon as it hits (up to three in a combo).
export default defineCharacter({
  id: 'zip',
  name: 'Zip',
  title: 'The ninth shadow',
  playstyle: 'Wind and shadows. Teleports, and has the longest combos, but light. His 2 is ready again whenever it hits.',
  bars: { speed: 5, power: 1, weight: 1, range: 2 },
  stats: {
    weight: 0.8, runSpeed: 8.2, runAccel: 1.3, dashSpeed: 18, friction: 0.75,
    airSpeed: 5.8, airAccel: 0.6, airFriction: 0.1,
    jumpVel: 14.8, shortHopVel: 9.8, airJumpVel: 12.2,
    gravity: 0.66, maxFall: 12, fastFall: 17, airJumps: 3,
    width: 24, height: 58,
  },
  body: { headR: 8, neck: 3, torso: 21, upperArm: 12, foreArm: 12, thigh: 15, shin: 15, line: 3, accessory: 'scarf' },
  moves: {
    a1: { name: 'Flurry', desc: 'Very fast jab. Keep pressing for the string.', startup: 2, active: 2, recovery: 7, next: 'a2',
      hitboxes: [{ x: 25, y: 38, r: 16, dmg: 1.7, base: 38, growth: 2, angle: 20, push: 0.14 }] },
    a2: { name: 'Snap Kick', desc: 'Second hit.', startup: 2, active: 2, recovery: 8, next: 'a3',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 27, y: 36, r: 16, dmg: 1.7, base: 38, growth: 2, angle: 20, push: 0.15 }] },
    a3: { name: 'Blur', desc: 'Three rapid jabs.', startup: 2, active: 8, recovery: 8, next: 'a4',
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 27, y: 38, r: 17, dmg: 1.1, base: 38, growth: 2, angle: 20, end: 9, hits: 3, every: 3 }] },
    a4: { name: 'Rising Flip', desc: 'Pops them up, ready for any move.', startup: 3, active: 3, recovery: 16, cd: 60,
      lunge: [{ frame: 1, vx: 2.5, vy: 0 }],
      hitboxes: [{ x: 27, y: 44, r: 19, dmg: 4.2, base: 48, growth: 16, angle: 84 }] },
    up: { name: 'Flick Up', desc: 'Takes both of you into the air.', startup: 3, active: 4, recovery: 12, cd: 80,
      hitboxes: [{ x: 25, y: 46, r: 22, dmg: 2.8, base: 48, growth: 8, angle: 86, pull: true }] },
    m1: { name: 'Cyclone', desc: 'Rides a whirlwind up, hitting several times. Gets him back to the stage.', startup: 3, active: 12, recovery: 14, heavy: true, cd: 100,
      recoveryMove: true, gravity: 0.5, lunge: [{ frame: 3, vx: 3, vy: -14.5 }],
      hitboxes: [
        { x: 10, y: 44, r: 23, dmg: 1.7, base: 20, growth: 0, angle: 88, end: 11, hits: 3, every: 3 },
        { x: 10, y: 48, r: 26, dmg: 4.2, base: 48, growth: 18, angle: 84, start: 12 },
      ] },
    m2: { name: 'Flash Step', desc: 'Vanishes and cuts them from behind, or just moves ahead if nobody is near. Ready again as soon as it hits, up to three times in a combo.', startup: 7, active: 5, recovery: 18, cd: 210,
      gravity: 0.2, noDrift: true, teleport: { at: [6], dist: 100, behind: true },
      hitboxes: [{ x: 20, y: 34, r: 19, dmg: 6.4, base: 46, growth: 14, angle: 66 }] },
    m3: { name: 'Shadow Dance', desc: 'Grab. Hits them from both sides, blinking back and forth. Goes through blocks.', startup: 5, active: 5, recovery: 18, heavy: true, cd: 240,
      gravity: 0.25, lunge: [{ frame: 1, vx: 7, vy: 0 }], grab: 'm3t', hitboxes: [reach(24, 34, 18)] },
    m3t: { name: 'Shadow Dance', desc: 'The dance.', startup: 20, active: 2, recovery: 12, heavy: true,
      gravity: 0.1, noDrift: true, hold: [[1, 30, 6], [21, 30, 16]], teleport: { at: [3, 7, 11, 15], dist: 0, behind: true },
      hitboxes: [hurt(5, 1.7), hurt(9, 1.7), hurt(13, 1.7), hurt(17, 1.7), { ...hurt(21, 5.1), base: 46, growth: 34, angle: 60 }] },
    m4: { name: 'Three Shadows', desc: 'Finisher. His shadows cut through them one after another, then he sends them flying.', startup: 8, active: 13, recovery: 18, heavy: true, cd: 300,
      gravity: 0.1, noDrift: true, lunge: [{ frame: 17, vx: 5, vy: 0 }],
      hitboxes: [
        { x: 36, y: 32, r: 27, dmg: 1.7, base: 20, growth: 0, angle: 30, end: 17, hits: 3, every: 3 },
        { x: 34, y: 32, r: 26, dmg: 8.4, base: 38, growth: 126, angle: 38, start: 19 },
      ] },
    ult: { name: 'Midnight', desc: 'Ultimate. Gone, and behind the nearest one ahead of him before they can turn around. Night falls, and all the cuts open at once.', startup: 52, active: 6, recovery: 34, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 80, gravity: 0, noDrift: true, grab: 'ult2',
      lunge: [{ frame: 1, vx: 0, vy: 0 }], teleport: { at: [52], dist: 360, behind: true },
      hitboxes: [reach(12, 40, 48)] },
    ult2: cutscene('Midnight', 'Twelve shadows, one breath.', 58, 462, { base: 32, growth: 96, angle: 38 }),
  },
  mark: { name: 'Cuts', desc: 'Every move but the finisher leaves a cut they do not feel yet. Three Shadows opens them all at once.', dmg: 2.2, kb: 0.04 },
  hooks: {
    onHit(f, victim, _s, key) {
      // Three Flash Steps per combo, or he could juggle with nothing else.
      if (key === 'm2' && victim.comboMoves.filter((m) => m === f.slot * 64 + f.move).length < 3) f.cds[1] = 0;
    },
  },
  cpu: {
    ult: 390,
    preferredDist: 50,
    aggression: 0.7,
    dodgeChance: 0.4,
    favorites: [
      { move: 0, range: 40 }, { move: 1, range: 32, height: 60 }, { move: 2, range: 85 }, { move: 3, range: 60 }, { move: 4, range: 57 },
    ],
  },
  combos: [
    { name: 'Pinball', keys: 'J J J J 2 1 4', from: 0, to: 100, hits: 15 },
    { name: 'Hurricane', keys: 'J J W+J J J J J 2 1 3 4', from: 0, to: 100, hits: 23 },
  ],
  sound: 'zip',
});
