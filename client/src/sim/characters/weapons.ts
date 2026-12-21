import type { Hitbox, MoveDef } from '../types';

// The ability on 5 while holding a weapon: w1 sword, w2 hammer, w3 gun; and the gun's shot on J. The same for every fighter.
const none = { x: 0, y: 0, r: 0, base: 0, growth: 0, angle: 0 };
const catchBox: Hitbox = { x: 44, y: 38, r: 22, dmg: 0, base: 0, growth: 0, angle: 0 };

export const WEAPON_MOVES: Record<string, MoveDef> = {
  w1: { name: 'Impale', desc: 'Lunges sword first. Whoever it catches is run through the stomach, then kicked off the blade. Goes through blocks.', startup: 10, active: 7, recovery: 24, pose: 'thrust', heavy: true, cd: 360,
    gravity: 0.2, lunge: [{ frame: 5, vx: 13, vy: 0 }], grab: 'w1t', hitboxes: [catchBox] },
  w1t: { name: 'Impale', desc: 'The sword goes in, then a kick.', startup: 26, active: 4, recovery: 16, pose: 'impale', heavy: true,
    gravity: 0.1, noDrift: true, hold: [[1, 44, 4], [6, 40, 12], [24, 40, 12], [27, 46, 10]],
    hitboxes: [{ ...none, start: 3, dmg: 6 }, { ...none, start: 14, dmg: 2 }, { ...none, start: 27, dmg: 8, base: 48, growth: 92, angle: 32 }] },
  w2: { name: 'Earthshaker', desc: 'Leaps and brings the hammer down on both sides. Breaks any block.', startup: 16, active: 5, recovery: 26, pose: 'slam', heavy: true, cd: 420,
    breaks: true, lunge: [{ frame: 3, vx: 5, vy: -9 }, { frame: 15, vx: 2, vy: 16 }],
    hitboxes: [{ x: 32, y: 14, r: 32, dmg: 11, base: 44, growth: 48, angle: 66 }, { x: -20, y: 14, r: 26, dmg: 9, base: 44, growth: 40, angle: 114 }] },
  w3: { name: 'Pistol Whip', desc: 'Cracks them with the grip. Needs no bullets.', startup: 7, active: 4, recovery: 18, pose: 'bigpunch', heavy: true, cd: 300,
    hitboxes: [{ x: 40, y: 46, r: 24, dmg: 9, base: 40, growth: 60, angle: 50 }] },
  shot: { name: 'Shot', desc: 'Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again.', startup: 1, active: 1, recovery: 12, pose: 'shoot', cd: 10,
    aimed: true, hitboxes: [], projectile: { frame: 1, speed: 20, r: 5, dmg: 5, base: 14, growth: 16, angle: 0, life: 45, max: 6 } },
};
