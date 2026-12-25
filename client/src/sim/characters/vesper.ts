import { cutscene, defineCharacter, hurt, reach } from './define';

/** Frames the Evenfall cutscene lasts. render/scenes/vesper.ts and its score are cut to this length. */
export const SCENE = 1320;

// Vesper: catches what comes at him with a short, notched blade, and never lets them stand still for long. The sword in the case on
// his back only comes out when it is over.
// Mechanics: the only one who can break somebody's stance (see CharacterDef.stance): hits close together wear it down, blocked ones
// and caught ones most of all. Broken, they are on their knees, and his next attack is Last Bell. So he wants to stay on them.
export default defineCharacter({
  id: 'vesper',
  name: 'Vesper',
  title: 'The evening bell',
  playstyle: 'Stays on you until you break. Hits in quick succession wear down your stance, even through a block. Once it breaks, your next attack is the Last Bell.',
  bars: { speed: 3, power: 3, weight: 3, range: 2 },
  stats: {
    weight: 1.02, runSpeed: 7.1, runAccel: 0.95, dashSpeed: 18, friction: 0.76,
    airSpeed: 5.3, airAccel: 0.42, airFriction: 0.08,
    jumpVel: 14.4, shortHopVel: 9.4, airJumpVel: 13,
    gravity: 0.69, maxFall: 12, fastFall: 17.5, airJumps: 2,
    width: 27, height: 66,
  },
  body: { headR: 9.9, neck: 3, torso: 25.5, upperArm: 13, foreArm: 13, thigh: 16, shin: 15.5, line: 4.6, accessory: 'vesper' },
  moves: {
    a1: { name: 'Latch', desc: 'A short cut from the elbow. Keep pressing for the next one.', startup: 3, active: 2, recovery: 8, next: 'a2',
      hitboxes: [{ x: 30, y: 42, r: 18, dmg: 2.4, base: 40, growth: 3, angle: 20, push: 0.14 }] },
    a2: { name: 'Notch', desc: 'Back again with the teeth of the blade, which catch on whatever they hold up.', startup: 4, active: 2, recovery: 9, next: 'a3',
      lunge: [{ frame: 1, vx: 3.5, vy: 0 }],
      hitboxes: [{ x: 33, y: 38, r: 19, dmg: 2.7, base: 42, growth: 3, angle: 24, push: 0.14 }] },
    a3: { name: 'Knock', desc: 'A knee, where the guard was a moment ago.', startup: 5, active: 3, recovery: 11, next: 'a4',
      lunge: [{ frame: 2, vx: 4, vy: 0 }],
      hitboxes: [{ x: 28, y: 32, r: 21, dmg: 3.2, base: 44, growth: 3, angle: 26, push: 0.14 }] },
    a4: { name: 'Quarter Past', desc: 'All the way around, with the case on his back swinging after him. Throws them up.', startup: 8, active: 3, recovery: 18, cd: 60,
      hitboxes: [{ x: 36, y: 40, r: 32, dmg: 5.6, base: 51, growth: 16, angle: 82 }] },
    up: { name: 'Lych Gate', desc: 'Opens upward, from the knee to over his head, and takes both of you into the air.', startup: 6, active: 4, recovery: 16, cd: 95,
      hitboxes: [{ x: 24, y: 55, r: 28, dmg: 4.6, base: 51, growth: 8, angle: 86, pull: true }] },
    low: { name: 'Doorstep', desc: 'Drops onto one hand and sweeps the case along the ground. Takes their feet away.', startup: 8, active: 4, recovery: 17, cd: 70, duck: 0.55,
      hitboxes: [{ x: 26, y: 12, r: 21, dmg: 5.4, base: 49, growth: 9, angle: 78 }, { x: 56, y: 11, r: 18, dmg: 5.4, base: 49, growth: 9, angle: 78 }] },
    rush: { name: 'Late Visitor', desc: 'Out of a dash: the shoulder first, the blade right behind it.', startup: 7, active: 8, recovery: 19, cd: 56,
      gravity: 0.35, noDrift: true, lunge: [{ frame: 1, vx: 7, vy: 0 }, { frame: 6, vx: 17, vy: 0 }, { frame: 15, vx: 5, vy: 0 }],
      hitboxes: [{ x: 26, y: 38, r: 27, dmg: 7, base: 51, growth: 20, angle: 70 }] },
    air: { name: 'Swing', desc: 'Turns over once like a bell, blade out.', startup: 5, active: 7, recovery: 13,
      hitboxes: [{ x: 8, y: 36, r: 43, dmg: 6, base: 48, growth: 15, angle: 58 }] },
    dive: { name: 'Dead Weight', desc: 'Swings the case under his feet and rides it down.', startup: 9, active: 20, recovery: 18, cd: 60,
      noDrift: true, lunge: [{ frame: 1, vx: 0, vy: -4 }, { frame: 9, vx: 2, vy: 19 }],
      hitboxes: [{ x: 2, y: 2, r: 23, dmg: 7, base: 54, growth: 15, angle: 278 }] },
    m1: { name: 'Bell Rope', desc: 'The hook goes up, and he goes after it, blade first. Gets him back to the stage.', startup: 6, active: 14, recovery: 17, heavy: true, cd: 140,
      recoveryMove: true, invulnFrom: 1, invulnTo: 6, gravity: 0.5, lunge: [{ frame: 6, vx: 4.4, vy: -16 }],
      hitboxes: [
        { x: 18, y: 34, r: 34, dmg: 3.6, base: 30, growth: 0, angle: 88, end: 9, hits: 1, every: 9 },
        { x: 4, y: 40, r: 36, dmg: 3.8, base: 50, growth: 15, angle: 82, start: 15 },
      ] },
    m2: { name: 'Stand Fast', desc: 'Holds the blade up, teeth out. Whoever strikes it is caught and answered at once, and it costs them half their stance. If nobody does, he cuts anyway.', startup: 14, active: 4, recovery: 20, heavy: true, cd: 230,
      gravity: 0.4, counter: { from: 2, to: 11, strike: 'm2t' }, lunge: [{ frame: 12, vx: 9, vy: 0 }],
      hitboxes: [{ x: 44, y: 40, r: 32, dmg: 7.6, base: 51, growth: 22, angle: 64 }] },
    m2t: { name: 'Stand Fast', desc: 'He turns their blade away and cuts along it.', startup: 5, active: 4, recovery: 16, heavy: true,
      invulnFrom: 1, invulnTo: 12, lunge: [{ frame: 1, vx: 10, vy: 0 }],
      hitboxes: [{ x: 40, y: 40, r: 40, dmg: 8, base: 52, growth: 20, angle: 72 }] },
    m3: { name: 'Come Here', desc: 'Grab. Throws the hook on its rope, farther than anybody can reach, and pulls them in. Goes through blocks.', startup: 11, active: 5, recovery: 24, heavy: true, cd: 260,
      gravity: 0.3, grab: 'm3t', hitboxes: [reach(28, 38, 22), reach(62, 38, 17), reach(96, 38, 16), reach(130, 38, 16)] },
    m3t: { name: 'Come Here', desc: 'Off their feet, onto his knee, and away over the case.', startup: 28, active: 2, recovery: 16, heavy: true,
      gravity: 0.05, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hold: [[2, 100, 12], [12, 26, 10], [17, 28, 14], [24, 6, 62], [29, 34, 22]],
      hitboxes: [hurt(13, 3), { ...hurt(29, 8), base: 54, growth: 28, angle: 74 }] },
    m4: { name: 'Closing Time', desc: 'Finisher. Both hands on the case, all the way over his head, and down. The sword inside it hums.', startup: 17, active: 4, recovery: 30, heavy: true, cd: 365,
      gravity: 0.15, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [{ x: 42, y: 34, r: 36, dmg: 14, base: 36, growth: 128, angle: 40 }, { x: 80, y: 26, r: 23, dmg: 10, base: 34, growth: 96, angle: 42 }] },
    // Reached with any attack once their stance is broken: see `openTo` in sim.ts.
    m4t: { name: 'Last Bell', desc: 'Only once their stance is broken, with any attack. He opens the case for a single stroke, and shuts it again. Nobody slips out of this one.', startup: 38, active: 2, recovery: 24, heavy: true, final: true,
      gravity: 0, noDrift: true, invulnFrom: 1, invulnTo: 40, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hold: [[2, 60, 2], [8, 48, 2], [40, 48, 2]],
      hitboxes: [{ ...hurt(39, 15), base: 44, growth: 128, angle: 34 }] },
    ult: { name: 'Evenfall', desc: 'Ultimate. He draws the sword he carries, and its shadow falls over everybody in front of him. If it misses, he puts it away again. Whoever it falls on sees the sun go out.', startup: 54, active: 6, recovery: 38, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 74, gravity: 0, noDrift: true, grab: 'ult2', lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [34, 78, 122, 166, 210, 254, 298].map((x) => reach(x, 40, 30)) },
    // As final as KJ's: see ultimates.test.ts.
    ult2: cutscene('Evenfall', 'It gets dark every evening. Today it is his doing at noon.', 60, SCENE, { dmg: 100, base: 460, growth: 0, angle: 16 }),
  },
  stance: { name: 'Stance', desc: 'Only Vesper can break one. Everything he lands but the finisher wears it down, blocked hits even more, and it comes back once he leaves them alone. Broken, they are on their knees, and his next attack is Last Bell.', max: 36 },
  flow: 2,
  links: { J: 'JWS123', W: 'J23', S: 'W13', X: 'J1', D: 'J2', 1: 'X4', 2: 'J34', 3: 'S14' },
  hooks: {},
  cpu: {
    ult: 300,
    preferredDist: 42,
    aggression: 0.72,
    dodgeChance: 0.3,
    favorites: [
      { move: 0, range: 46 }, { move: 1, range: 40, height: 95 }, { move: 2, range: 70 }, { move: 3, range: 130 }, { move: 4, range: 76 },
    ],
  },
  combos: [
    { name: 'Knock first', keys: 'J J J 3 1 4', from: 0, to: 100, hits: 6 },
    { name: 'Look who is here', keys: '3 S+J W+J 2 4', from: 0, to: 100, hits: 6 },
    { name: 'Off the hinges', keys: 'W+J J J J J 3 1 4', from: 0, to: 100, hits: 8 },
  ],
  ezCombos: [
    { name: 'Knock first', keys: 'J J J J 3 4', from: 0, to: 100, hits: 6 },
    { name: 'Round the clock', keys: 'S+J W+J J J J J 3 2 1 4', from: 0, to: 100, hits: 10 },
  ],
  sound: 'vesper',
});
