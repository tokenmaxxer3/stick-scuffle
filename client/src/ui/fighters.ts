// The Fighters screen: who they are in full size, and a stage on which they show whatever you pick, move, combo or ultimate.
import { ROSTER } from '../sim/characters';
import type { SimEvent } from '../sim/types';
import { moveIcon } from '../render/hud';
import { land, swift } from '../render/lettering';
import { calm } from '../render/paint';
import { colorsOf, drawTile } from '../render/portrait';
import { h, lettering } from './dom';
import { KEYS, markNote, moveGroups, type Entry } from './movelist';
import { animate, fit, sizeOf } from './pictures';
import { shore } from './shore';
import { Theater } from './theater';

const cap = (k: string, name = (x: string) => KEYS[x] ?? x) => (/^[a-z]{2}/.test(k) ? h('i', { class: 'how' }, k) : k.includes('+') ? h('span', { class: 'chord' }, ...k.split('+').flatMap((x, i) => (i ? ['+', h('kbd', {}, name(x))] : [h('kbd', {}, name(x))]))) : h('kbd', {}, name(k)));
/** Moves are written with the keys everybody starts with; `raw` leaves what is written alone, otherwise the player's own keys are shown. */
export const keycaps = (keys: string[], raw = false) => h('span', { class: 'keycaps', 'aria-label': keys.join(', then ') }, ...keys.map((k) => cap(k, raw ? (x) => x : undefined)));

