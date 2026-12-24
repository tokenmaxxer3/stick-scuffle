import { cutscene, defineCharacter, reach } from './define';
import kj from './kj';

/** Frames the One Breath cutscene lasts. render/scenes/sen.ts and its score are cut to this length. */
export const SCENE = 1260;

// Sen: stands still until it is over, and it is over in one cut. So far only his ultimate is his own.
// shortcut: every other move is borrowed from KJ, until the owner has seen the ultimate; that is why ROSTER only has him while developing.
export default defineCharacter({
  ...kj,
  id: 'sen',
  name: 'Sen',
  title: 'The held breath',
  playstyle: 'Not finished: only the ultimate is his. Everything else is borrowed from KJ.',
  body: { headR: 9.8, neck: 3, torso: 26, upperArm: 13.5, foreArm: 13.5, thigh: 16.5, shin: 15.5, line: 4.3, accessory: 'sen' },
  moves: {
    ...kj.moves,
    ult: { name: 'One Breath', desc: 'Ultimate. One cut from where he stands, longer than any sword. If it misses, that was it. Whoever it touches has as long as he can hold his breath.', startup: 52, active: 4, recovery: 38, heavy: true,
      ult: true, invulnFrom: 1, invulnTo: 72, gravity: 0, noDrift: true, grab: 'ult2', lunge: [{ frame: 1, vx: 0, vy: 0 }],
      hitboxes: [30, 74, 118, 162, 206, 250, 294, 338].map((x) => reach(x, 40, 28)) },
    ult2: cutscene('One Breath', 'It was over before the sword was back where it belongs.', 58, SCENE, { dmg: 100, base: 460, growth: 0, angle: 20 }),
  },
  cpu: { ...kj.cpu, ult: 340 },
});
