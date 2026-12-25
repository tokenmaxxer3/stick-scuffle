// Network soak: two rollback clients played by hard CPUs over a fake link with 100 ms one-way lag
// and ±30 ms jitter, for 5 minutes of game time per character. Fails on any desync.
// Usage: npm run soak [minutes]
import { createGame, starOf, step, type MatchConfig } from '../src/sim/sim';
import { IN_JUMP } from '../src/sim/constants';
import { checksum } from '../src/sim/checksum';
import { ROSTER } from '../src/sim/characters';
import { STAGES } from '../src/sim/stages';
import { RollbackSession, CHECK_EVERY, type NetMsg } from '../src/net/rollback';
import { Cpu } from '../src/game/cpu';

const MINUTES = Number(process.argv[2] ?? 5);
const FRAMES = MINUTES * 3600;
const LAG = 6; // frames (100 ms)
const JITTER = 2; // frames (±33 ms)

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let failed = false;
for (let c = 0; c < ROSTER.length; c++) {
  const opp = (c + 1) % ROSTER.length;
  const cfg: MatchConfig = { stage: c % STAGES.length, stocks: 0, timer: false, weapons: true, ez: c % 2 === 1, breakouts: c % 6, seed: 900 + c, players: [{ char: c, color: 0 }, { char: opp, color: 1 }] };
  const r = mulberry(77 + c);
  const queue: { at: number; to: number; from: number; msg: NetMsg }[] = [];
  const lastAt = [0, 0];
  let tick = 0;
  const sessions = [0, 1].map((me) => new RollbackSession(createGame(cfg), 2, me, 2, (msg) => {
    const to = 1 - me;
    // In order per link, like a WebSocket.
    const at = Math.max(lastAt[me], tick + LAG - JITTER + Math.floor(r() * (2 * JITTER + 1)));
    lastAt[me] = at;
    queue.push({ at, to, from: me, msg: structuredClone(msg) });
    queue.sort((x, y) => x.at - y.at);
  }));
  const cpus = [0, 1].map((i) => new Cpu(i, 2, 31 * c + i));
  const t0 = performance.now();
  while (Math.min(sessions[0].frame, sessions[1].frame) < FRAMES && tick < FRAMES * 2) {
    while (queue.length && queue[0].at <= tick) {
      const q = queue.shift()!;
      sessions[q.to].receive(q.msg, q.from);
    }
    // Now and then each of them has seen enough of a cutscene, so that some are skipped and some are not.
    sessions.forEach((x, i) => x.tick(cpus[i].input(x.state) | (starOf(x.state) && (tick + i * 200) % 900 < 3 ? IN_JUMP : 0)));
    tick++;
  }
  // Every client agrees at every exchanged checksum, and with a plain replay of the confirmed inputs.
  const len = Math.min(sessions[0].confirmed, sessions[1].confirmed) + 1;
  const plain = createGame(cfg);
  const plainChecks = new Map<number, number>();
  let hits = 0, scenes = 0, skipped = 0;
  for (let f = 0; f < len; f++) {
    const ev: { kind: string }[] = [], at = starOf(plain)?.moveFrame;
    step(plain, [sessions[0].inputs[0][f], sessions[0].inputs[1][f]], ev as never);
    hits += ev.filter((e) => e.kind === 'hit').length;
    scenes += ev.filter((e) => e.kind === 'scene').length;
    if (at && (starOf(plain)?.moveFrame ?? 0) > at + 1) skipped++;
    if (f % CHECK_EVERY === 0 && f > 0) plainChecks.set(f, checksum(plain));
  }
  let compared = 0, mismatches = 0;
  for (const [f, h] of sessions[0].localChecks) {
    if (!plainChecks.has(f)) continue;
    compared++;
    if (h !== plainChecks.get(f) || sessions[1].localChecks.get(f) !== h) mismatches++;
  }
  const desync = sessions.map((x) => x.desyncFrame).filter((d) => d !== null);
  const ok = desync.length === 0 && mismatches === 0 && compared > 0 && len >= FRAMES - 60;
  failed ||= !ok;
  const st = sessions.map((x) => x.stats);
  console.log(
    `${ROSTER[c].name.padEnd(5)} vs ${ROSTER[opp].name.padEnd(5)} ${(len / 3600).toFixed(1)} min, ${hits} hits, ${skipped} of ${scenes} cutscenes skipped, ` +
    `${compared} checksums compared, ${mismatches} mismatches, desync ${desync.length ? desync.join(',') : 'none'}, ` +
    `rollback max ${Math.max(st[0].rollbackMax, st[1].rollbackMax)}, stalls ${st[0].stalls + st[1].stalls}, skips ${st[0].skips + st[1].skips} ` +
    `(${((performance.now() - t0) / 1000).toFixed(1)} s) ${ok ? 'ok' : 'FAILED'}`,
  );
}
process.exit(failed ? 1 : 0);
