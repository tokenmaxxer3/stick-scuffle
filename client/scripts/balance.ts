// Headless balance check: hard CPU vs hard CPU for every pairing of characters.
// Usage: npm run balance [-- matchesPerPairing]   Fails (exit 1) if any pairing is worse than 65/35.
import { fork } from 'node:child_process';
import { createGame, step } from '../src/sim/sim';
import { ROSTER } from '../src/sim/characters';
import { STAGES } from '../src/sim/stages';
import { PHASE } from '../src/sim/constants';
import { Cpu } from '../src/game/cpu';

const PER_PAIR = Number(process.argv[2] ?? 100);
const LIMIT = 0.65;
const MAX_FRAMES = 60 * 60 * 8; // matches still going after 8 minutes are decided by stocks, then %

interface Result { winner: number; frames: number; timeout: boolean }

/** One match; returns the winning character index (-1 for a draw). */
function play(a: number, b: number, n: number): Result {
  const swap = n % 2 === 1; // alternate sides
  const chars = swap ? [b, a] : [a, b];
  const seed = 1000 + n * 7919 + a * 131 + b * 17;
  const s = createGame({ stage: Math.floor(n / 2) % STAGES.length, stocks: 3, timer: false, weapons: false, seed, players: chars.map((c, i) => ({ char: c, color: i })) });
  const cpus = [new Cpu(0, 2, seed * 2 + 1), new Cpu(1, 2, seed * 2 + 2)];
  while (s.phase !== PHASE.OVER && s.frame < MAX_FRAMES) step(s, [cpus[0].input(s), cpus[1].input(s)], null);
  if (s.phase === PHASE.OVER) return { winner: s.winner >= 0 ? chars[s.winner] : -1, frames: s.frame, timeout: false };
  const [f0, f1] = s.fighters;
  const w = f0.stocks !== f1.stocks ? (f0.stocks > f1.stocks ? 0 : 1) : f0.percent !== f1.percent ? (f0.percent < f1.percent ? 0 : 1) : -1;
  return { winner: w >= 0 ? chars[w] : -1, frames: s.frame, timeout: true };
}

interface Tally { wa: number; wb: number; draws: number; frames: number; timeouts: number }

function playPair(a: number, b: number): Tally {
  const t: Tally = { wa: 0, wb: 0, draws: 0, frames: 0, timeouts: 0 };
  for (let n = 0; n < PER_PAIR; n++) {
    const r = play(a, b, n);
    if (r.winner === a) t.wa++;
    else if (r.winner === b) t.wb++;
    else t.draws++;
    t.frames += r.frames;
    if (r.timeout) t.timeouts++;
  }
  return t;
}

// Each pairing runs in its own process: this script starts itself again with the two character indices.
if (process.argv[3]) {
  process.send!(playPair(Number(process.argv[3]), Number(process.argv[4])), () => process.exit(0));
} else main();

async function main() {
  const pairs = ROSTER.flatMap((_, a) => ROSTER.slice(a + 1).map((_, k) => [a, a + 1 + k]));
  const t0 = Date.now();
  const tallies = await Promise.all(pairs.map(([a, b]) => new Promise<Tally>((resolve, reject) => {
    const child = fork(process.argv[1], [String(PER_PAIR), String(a), String(b)]);
    child.once('message', (t) => resolve(t as Tally));
    child.once('exit', (code) => { if (code) reject(new Error(`pairing ${a}-${b} crashed`)); });
  })));
  const names = ROSTER.map((c) => c.name);
  const rows: string[] = [];
  let worst = 0.5;
  let failed = false;
  const wins = ROSTER.map(() => 0);
  const games = ROSTER.map(() => 0);
  pairs.forEach(([a, b], i) => {
    const { wa, wb, draws, frames, timeouts } = tallies[i];
    const decided = Math.max(1, wa + wb);
    const share = wa / decided;
    const off = Math.max(share, 1 - share);
    worst = Math.max(worst, off);
    if (off > LIMIT) failed = true;
    wins[a] += wa; wins[b] += wb; games[a] += decided; games[b] += decided;
    rows.push(`${`${names[a]} vs ${names[b]}`.padEnd(16)} ${String(wa).padStart(3)} - ${String(wb).padEnd(3)} ${(share * 100).toFixed(0).padStart(3)}% / ${((1 - share) * 100).toFixed(0).padStart(3)}%  draws ${draws}  timeouts ${timeouts}  avg ${(frames / PER_PAIR / 60).toFixed(0)}s  ${off > LIMIT ? 'OUT OF RANGE' : 'ok'}`);
  });
  console.log(`Hard CPU vs hard CPU, ${PER_PAIR} matches per pairing (3 stocks, no timer, sides alternate, all stages)\n`);
  console.log(rows.join('\n'));
  console.log(`\nOverall win rate: ${ROSTER.map((c, i) => `${c.name} ${((wins[i] / Math.max(1, games[i])) * 100).toFixed(0)}%`).join(', ')}`);
  console.log(`Worst pairing: ${(worst * 100).toFixed(0)}/${(100 - worst * 100).toFixed(0)} (limit 65/35). ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(failed ? 1 : 0);
}
