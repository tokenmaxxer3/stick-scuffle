// Writes everything the README says about each fighter (weight, moves, damage, combos) from the game's own data.
// Usage: npx tsx scripts/readme.ts, in client/. Run it after every change in src/sim/characters.
import { readFileSync, writeFileSync } from 'node:fs';
import { ROSTER } from '../src/sim/characters';
import { moveGroups } from '../src/ui/movelist';

const FILE = new URL('../../README.md', import.meta.url), FROM = '<!-- fighters: written by client/scripts/readme.ts -->', TO = '<!-- end of fighters -->';
const percent = (d: string) => (d ? `${d.replaceAll(' × ', '×').replace('up to ', '')}%` : '–');

const text = ROSTER.map((ch) => {
  const [moves, attacks, , combos] = moveGroups(ch), out = [`### ${ch.name}`, '', `*${ch.title}.* ${ch.playstyle} Weight ${ch.stats.weight.toFixed(2)}, ${ch.stats.airJumps} air jump${ch.stats.airJumps === 1 ? '' : 's'}.`, ''];
  const own = ch.mark ?? ch.stance;
  if (own) out.push(`**${own.name}:** ${own.desc}`, '');
  out.push('| Press | Move | Damage | Cooldown | Goes into | What it does |', '|---|---|---|---|---|---|');
  let press = '';
  for (let key: string | undefined = 'a1'; key; key = ch.moves[key].next) {
    const mv = ch.moves[key], one = mv.hitboxes.find((b) => b.hits);
    press += press ? ', J' : 'J';
    out.push(`| ${press} | ${mv.name} | ${one ? `${one.hits}×${one.dmg}` : Math.max(...mv.hitboxes.map((b) => b.dmg))}% | ${mv.cd ? `${+(mv.cd / 60).toFixed(1)} s` : '–'} | ${key === 'a1' ? attacks.entries[0].into.join(', ') : ''} | ${mv.desc} |`);
  }
  for (const e of [...attacks.entries.slice(1), ...moves.entries]) {
    const keys = e.id === 'ult' ? '5 with the orb' : e.keys.join(', ').replaceAll('+', ' + ').replace('dash, ', 'Dash, then ').replace('jump, ', 'In the air: ');
    out.push(`| ${keys} | ${e.name} | ${percent(e.damage)} | ${e.cooldown || '–'} | ${e.into.join(', ') || '–'} | ${ch.moves[e.id].desc} |`);
  }
  out.push('', 'Combos:', '', ...ch.combos.map((c, i) => `- **${c.name}** (${combos.entries[i].notes.split('.')[0]}): ${c.keys}`),
    `- In EZ Mode: ${ch.ezCombos.map((c) => `**${c.name}** (${c.hits} hits) ${c.keys}`).join('; ')}`, '');
  return out.join('\n');
}).join('\n');

const old = readFileSync(FILE, 'utf8').replaceAll('\r\n', '\n'), a = old.indexOf(FROM), b = old.indexOf(TO);
if (a < 0 || b < a) throw new Error(`README.md needs the two marks ${FROM} and ${TO}`);
writeFileSync(FILE, `${old.slice(0, a + FROM.length)}\n\n${text}\n${old.slice(b)}`);
console.log(`${ROSTER.length} fighters written`);