/** `back` leaves. `hear` gets what happens on the little stage. `ez` starts on the combos of EZ Mode. */
export function fightersScreen(first: number, color: number, back: () => void, hear?: (e: SimEvent[]) => void, ez = false) {
  let char = first, since = 0, now = 0, picked: Entry;
  const art = h('canvas', {}), screen = h('canvas', { width: 640, height: 300 }), theater = new Theater(screen, 520, hear);
  const who = h('div', { class: 'fx-who' }), about = h('div', { class: 'fx-about', 'aria-live': 'polite' }), list = h('div', { class: 'fx-list' });
  const faces = ROSTER.map((ch, i) => {
    const cv = h('canvas', {});
    return { cv, still: '', el: h('button', { class: 'nav fx-face', style: `--n:${i}`, 'aria-label': ch.name, onclick: () => meet(i) }, h('span', { class: 'slant' }, cv)) };
  });
  const el = h('div', { class: 'fx', 'data-view': 'fighters' }, shore(),
    h('div', { class: 'fx-strip', role: 'group', 'aria-label': 'Fighters' }, ...faces.map((f) => f.el)),
    h('button', { class: 'nav plain fx-back', onclick: back }, 'Back'),
    h('section', { class: 'fx-card' }, h('span', { class: 'slant' }, art), who),
    h('div', { class: 'fx-stage' }, h('span', { class: 'slant' }, screen), about), list);

  const show = (e: Entry) => {
    if (picked === e) return;
    picked = e;
    for (const b of list.querySelectorAll<HTMLElement>('.fx-move')) b.classList.toggle('on', b.dataset.id === e.id);
    theater.show(char, color, (char + 4) % ROSTER.length, e.act);
    about.replaceChildren(
      h('h2', {}, lettering(e.name)),
      h('p', {}, e.notes),
      h('dl', {}, ...[['Damage', e.damage], ['Cooldown', e.cooldown]].flatMap(([k, v]) => (v ? [h('div', {}, h('dt', {}, k), h('dd', {}, v))] : [])),
        e.into.length ? h('div', {}, h('dt', {}, 'Goes into'), h('dd', {}, h('span', { class: 'keycaps' }, ...e.into.map((k) => cap(k))))) : null),
    );
  };
  /** The two sets of combos share one place: one heading for each, and the one you are on is lit. */
  const sets = (now: boolean) => h('h3', { class: 'fx-sets' }, ...[['Combos', false], ['EZ Mode combos', true]].map(([name, v]) => h('button', { class: 'nav', 'aria-pressed': String(v === now), onclick: () => {
    ez = v as boolean;
    list.classList.toggle('ez', ez);
    const b = list.querySelector<HTMLElement>(`.fx-group.${ez ? 'ez' : 'plain-combos'} .fx-sets [aria-pressed=true]`);
    b?.focus({ preventScroll: true });
  } }, name as string)));
  list.classList.toggle('ez', ez);
  const meet = (i: number) => {
    char = i; since = now;
    const ch = ROSTER[i], groups = moveGroups(ch), bar = (label: string, n: number) => h('div', { class: 'stat' }, h('span', {}, label), h('span', { class: 'pips', 'aria-label': `${n} of 5` }, ...[1, 2, 3, 4, 5].map((k) => h('i', { class: k <= n ? 'on' : '', style: `--n:${k}` }))));
    el.style.setProperty('--accent', colorsOf(i)[1]);
    faces.forEach((f, k) => { f.el.classList.toggle('picked', k === i); f.el.setAttribute('aria-pressed', String(k === i)); if (k === i) f.el.dataset.first = ''; else delete f.el.dataset.first; });
    who.replaceChildren(
      lettering(ch.name, 'fx-name'), h('p', { class: 'fx-title' }, ch.title), h('p', {}, ch.playstyle),
      ch.mark ? h('p', {}, h('b', {}, ch.mark.name), ` ${markNote(ch)}`) : ch.stance ? h('p', {}, h('b', {}, ch.stance.name), ` ${ch.stance.desc}`) : '',
      h('div', { class: 'stats' }, bar('Speed', ch.bars.speed), bar('Power', ch.bars.power), bar('Weight', ch.bars.weight), bar('Range', ch.bars.range)));
    list.replaceChildren(...groups.map((g) => h('section', { class: `fx-group ${g.entries[0].act.ez === undefined ? g.title.toLowerCase() : `combos ${g.entries[0].act.ez ? 'ez' : 'plain-combos'}`}` }, g.entries[0].act.ez === undefined ? h('h3', {}, g.title) : sets(g.entries[0].act.ez), h('div', {}, ...g.entries.map((e) => {
      const b = h('button', { class: 'nav fx-move', 'data-id': e.id, 'aria-label': `${e.name}: ${e.keys.join(', then ')}`, onclick: () => show(e), onfocus: () => show(e), onpointerenter: () => show(e) });
      if (e.act.ez !== undefined) b.append(h('b', {}, e.name), keycaps(e.keys));
      else { const pic = moveIcon({ char: i, color }, e.icon, 112), cv = h('canvas', { width: 112, height: 112 }); cv.getContext('2d')!.drawImage(pic, 0, 0, 112, 112); b.append(cv, keycaps(e.id === 'string' ? ['J'] : e.keys)); }
      return b;
    })))));
    picked = undefined as unknown as Entry;
    show(groups[0].entries[0]);
  };
  meet(char);
  animate(el, (t, steps) => {
    now = t;
    for (const [i, f] of faces.entries()) {
      const live = i === char || document.activeElement === f.el, key = `${f.cv.clientWidth} ${live}`;
      if (!live && key === f.still) continue;
      const on = fit(f.cv);
      if (!on) continue;
      f.still = key;
      drawTile(...on, i, color, live ? t : 90 + i * 37, { zoom: 1.5, n: 0.3, y: 0.5 });
      if (!live) { on[0].fillStyle = 'rgba(4,60,104,0.3)'; on[0].fillRect(0, 0, on[1], on[2]); }
    }
    const big = fit(art);
    if (big) {
      const [c, w, hh] = big, age = t - since;
      drawTile(c, w, hh, char, color, t, { zoom: 1.16 * (calm ? 1 : 1.35 - 0.35 * land(age / 16)), top: 0.05, n: 1 });
      if (age < 14 && !calm) { c.globalAlpha = 0.85 * (1 - swift(age / 14)); c.fillStyle = colorsOf(char)[2]; c.fillRect(0, 0, w, hh); c.globalAlpha = 1; }
    }
    const size = sizeOf(screen);
    about.classList.toggle('quiet', theater.scene);
    if (size) theater.draw(steps || 2, ...size); // whoever wants a still page still wants to see what a move does
  });
  return { el, theater };
}
