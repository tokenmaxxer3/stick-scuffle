import { cutscene, defineCharacter, hurt, reach } from './define';

/** Frames the Choose Your Weapon cutscene lasts. render/scenes/arsen.ts and its sound are cut to this length. */
export const SCENE = 1632;

// Arsen: has never held the same weapon twice in a row. Long reach and a blade for every distance; each takes a moment to come out.
// Mechanics: every weapon that hits, the plain ones too, stays in the air around them (see Mark.all), and the greatsword drives
// them home. So the way to a strong finisher is not one good move but three different weapons, whichever they are.
// render/arsen.ts knows which weapon belongs to which of these moves.
export default defineCharacter({
  id: 'arsen',
  name: 'Arsen',
  title: 'The Weapon Master',
  playstyle: 'Thirteen weapons, and a different one for every single move. Whatever he hits you with stays in the air around you, until the greatsword drives it all home. Long reach, but every weapon takes a moment to draw.',
  bars: { speed: 3, power: 4, weight: 3, range: 5 },
  stats: {
    weight: 1.05, runSpeed: 6.2, runAccel: 1.05, dashSpeed: 15.4, friction: 0.79,
    airSpeed: 5, airAccel: 0.46, airFriction: 0.09,
    jumpVel: 14.4, shortHopVel: 9.4, airJumpVel: 12.8,
    gravity: 0.65, maxFall: 12, fastFall: 17, airJumps: 2,
    width: 28, height: 67,
  },
  body: { headR: 9.6, neck: 3, torso: 25, upperArm: 13.5, foreArm: 13.5, thigh: 16.5, shin: 15.5, line: 4.4, accessory: 'arsen' },
  moves: {
    a1: { name: 'Katana', desc: 'Drawn and through them in one breath. Keep pressing for the next weapon.', startup: 4, active: 3, recovery: 9, next: 'a2',
      hitboxes: [{ x: 42, y: 42, r: 25, dmg: 3, base: 42, growth: 3, angle: 20, push: 0.15 }] },
    a2: { name: 'Twin Daggers', desc: 'Both hands, one cross.', startup: 4, active: 4, recovery: 10, next: 'a3',
      lunge: [{ frame: 1, vx: 4.4, vy: 0 }],
      hitboxes: [{ x: 32, y: 42, r: 22, dmg: 1.6, base: 42, growth: 2, angle: 20, push: 0.15, end: 8, hits: 2, every: 3 }] },
    a3: { name: 'Trident', desc: 'A long thrust with all three points.', startup: 6, active: 4, recovery: 11, next: 'a4',
      lunge: [{ frame: 2, vx: 3.4, vy: 0 }],
      hitboxes: [{ x: 78, y: 42, r: 19, dmg: 3.7, base: 44, growth: 3, angle: 22, push: 0.12 }, { x: 38, y: 42, r: 19, dmg: 3.7, base: 44, growth: 3, angle: 22, push: 0.16 }] },
    a4: { name: 'Scythe', desc: 'Hooks them from below and tears them off the ground.', startup: 7, active: 4, recovery: 18, cd: 60,
      hitboxes: [{ x: 44, y: 46, r: 31, dmg: 5.8, base: 51, growth: 17, angle: 84 }] },
    up: { name: 'Claws', desc: 'Two iron claws, straight up. Takes both of you into the air.', startup: 5, active: 5, recovery: 16, cd: 90,
      hitboxes: [{ x: 22, y: 56, r: 25, dmg: 4, base: 50, growth: 8, angle: 86, pull: true }] },
    low: { name: 'Half-Moon Shield', desc: 'Slides in low behind a shield like half a moon and takes their feet away.', startup: 7, active: 8, recovery: 17, cd: 70, duck: 0.55,
      lunge: [{ frame: 5, vx: 9.5, vy: 0 }],
      hitboxes: [{ x: 30, y: 14, r: 21, dmg: 4.8, base: 48, growth: 8, angle: 79 }] },
    rush: { name: 'Motorbike', desc: 'Out of a dash: a motorbike out of nowhere, straight through them, front wheel first.', startup: 9, active: 12, recovery: 19, cd: 56,
      gravity: 0.4, noDrift: true, lunge: [{ frame: 1, vx: 4, vy: 0 }, { frame: 8, vx: 17, vy: 0 }, { frame: 20, vx: 7, vy: 0 }],
      hitboxes: [{ x: 30, y: 30, r: 29, dmg: 6.6, base: 50, growth: 18, angle: 60 }] },
    air: { name: 'Twin Pistols', desc: 'Head over heels, firing in every direction.', startup: 5, active: 14, recovery: 11,
      gravity: 0.7, hitboxes: [
        { x: 0, y: 32, r: 41, dmg: 1.1, base: 36, growth: 0, angle: 58, end: 14, hits: 3, every: 4 },
        { x: 0, y: 32, r: 44, dmg: 2.3, base: 47, growth: 13, angle: 56, start: 18 },
      ] },
    dive: { name: 'Black Longsword', desc: 'Throws it into the ground below him and comes down with it. Blades of light burst out where it lands.', startup: 9, active: 20, recovery: 18, cd: 60,
      noDrift: true, lunge: [{ frame: 1, vx: 0, vy: -4.5 }, { frame: 9, vx: 2.5, vy: 19 }],
      hitboxes: [{ x: 6, y: 4, r: 24, dmg: 7, base: 53, growth: 15, angle: 280 }] },
    m1: { name: 'Fire Staff', desc: 'Whirls a staff that burns at both ends over his head until it lifts him off the ground, hitting all the way up. Gets him back to the stage.', startup: 5, active: 14, recovery: 17, heavy: true, cd: 135,
      recoveryMove: true, gravity: 0.5, lunge: [{ frame: 5, vx: 3.4, vy: -14.8 }],
      hitboxes: [
        { x: 0, y: 60, r: 40, dmg: 1.6, base: 24, growth: 0, angle: 88, end: 14, hits: 3, every: 3 },
        { x: 0, y: 58, r: 43, dmg: 4, base: 49, growth: 18, angle: 82, start: 16 },
      ] },
    m2: { name: 'Chain Sticks', desc: 'Grab. Throws the chain around them, whirls them overhead and brings them down with everything it carries. Goes through blocks.', startup: 8, active: 5, recovery: 23, heavy: true, cd: 240,
      gravity: 0.3, lunge: [{ frame: 1, vx: 5, vy: 0 }], grab: 'm2t', hitboxes: [reach(24, 38, 23), reach(58, 38, 18)] },
    m2t: { name: 'Chain Sticks', desc: 'Once around, and down.', startup: 40, active: 2, recovery: 15, heavy: true,
      gravity: 0.05, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hold: [[1, 46, 6], [8, 42, 10], [13, 40, 46], [18, 6, 104], [23, -46, 62], [28, -20, 104], [33, 24, 108], [36, 46, 60], [39, 50, 0], [41, 50, 4]],
      hitboxes: [hurt(9, 2), hurt(24, 2), { ...hurt(41, 7.4), base: 52, growth: 30, angle: 70 }] },
    m3: { name: 'Long Gun', desc: 'A gun longer than he is. It hums, everything goes quiet, and a blue shot is across the stage. The kick pushes him back.', startup: 16, active: 2, recovery: 22, heavy: true, cd: 250,
      gravity: 0.3, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 16, vx: -6, vy: 0 }],
      projectile: { frame: 16, speed: 25, r: 15, dmg: 8, base: 48, growth: 28, angle: 52, life: 34, max: 1 },
      hitboxes: [] },
    m4: { name: 'Greatsword', desc: 'Finisher. As broad as he is, and it catches fire on the way down. Every weapon left in the air strikes with it. Hold 4 to charge: stronger, and full it breaks a block.', startup: 15, active: 5, recovery: 27, heavy: true, cd: 345,
      gravity: 0.15, noDrift: true, charge: { at: 11, max: 50, power: 0.34 }, lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 14, vx: 7, vy: 0 }],
      hitboxes: [{ x: 48, y: 44, r: 37, dmg: 15.5, base: 36, growth: 142, angle: 36 }, { x: 98, y: 32, r: 30, dmg: 13.5, base: 35, growth: 130, angle: 36 }] },
    ult: { name: 'Choose Your Weapon', desc: 'Ultimate. Throws a trident straight ahead. Whoever it pins sees what else he brought. If he misses, that was it. If he hits, it is over, whatever their %.', startup: 52, active: 10, recovery: 34, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 80, gravity: 0, noDrift: true, grab: 'ult2',
      lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [reach(38, 44, 42), reach(110, 44, 34), reach(170, 44, 34), reach(230, 44, 34), reach(290, 44, 34), reach(350, 44, 34), reach(400, 44, 34)] },
    // As final as KJ's: see ultimates.test.ts.
    ult2: cutscene('Choose Your Weapon', 'He chose all of them.', 52, SCENE, { dmg: 100, base: 460, growth: 0, angle: 10 }),
  },
  flow: 1,
  links: { J: 'JWS134', W: 'D3', S: 'J1', X: 'W3', D: 'X4', 1: 'D4', 2: 'WS4', 3: 'D4' },
  mark: { name: 'Left Behind', desc: 'Every different weapon that hits them, the plain attacks too, stays in the air around them, three at most. Greatsword drives them all home.', dmg: 1.6, kb: 0.04, all: true },
  hooks: {},
  cpu: {
    ult: 420,
    preferredDist: 80,
    aggression: 0.6,
    dodgeChance: 0.3,
    favorites: [
      { move: 0, range: 58 }, { move: 1, range: 44, height: 95 }, { move: 2, range: 76 }, { move: 3, range: 460 }, { move: 4, range: 110 },
    ],
  },
  combos: [
    { name: 'One of each', keys: 'J J J J 4', from: 0, to: 100, hits: 6 },
    { name: 'Take your pick', keys: '2 S+J J 4', from: 0, to: 100, hits: 6 },
    { name: 'The whole rack', keys: 'S+J J J J W+J 3 4', from: 0, to: 100, hits: 8 },
  ],
  ezCombos: [
    { name: 'One of each', keys: 'J J J J 2 4', from: 0, to: 100, hits: 9 },
    { name: 'The whole rack', keys: 'S+J W+J J J J J 1 3 2 4', from: 0, to: 100, hits: 14 },
  ],
  sound: 'arsen',
});
