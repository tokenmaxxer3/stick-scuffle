// Tries out key sequences on a victim who does nothing and lists the ones that work from 0 to 100 %, by fighter.
// Usage: npx vite-node scripts/combosearch.ts [fighter] [most keys]
import { createGame, step } from '../src/sim/sim';
import { PHASE, ST, IN_ATTACK, IN_DOWN, IN_MOVES, IN_UP } from '../src/sim/constants';
import { ROSTER } from '../src/sim/characters';
import type { GameState } from '../src/sim/types';

const KEYS: Record<string, number> = { J: IN_ATTACK, 'W+J': IN_UP | IN_ATTACK, 'S+J': IN_DOWN | IN_ATTACK, 1: IN_MOVES[0], 2: IN_MOVES[1], 3: IN_MOVES[2], 4: IN_MOVES[3] };
function setup(char: number, pct: number): GameState {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = -70; a.facing = 1; v.facing = -1; v.percent = pct; a.guts = v.guts = 0;
  return s;
}
/** Every key has to land as part of one combo. Returns its damage, or 0. */
function run(char: number, keys: string[], pct: number, late: number) {
  const s = setup(char, pct), a = s.fighters[0], v = s.fighters[1];
  let i = 0, wait = 0, move = -1, frame = 0, armed = true, dmg = 0, landed = 0;
  for (let t = 0; t < 420; t++) {
    if (a.moveFrame < frame || a.move !== move) armed = true;
    frame = a.moveFrame; move = a.move;
    let inp = 0;
    if (i < keys.length && (i === 0 || (armed && a.state === ST.ATTACK && a.moveHit))) {
      if (wait++ >= (i ? late : 0)) { inp = KEYS[keys[i++]]; wait = 0; armed = false; if (i === 1) armed = true; }
    }
    const before = v.comboCount;
    step(s, [inp, 0], null);
    if (v.comboCount > before) { dmg = v.comboDmg; if (i === keys.length && a.moveHit && armed) landed = 1; }
    if (v.comboCount < before && before > 0) break;
  }
  return i === keys.length && landed ? dmg : 0;
}
const only = process.argv[2], most = Number(process.argv[3] ?? 6);
for (const ch of ROSTER) {
  if (only && only !== 'all' && ch.id !== only) continue;
  const c = ROSTER.indexOf(ch), found: { keys: string[]; dmg: number }[] = [];
  const grow = (keys: string[]) => {
    if (keys.length) {
      const all = [0, 50, 100].flatMap((p) => [0, 6].map((l) => run(c, keys, p, l)));
      if (!all.every(Boolean)) return;
      found.push({ keys, dmg: all[0] });
    }
    if (keys.length >= most || keys.at(-1) === '4') return;
    for (const k of Object.keys(KEYS)) grow([...keys, k]);
  };
  grow([]);
  const ends = found.filter((f) => f.keys.at(-1) === '4').sort((a, b) => b.dmg - a.dmg);
  console.log(`\n${ch.name}: ${found.length} sequences, ${ends.length} with the finisher`);
  for (const f of ends.slice(0, 14)) console.log(`  ${f.dmg.toFixed(0).padStart(3)}%  ${f.keys.join(' ')}`);
  console.log(`  short: ${found.filter((f) => f.keys.length === 2).map((f) => f.keys.join('>')).join('  ')}`);
}
