import { defineCharacter } from './define';
import { ATTACKS, RUN, STAND } from './poses';

// Ace: the all-rounder and the tuning baseline for everyone else.
export default defineCharacter({
  id: 'ace',
  name: 'Ace',
  playstyle: 'All-rounder with a counter. Good at everything, best at nothing.',
  bars: { speed: 3, power: 3, weight: 3, range: 3 },
  stats: {
    weight: 1.0, runSpeed: 6.2, runAccel: 0.9, friction: 0.7,
    airSpeed: 5.0, airAccel: 0.45, airFriction: 0.08,
    jumpVel: 14.2, shortHopVel: 9.4, airJumpVel: 12.8,
    gravity: 0.62, maxFall: 11, fastFall: 16, airJumps: 2,
    width: 28, height: 64,
  },
  body: { headR: 9, neck: 3, torso: 24, upperArm: 13, foreArm: 13, thigh: 15, shin: 15, line: 4, accessory: 'headband' },
  poses: { idle: STAND, run: RUN, attacks: ATTACKS },
  moves: {},
  hooks: {},
  cpu: { preferredDist: 90, aggression: 0.6, dodgeChance: 0.3, favorites: [] },
  combos: [],
  sound: 'ace',
});
