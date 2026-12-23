import { cutscene, defineCharacter, hurt, reach } from './define';

/** Frames the Too Late cutscene lasts. render/scenes/shinji.ts and his score are cut to this length. */
export const SCENE = 1164;

// Shinji: lightning in his legs, all of his weight in one fist. The fastest hands there are, and little to protect him.
// Mechanics: his blows are faster than the pain, so all but the finisher land a second time on their own (see Mark.fuse),
// and his steps swap sides: he is never where the last hit came from.
export default defineCharacter({
  id: 'shinji',
  name: 'Shinji',
  title: 'Faster than the pain',
  playstyle: 'Lightning steps and a fist of gold. Every move hits twice: once when he is there, and again when he is long gone. Fast and fragile.',
  bars: { speed: 5, power: 4, weight: 2, range: 2 },
  stats: {
    weight: 0.98, runSpeed: 7.6, runAccel: 1.35, dashSpeed: 18, friction: 0.78,
    airSpeed: 5.5, airAccel: 0.55, airFriction: 0.09,
    jumpVel: 14.6, shortHopVel: 9.6, airJumpVel: 13,
    gravity: 0.67, maxFall: 12.4, fastFall: 17.5, airJumps: 2,
    width: 27, height: 65,
  },
  body: { headR: 9, neck: 3, torso: 25, upperArm: 13.5, foreArm: 13.5, thigh: 16, shin: 15, line: 4.3, accessory: 'shinji' },
  moves: {
    a1: { name: 'Left', desc: 'One straight punch, there before you see it. Keep pressing for the string.', startup: 2, active: 2, recovery: 8, next: 'a2',
      hitboxes: [{ x: 26, y: 43, r: 16, dmg: 2.9, base: 38, growth: 3, angle: 20, push: 0.13 }] },
    a2: { name: 'Right', desc: 'The other one, with his whole back in it.', startup: 2, active: 2, recovery: 9, next: 'a3',
      lunge: [{ frame: 1, vx: 3.6, vy: 0 }],
      hitboxes: [{ x: 27, y: 43, r: 17, dmg: 2.9, base: 38, growth: 3, angle: 20, push: 0.14 }] },
    a3: { name: 'And the Rest', desc: 'Five more, too fast to count.', startup: 3, active: 10, recovery: 8, next: 'a4',
      lunge: [{ frame: 1, vx: 3, vy: 0 }],
      hitboxes: [{ x: 29, y: 42, r: 19, dmg: 0.95, base: 38, growth: 2, angle: 20, end: 12, hits: 5, every: 2 }] },
    a4: { name: 'Wrong Side', desc: 'He is already behind them, and kicks them into the air from there.', startup: 5, active: 3, recovery: 17, cd: 60,
      teleport: { at: [2], dist: 80, behind: true },
      hitboxes: [{ x: 24, y: 46, r: 22, dmg: 4.4, base: 50, growth: 17, angle: 83 }] },
    up: { name: 'Knee to Heaven', desc: 'Drives his knee up through their chin. Takes both of you into the air.', startup: 4, active: 4, recovery: 15, cd: 90,
      hitboxes: [{ x: 20, y: 52, r: 23, dmg: 3.8, base: 50, growth: 8, angle: 86, pull: true }] },
    low: { name: 'Look Down', desc: 'He is under your fist, and your legs are already gone.', startup: 4, active: 3, recovery: 15, cd: 36, duck: 0.36,
      hitboxes: [{ x: 29, y: 11, r: 19, dmg: 3.8, base: 47, growth: 8, angle: 77 }] },
    rush: { name: 'One Step', desc: 'Out of a dash: one step and one punch. The step is most of the stage.', startup: 6, active: 4, recovery: 17, cd: 34,
      gravity: 0.1, noDrift: true, lunge: [{ frame: 1, vx: 2, vy: 0 }, { frame: 4, vx: 34, vy: 0 }, { frame: 7, vx: 6, vy: 0 }],
      hitboxes: [{ x: 26, y: 42, r: 22, dmg: 5.8, base: 47, growth: 16, angle: 56 }] },
    air: { name: 'Flicker', desc: 'Four punches in the time of one.', startup: 3, active: 9, recovery: 11,
      gravity: 0.6, hitboxes: [{ x: 26, y: 38, r: 21, dmg: 0.9, base: 36, growth: 0, angle: 40, end: 9, hits: 3, every: 2 }, { x: 27, y: 38, r: 23, dmg: 2.2, base: 46, growth: 12, angle: 52, start: 11 }] },
    dive: { name: 'Heel', desc: 'Lightning strikes from him downward.', startup: 6, active: 16, recovery: 17, cd: 50,
      noDrift: true, lunge: [{ frame: 1, vx: 0, vy: -4 }, { frame: 6, vx: 2, vy: 22 }],
      hitboxes: [{ x: 8, y: 8, r: 22, dmg: 6, base: 52, growth: 13, angle: 280 }] },
    m1: { name: 'Skybreak', desc: 'Four steps of lightning, left, right, left, right, straight up through whoever is there. Hold a direction to go diagonally. Gets him back to the stage.', startup: 4, active: 13, recovery: 17, heavy: true, cd: 170,
      recoveryMove: true, gravity: 0.12, noDrift: true, teleport: { at: [6, 9, 12, 15], dist: 64, zig: true },
      hitboxes: [
        { x: 6, y: 36, r: 38, dmg: 1.2, base: 40, growth: 2, angle: 85, end: 13, hits: 3, every: 3, to: [10, 78] },
        { x: 6, y: 40, r: 42, dmg: 3, base: 57, growth: 14, angle: 84, start: 15 },
      ] },
    m2: { name: 'Before You Fall', desc: 'Grab. The arm, the leg, the spine, each from another side, and they have not even started to fall. Goes through blocks.', startup: 5, active: 6, recovery: 21, heavy: true, cd: 235,
      gravity: 0.3, lunge: [{ frame: 1, vx: 9.4, vy: 0 }], grab: 'm2t', hitboxes: [reach(25, 38, 19)] },
    m2t: { name: 'Before You Fall', desc: 'Three bones, one breath.', startup: 36, active: 2, recovery: 14, heavy: true,
      gravity: 0.05, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }], teleport: { at: [13, 22, 31], dist: 0, behind: true },
      hold: [[1, 30, 8], [6, 30, 22], [37, 30, 26]],
      hitboxes: [hurt(9, 3.4), hurt(18, 3.4), hurt(27, 3.4), { ...hurt(37, 6), base: 50, growth: 30, angle: 64 }] },
    m3: { name: 'Nothing Happened', desc: 'Goes straight through them five times. Nothing happens. Then everything does: it leaves all three Late Blows at once.', startup: 7, active: 14, recovery: 16, heavy: true, cd: 360,
      gravity: 0.05, noDrift: true, teleport: { at: [8, 11, 14, 17, 20], dist: 140, behind: true },
      hitboxes: [{ x: 6, y: 38, r: 36, dmg: 0.9, base: 44, growth: 0, angle: 70, end: 21, hits: 5, every: 3 }] },
    m4: { name: 'One Good Punch', desc: 'Finisher. Lightning gathers around his fist, and then he has already thrown it. Hold 4 to charge: stronger, and full it breaks a block.', startup: 14, active: 4, recovery: 27, heavy: true, cd: 350,
      gravity: 0.1, noDrift: true, charge: { at: 9, max: 50, power: 0.36 }, lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 15, vx: 24, vy: 0 }, { frame: 19, vx: 5, vy: 0 }],
      hitboxes: [{ x: 26, y: 42, r: 32, dmg: 14.5, base: 37, growth: 158, angle: 34 }] },
    ult: { name: 'Too Late', desc: 'Ultimate. Crosses the stage as one line of light and takes the first person in the way with him. If he misses, that was it. If he catches someone, it is already over, whatever their %.', startup: 52, active: 14, recovery: 30, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 69, gravity: 0, noDrift: true, grab: 'ult2',
      lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 52, vx: 34, vy: 0 }, { frame: 66, vx: 7, vy: 0 }],
      hitboxes: [reach(22, 38, 29)] },
    // As final as KJ's: see ultimates.test.ts.
    ult2: cutscene('Too Late', 'He has had enough.', 52, SCENE, { dmg: 100, base: 460, growth: 0, angle: 10 }),
  },
  flow: 2,
  links: { J: 'JWS12', W: 'J12', S: 'W23', X: 'S3', D: 'JW2', 1: 'X3', 2: '134', 3: 'J4' },
  mark: { name: 'Late Blows', desc: 'Every move but the finisher lands once more by itself, a moment later. They can still be blocked or dodged. One Good Punch lands all of them at once.', dmg: 2.2, kb: 0.05, fuse: 30 },
  hooks: {
    onHit(f, v, _s, key) {
      if (key === 'm3') Object.assign(v, { marks: 3, markBy: f.slot, markLeft: 15 }); // one breath, then all of it
    },
  },
  cpu: {
    ult: 440,
    preferredDist: 55,
    aggression: 0.66,
    dodgeChance: 0.32,
    favorites: [
      { move: 0, range: 42 }, { move: 1, range: 36, height: 85 }, { move: 2, range: 85 }, { move: 3, range: 150 }, { move: 4, range: 75 },
    ],
  },
  combos: [
    { name: 'Already gone', keys: 'J J J J 2 4', from: 0, to: 100, hits: 13 },
    { name: 'Under your fist', keys: 'S+J 3 J J J J 2 4', from: 0, to: 100, hits: 21 },
    { name: 'All of it', keys: '3 J J W+J J J J J 2 4', from: 0, to: 100, hits: 24 },
  ],
  ezCombos: [
    { name: 'Already gone', keys: 'J J J J 3 4', from: 0, to: 100, hits: 15 },
    { name: 'All of it', keys: 'J J W+J J J J J 1 3 2 4', from: 0, to: 100, hits: 24 },
  ],
  sound: 'shinji',
});
