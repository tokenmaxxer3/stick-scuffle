import { cutscene, defineCharacter, hurt, reach } from './define';

/** Frames Evenfall takes once it has caught somebody. All of it happens on the stage (render/catches.ts): there is no cutscene behind it. */
export const EVENFALL = 132;

// Vesper: two blades and no patience. The katana cuts, the short one in his other hand opens the way for it.
// Mechanics: the only one who can break somebody's stance (see CharacterDef.stance): hits close together wear it down, blocked ones
// and caught ones most of all. Broken, they are on their knees, and his next attack is Lights Out. So he wants to stay on them.
export default defineCharacter({
  id: 'vesper',
  name: 'Vesper',
  title: 'The last light',
  playstyle: 'Two blades that never stop. Stay on them and their stance breaks, even through a block. Then finish it.',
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
    a1: { name: 'First Dark', desc: 'The katana, from the hip to the shoulder. Keep pressing for the next one.', startup: 3, active: 2, recovery: 8, next: 'a2',
      hitboxes: [{ x: 30, y: 42, r: 18, dmg: 2.4, base: 40, growth: 3, angle: 20, push: 0.14 }] },
    a2: { name: 'Splinter', desc: 'The short blade comes back the other way, in the same breath.', startup: 4, active: 2, recovery: 9, next: 'a3',
      lunge: [{ frame: 1, vx: 3.5, vy: 0 }],
      hitboxes: [{ x: 33, y: 38, r: 19, dmg: 2.7, base: 42, growth: 3, angle: 24, push: 0.14 }] },
    a3: { name: 'Kickstart', desc: 'A heel in the stomach, to make room for both of them.', startup: 5, active: 3, recovery: 11, next: 'a4',
      lunge: [{ frame: 2, vx: 4, vy: 0 }],
      hitboxes: [{ x: 28, y: 32, r: 21, dmg: 3.2, base: 44, growth: 3, angle: 26, push: 0.14 }] },
    a4: { name: 'Crossfade', desc: 'Spins once and lets both blades go through the same place. Throws them up.', startup: 8, active: 3, recovery: 18, cd: 60,
      hitboxes: [{ x: 36, y: 40, r: 32, dmg: 5.6, base: 51, growth: 16, angle: 82 }] },
    up: { name: 'Skyline', desc: 'Both blades rip upward from the ground, and take both of you into the air.', startup: 6, active: 4, recovery: 16, cd: 95,
      hitboxes: [{ x: 24, y: 55, r: 28, dmg: 4.6, base: 51, growth: 8, angle: 86, pull: true }] },
    low: { name: 'Low Sun', desc: 'Spins on one hand with the katana flat over the ground. Takes their feet away.', startup: 8, active: 4, recovery: 17, cd: 70, duck: 0.55,
      hitboxes: [{ x: 26, y: 12, r: 21, dmg: 5.4, base: 49, growth: 9, angle: 78 }, { x: 56, y: 11, r: 18, dmg: 5.4, base: 49, growth: 9, angle: 78 }] },
    rush: { name: 'Blackout', desc: 'Out of a dash: he is gone for a moment, and his blade is already through.', startup: 7, active: 8, recovery: 19, cd: 56,
      gravity: 0.35, noDrift: true, lunge: [{ frame: 1, vx: 7, vy: 0 }, { frame: 6, vx: 17, vy: 0 }, { frame: 15, vx: 5, vy: 0 }],
      hitboxes: [{ x: 26, y: 38, r: 27, dmg: 7, base: 51, growth: 20, angle: 70 }] },
    air: { name: 'Pinwheel', desc: 'Turns over once with a blade on either side.', startup: 5, active: 7, recovery: 13,
      hitboxes: [{ x: 8, y: 36, r: 43, dmg: 6, base: 48, growth: 15, angle: 58 }] },
    dive: { name: 'Sundown', desc: 'Point down, both hands on the grip, and black fire all the way to the ground.', startup: 9, active: 20, recovery: 18, cd: 60,
      noDrift: true, lunge: [{ frame: 1, vx: 0, vy: -4 }, { frame: 9, vx: 2, vy: 19 }],
      hitboxes: [{ x: 2, y: 2, r: 23, dmg: 7, base: 54, growth: 15, angle: 278 }] },
    m1: { name: 'Corona', desc: 'Spirals upward in a ring of black fire, both blades out. Gets him back to the stage.', startup: 6, active: 14, recovery: 17, heavy: true, cd: 140,
      recoveryMove: true, invulnFrom: 1, invulnTo: 6, gravity: 0.5, lunge: [{ frame: 6, vx: 4.4, vy: -16 }],
      hitboxes: [
        { x: 18, y: 34, r: 34, dmg: 3.6, base: 30, growth: 0, angle: 88, end: 9, hits: 1, every: 9 },
        { x: 4, y: 40, r: 36, dmg: 3.8, base: 50, growth: 15, angle: 82, start: 15 },
      ] },
    m2: { name: 'Not Yet', desc: 'Crosses his blades. Whoever strikes them is caught and answered at once, and it costs them half their stance. If nobody does, he cuts anyway.', startup: 14, active: 4, recovery: 20, heavy: true, cd: 230,
      gravity: 0.4, counter: { from: 2, to: 11, strike: 'm2t' }, lunge: [{ frame: 12, vx: 9, vy: 0 }],
      hitboxes: [{ x: 44, y: 40, r: 32, dmg: 7.6, base: 51, growth: 22, angle: 64 }] },
    m2t: { name: 'Not Yet', desc: 'He throws their blow aside and cuts through the opening.', startup: 5, active: 4, recovery: 16, heavy: true,
      invulnFrom: 1, invulnTo: 12, lunge: [{ frame: 1, vx: 10, vy: 0 }],
      hitboxes: [{ x: 40, y: 40, r: 40, dmg: 8, base: 52, growth: 20, angle: 72 }] },
    m3: { name: 'Already There', desc: 'Grab. Throws the short blade, and where it lands, he is. Goes through blocks.', startup: 11, active: 5, recovery: 24, heavy: true, cd: 260,
      gravity: 0.3, grab: 'm3t', hitboxes: [reach(28, 38, 22), reach(62, 38, 17), reach(96, 38, 16), reach(130, 38, 16)] },
    m3t: { name: 'Already There', desc: 'Three cuts before it has left them, and a kick straight up.', startup: 28, active: 2, recovery: 16, heavy: true,
      gravity: 0.05, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }, { frame: 3, vx: 26, vy: 0 }, { frame: 6, vx: 0, vy: 0 }], // he goes to them, not they to him
      hold: [[2, 102, 6], [3, 102, 6], [6, 30, 8], [14, 34, 10], [22, 32, 16], [29, 32, 24]],
      hitboxes: [hurt(13, 3), { ...hurt(29, 8), base: 54, growth: 28, angle: 74 }] },
    m4: { name: 'Dead of Night', desc: 'Finisher. The katana catches fire, black, and comes down on everything in front of him.', startup: 17, active: 4, recovery: 30, heavy: true, cd: 365,
      gravity: 0.15, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [{ x: 42, y: 34, r: 36, dmg: 14, base: 36, growth: 128, angle: 40 }, { x: 80, y: 26, r: 23, dmg: 10, base: 34, growth: 96, angle: 42 }] },
    // Reached with any attack once their stance is broken: see `openTo` in sim.ts.
    m4t: { name: 'Lights Out', desc: 'Only once their stance is broken, with any attack. The short blade holds them, the katana ends it. Nobody slips out of this one.', startup: 24, active: 2, recovery: 24, heavy: true, final: true,
      gravity: 0, noDrift: true, invulnFrom: 1, invulnTo: 26, lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hold: [[2, 54, 2], [6, 38, 8], [22, 40, 12], [26, 48, 6]],
      hitboxes: [{ ...hurt(25, 15), base: 44, growth: 128, angle: 34 }] },
    ult: { name: 'Evenfall', desc: 'Ultimate. The sun goes black, and he goes through whoever is in front of him, faster than anybody can see. Then he cuts the sky open over them. If he catches nobody, the light comes back.', startup: 54, active: 6, recovery: 38, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 74, gravity: 0, noDrift: true, grab: 'ult2', lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [34, 78, 122, 166, 210, 254, 298].map((x) => reach(x, 40, 30)) },
    // As final as KJ's: see ultimates.test.ts. It is over before anybody would think of skipping it.
    ult2: { ...cutscene('Evenfall', 'Thirteen cuts, one heartbeat, and the sky in two.', EVENFALL, 0, { dmg: 100, base: 460, growth: 0, angle: 16 }), hold: [[EVENFALL - 20, 52, 12]] },
  },
  stance: { name: 'Stance', desc: 'Only Vesper can break one. Everything he lands but the finisher wears it down, blocked hits even more, and it comes back once he leaves them alone. Broken, they are on their knees, and his next attack is Lights Out.', max: 39 },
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
    { name: 'Lights flicker', keys: 'J J J 3 1 4', from: 0, to: 100, hits: 6 },
    { name: 'Already behind you', keys: '3 S+J W+J 2 4', from: 0, to: 100, hits: 6 },
    { name: 'Long way down', keys: 'W+J J J J J 3 1 4', from: 0, to: 100, hits: 8 },
  ],
  ezCombos: [
    { name: 'Lights flicker', keys: 'J J J J 3 4', from: 0, to: 100, hits: 6 },
    { name: 'All night long', keys: 'S+J W+J J J J J 3 2 1 4', from: 0, to: 100, hits: 10 },
  ],
  sound: 'vesper',
});
