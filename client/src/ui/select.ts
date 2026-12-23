// The character select, used by practice, training and online rooms: the roster, whoever you are looking at showing off their moves,
// the stage and the rules, and everybody's seat along the bottom. It stays on screen and only changes what is different,
// because a room sends news all the time.
import { COLORS } from '@stick/shared';
import { PHASE } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import { createGame } from '../sim/sim';
import { STAGES } from '../sim/stages';
import { CPU_LEVELS } from '../game/cpu';
import { apart } from '../render/background';
import { Effects } from '../render/effects';
import { burst, land, letter, swift } from '../render/lettering';
import { calm } from '../render/paint';
import { backdrop } from '../render/backdrops';
import { colorsOf, drawSlab, drawTile } from '../render/portrait';
import { Renderer } from '../render/renderer';
import { h, lettering, stepper, type NavEl } from './dom';
import { animate, drawRandom, fit, sizeOf } from './pictures';
import { Theater } from './theater';

export interface Seat {
  who: string;
  color: number;
  char: number; // -1: random
  note?: string;
  level?: number; // of a CPU
  ready?: boolean;
  away?: boolean;
}
/** Without `set` you may only look. `note` says more, under it. */
export interface Rule { label: string; value: unknown; options: unknown[]; show: (v: never) => string; set?: (v: never) => void; note?: string }
export interface Model {
  title: string;
  /** What friends type in to join. */
  code?: string;
  copy?: () => void;
  seats: (Seat | null)[]; // null: nobody there yet
  /** Whose fighter the roster picks. */
  active: number;
  /** True once everybody has one. */
  pick: (char: number) => boolean;
  random: boolean;
  choose?: (seat: number) => void;
  open?: string;
  add?: () => void;
  remove?: (seat: number) => void;
  setLevel?: (seat: number, level: number) => void;
  setColor?: (color: number) => void;
  stage: number;
  setStage?: (stage: number) => void;
  rules: Rule[];
  buttons: { label: string; run: () => void; fight?: boolean; disabled?: boolean }[];
  hint?: string;
}
const NONE = -2;

const thumbs = new Map<number, HTMLCanvasElement>();
/** The stage as it really looks, seen from far away. */
function thumb(stage: number): HTMLCanvasElement {
  let cv = thumbs.get(stage);
  if (cv) return cv;
  thumbs.set(stage, (cv = document.createElement('canvas')));
  const r = new Renderer(cv, [640, 300]), s = createGame({ stage, stocks: 0, timer: false, weapons: false, seed: 1, players: [] });
  s.phase = PHASE.PLAY;
  r.still = { x: 0, y: -95, zoom: 0.62 };
  r.reset(s);
  r.time = 240;
  apart(() => r.draw(s, { fx: new Effects(), hud: null, debug: null }));
  return cv;
}

const key = <T extends HTMLElement>(el: T, k: string): T => { el.dataset.k = k; return el; };
const accent = (color: number) => `--accent:${COLORS[color % COLORS.length]}`;

interface Tile { char: number; el: HTMLElement; art: HTMLCanvasElement; tokens: HTMLElement; still: string; at: number }
interface Chair { el: HTMLElement; art: HTMLCanvasElement; name: HTMLElement; extra: HTMLElement; shown: number; at: number; locked: number }

export class Select {
  readonly el: HTMLElement;
  private m!: Model;
  private over = NONE; // the fighter under the pointer or the focus
  private keys = new Map<string, string>();
  private tiles: Tile[] = [];
  private chairs: Chair[] = [];
  private theater: Theater;
  private playing = '';
  private world = h('canvas', { class: 'cs-world', width: 480, height: 270, 'aria-hidden': 'true' });
  private time = 0;
  private head = h('header', { class: 'cs-head' });
  private roster = h('div', { class: 'cs-roster', role: 'group', 'aria-label': 'Fighters' });
  private info = h('section', { class: 'cs-info' });
  private stage = h('div', { class: 'cs-stage' });
  private rules = h('div', { class: 'cs-rules' });
  private seats = h('div', { class: 'cs-seats' });
  private foot = h('footer', { class: 'cs-foot' });
  private demoArt = h('canvas', { class: 'cs-demo', width: 420, height: 200 });
  private infoText = h('div', { class: 'cs-info-text' });

  constructor(private read: () => Model) {
    this.info.append(this.demoArt, this.infoText);
    this.theater = new Theater(this.demoArt, 430);
    this.el = h('div', { class: 'cs', 'data-view': 'select' }, this.world, h('div', { class: 'cs-back', 'aria-hidden': 'true' }), this.head, this.roster, this.info, h('div', { class: 'cs-side' }, this.stage, this.rules), this.seats, this.foot);
    this.update();
    animate(this.el, (t, steps) => { this.time = t; this.draw(steps); });
  }

  /** Runs what a control does, then shows what changed. */
  private act(fn: () => void) { fn(); this.update(); }

  /** Calls `paint` only when `data` is not what it was, and puts the focus back where it was. */
  private when(part: string, data: unknown, box: HTMLElement, paint: () => (HTMLElement | null)[]) {
    const now = JSON.stringify(data);
    if (this.keys.get(part) === now) return;
    this.keys.set(part, now);
    const focus = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
    box.replaceChildren(...paint().filter((e) => e !== null));
    if (focus) box.querySelector<HTMLElement>(`[data-k="${focus}"]`)?.focus();
  }

  private look(char: number) {
    if (this.over === char || !this.el.isConnected) return;
    this.over = char;
    this.update();
  }

  /** Who the seat shows: the one being looked at, or the one picked. */
  private shown(i: number) {
    const seat = this.m.seats[i];
    return !seat ? NONE : i === this.m.active && this.over !== NONE ? this.over : seat.char;
  }

  update() {
    const m = (this.m = this.read()), mine = m.seats[m.active]!;
    this.el.setAttribute('style', accent(mine.color));
    this.when('head', [m.title, m.code], this.head, () => [
      lettering(m.title, 'cs-title'),
      m.code ? h('span', { class: 'cs-code' }, 'Room code ', h('b', {}, m.code)) : null,
      m.copy ? key(h('button', { class: 'nav chip', onclick: () => this.m.copy!() }, 'Copy invite link'), 'copy') : null,
    ]);

    this.when('roster', m.random, this.roster, () => {
      this.tiles = [...ROSTER.map((_, i) => i), ...(m.random ? [-1] : [])].map((char, n) => {
        const art = h('canvas', {}), tokens = h('span', { class: 'tokens' }), name = char < 0 ? 'Random' : ROSTER[char].name;
        const el = key(h('button', {
          class: 'nav tile', style: `--n:${n}`,
          onclick: () => {
            const seat = this.chairs[this.m.active], done = this.m.pick(char);
            this.over = NONE;
            this.update();
            if (seat) seat.locked = this.time;
            if (done) this.foot.querySelector<HTMLElement>('.fight')?.focus();
          },
          onpointerenter: () => this.look(char), onpointerleave: () => this.look(NONE), onfocus: () => this.look(char), onblur: () => this.look(NONE),
        }, h('span', { class: 'slant' }, art, h('span', { class: 'tile-name' }, name)), tokens), `char-${char}`);
        return { char, el, art, tokens, still: '', at: 0 };
      });
      return this.tiles.map((t) => t.el);
    });
    for (const t of this.tiles) {
      const on = m.seats.flatMap((s, i) => (s?.char === t.char ? [[s.who, s.color, i]] : [])) as [string, number, number][];
      t.el.classList.toggle('picked', mine.char === t.char);
      t.el.setAttribute('aria-pressed', String(mine.char === t.char));
      if (mine.char === t.char) t.el.dataset.first = ''; else delete t.el.dataset.first;
      this.when(`tokens ${t.char}`, on, t.tokens, () => on.map(([who, color]) => h('span', { class: 'token', style: accent(color) }, h('i', {}, who))));
    }

    const at = this.shown(m.active);
    this.when('info', at, this.infoText, () => {
      if (at < 0) return [lettering('Random', 'cs-name'), h('p', { class: 'cs-epithet' }, 'Could be anybody'), h('p', { class: 'cs-play' }, 'You find out who it is when the fight starts.')];
      const ch = ROSTER[at], bar = (label: string, n: number) => h('div', { class: 'stat' }, h('span', {}, label), h('span', { class: 'pips', 'aria-label': `${n} of 5` }, ...[1, 2, 3, 4, 5].map((i) => h('i', { class: i <= n ? 'on' : '', style: `--n:${i}` }))));
      return [lettering(ch.name, 'cs-name'), h('p', { class: 'cs-epithet' }, ch.title), h('div', { class: 'stats' }, bar('Speed', ch.bars.speed), bar('Power', ch.bars.power), bar('Weight', ch.bars.weight), bar('Range', ch.bars.range)), h('p', { class: 'cs-play' }, ch.playstyle)];
    });

    this.when('stage', [m.stage, !!m.setStage], this.stage, () => {
      const cv = h('canvas', { width: 640, height: 300 }), n = STAGES.length, turn = (d: number) => this.act(() => this.m.setStage!((this.m.stage + d + n) % n));
      setTimeout(() => cv.getContext('2d')!.drawImage(thumb(m.stage), 0, 0), 30); // painting one takes a moment
      const el = key(h(m.setStage ? 'button' : 'div', { class: `stage-card${m.setStage ? ' nav' : ''}`, 'aria-label': `Stage: ${STAGES[m.stage].name}`, onclick: () => m.setStage && turn(1) },
        h('span', { class: 'slant' }, cv),
        m.setStage ? h('b', { class: 'turn prev', onclick: (e: Event) => { e.stopPropagation(); turn(-1); } }, '‹') : null,
        lettering(STAGES[m.stage].name, 'stage-name'),
        m.setStage ? h('b', { class: 'turn next' }, '›') : null,
      ), 'stage') as unknown as NavEl;
      if (m.setStage) { el.navLeft = () => turn(-1); el.navRight = () => turn(1); }
      return [el];
    });
    this.when('rules', m.rules.map((r) => [r.label, r.value, !!r.set, r.note]), this.rules, () => m.rules.flatMap((r, i) => [(r.set
      ? key(stepper(r.label, r.options, r.value, r.show as (v: unknown) => string, (v) => this.act(() => this.m.rules[i].set!(v as never))), `rule-${r.label}`)
      : h('div', { class: 'stepper fixed' }, h('span', { class: 'stepper-label' }, r.label), h('span', { class: 'stepper-arrows' }, r.show(r.value as never)))), r.note ? h('p', { class: 'rule-note' }, r.note) : null]));

    this.updateSeats();
    this.when('foot', [m.hint, m.buttons.map((b) => [b.label, b.disabled, b.fight])], this.foot, () => [
      h('p', { class: 'cs-hint' }, m.hint ?? ''),
      ...m.buttons.map((b, i) => key(h('button', { class: `nav ${b.fight ? 'fight' : 'plain'}`, disabled: !!b.disabled, onclick: () => this.act(() => this.m.buttons[i].run()) }, b.fight ? lettering(b.label) : b.label), `button-${i}`)),
    ]);
  }

  private updateSeats() {
    const m = this.m;
    this.when('seats', m.seats.map((s) => !!s), this.seats, () => {
      const before = this.chairs;
      this.chairs = m.seats.map((s, i) => {
        if (s && before[i]?.art.isConnected) return before[i]; // nobody else gets up when somebody joins
        const art = h('canvas', {}), name = h('span', { class: 'seat-label' }), extra = h('div', { class: 'seat-extra' });
        const face = !s ? (m.add ? key(h('button', { class: 'nav seat-face', onclick: () => this.act(() => this.m.add!()) }, h('span', { class: 'slant' }, h('span', { class: 'seat-open' }, h('b', {}, '+'), m.open ?? ''))), `seat-${i}`) : h('div', { class: 'seat-face' }, h('span', { class: 'slant' }, h('span', { class: 'seat-open' }, m.open ?? ''))))
          : m.choose ? key(h('button', { class: 'nav seat-face', onclick: () => this.act(() => this.m.choose!(i)) }, art, name), `seat-${i}`)
          : h('div', { class: 'seat-face' }, art, name);
        for (const k of [`name ${i}`, `extra ${i}`]) this.keys.delete(k);
        return { el: h('div', { class: `seat${s ? '' : ' open'}`, style: `--n:${i}` }, face, extra), art, name, extra, shown: NONE, at: this.time, locked: -99 };
      });
      const els = this.chairs.map((c) => c.el), two = m.seats.filter(Boolean).length === 2 && m.seats[1];
      return two ? [els[0], h('b', { class: 'versus', 'aria-hidden': 'true' }, h('canvas', { width: 220, height: 220 })), ...els.slice(1)] : els;
    });
    m.seats.forEach((s, i) => {
      const chair = this.chairs[i];
      if (!s) return;
      const char = this.shown(i);
      if (chair.shown !== char) { chair.shown = char; chair.at = this.time; }
      chair.el.setAttribute('style', `${accent(s.color)};--n:${i}`);
      chair.el.classList.toggle('active', i === m.active && m.seats.length > 1);
      chair.el.classList.toggle('away', !!s.away);
      this.when(`name ${i}`, [char, s.who, s.note, s.ready], chair.name, () => [
        h('span', { class: 'seat-who' }, h('i', {}, s.who), s.note ? h('small', {}, s.note) : null),
        lettering(char < 0 ? 'Random' : ROSTER[char].name, 'seat-name'),
        s.ready ? lettering('Ready!', 'stamp') : null,
      ]);
      const mine = i === m.active, taken = m.seats.flatMap((x) => (x && x !== s ? [x.color] : []));
      this.when(`extra ${i}`, [s.level, !!m.remove, mine && m.setColor ? [s.color, taken] : 0], chair.extra, () => [
        s.level !== undefined ? key(stepper('Level', [0, 1, 2], s.level, (v) => CPU_LEVELS[v].name, (v) => this.act(() => this.m.setLevel!(i, v))), `level-${i}`) : null,
        s.level !== undefined && m.remove ? key(h('button', { class: 'nav chip', 'aria-label': `Remove ${s.who}`, onclick: () => this.act(() => this.m.remove!(i)) }, 'Remove'), `remove-${i}`) : null,
        ...(mine && m.setColor ? COLORS.map((hex, c) => key(h('button', { class: `nav swatch${c === s.color ? ' selected' : ''}`, style: `--accent:${hex}`, disabled: taken.includes(c), 'aria-label': `Color ${c + 1}${taken.includes(c) ? ' (taken)' : ''}`, 'aria-pressed': String(c === s.color), onclick: () => this.act(() => this.m.setColor!(c)) }), `color-${c}`)) : []),
      ]);
    });
  }

  // ---------- pictures ----------

  private draw(steps: number) {
    const t = this.time, m = this.m, mine = m.seats[m.active]!;
    for (const tile of this.tiles) {
      const live = tile.char === this.over || (this.over === NONE && tile.char === mine.char), still = `${tile.art.clientWidth} ${mine.color} ${live}`;
      if (!live && still === tile.still) continue; // only the one you look at moves
      const on = fit(tile.art);
      if (!on) continue;
      tile.still = still;
      if (live) tile.at++;
      const [c, w, hh] = on, zoom = 1.12 + (live ? 0.1 : 0);
      if (tile.char < 0) drawRandom(c, w, hh, live ? t : 30, COLORS[mine.color], zoom);
      else drawTile(c, w, hh, tile.char, mine.color, live ? t : 90 + tile.char * 37, { zoom, n: 0.5, y: 0.45 });
      if (!live) { c.fillStyle = 'rgba(11,7,20,0.3)'; c.fillRect(0, 0, w, hh); }
    }
    m.seats.forEach((s, i) => {
      const chair = this.chairs[i], on = s && fit(chair.art);
      if (!on) return;
      const [c, w, hh] = on, k = hh / 224, age = t - chair.at, hit = t - chair.locked, face = chair.art.parentElement!, active = i === m.active && m.seats.length > 1;
      const chosen = face === document.activeElement || face.matches('button:hover');
      c.clearRect(0, 0, w, hh);
      c.save();
      if (hit < 12 && !calm) c.translate((hit % 4 < 2 ? 1 : -1) * (12 - hit) * 0.7 * k, 0); // the choice lands
      drawSlab(c, w, hh, 46 * k, chair.shown, s.color, t + i * 33, { zoom: calm ? 1 : 1.35 - 0.35 * land(age / 14) + 0.12 * Math.max(0, 1 - hit / 16), edge: chosen ? '#ffffff' : COLORS[s.color], line: (active || chosen ? 4 : 2.4) * k, dim: active || chosen || hit < 40 ? 0 : 0.16, mood: s.away ? 'out' : 'angry' });
      if (chair.shown < 0) letter(c, '?', w / 2, hh * 0.78, 118 * k * (1 + 0.04 * Math.sin(t * 0.08)), { align: 'center', fill: ['#ffffff', COLORS[s.color]] });
      if (age < 12 && !calm) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.85 * (1 - swift(age / 12)); c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, hh); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      if (hit < 18 && !calm) { const [, mid, hot] = chair.shown < 0 ? ['', COLORS[s.color], '#ffffff'] : colorsOf(chair.shown), q = swift(hit / 18); c.globalAlpha = 1 - q; for (const [col, r] of [[mid, 150], [hot, 104]] as const) { c.strokeStyle = col; c.lineWidth = 7 * k * (1 - q); c.beginPath(); c.arc(w / 2, hh * 0.58, r * k * (0.4 + q), 0, Math.PI * 2); c.stroke(); } c.fillStyle = hot; if (hit < 6) burst(c, w / 2, hh * 0.58, 96 * k * (0.7 + q), hit >> 1, 13, 0.5); }
      c.restore();
    });
    const vs = this.seats.querySelector<HTMLCanvasElement>('.versus canvas');
    if (vs && !vs.dataset.done) { vs.dataset.done = '1'; const c = vs.getContext('2d')!; c.translate(110, 110); c.fillStyle = '#0b0714'; burst(c, 0, 0, 106, 3, 14, 0.62); c.fillStyle = '#e2182c'; burst(c, 0, 0, 92, 3, 14, 0.62); c.fillStyle = '#ff7a2a'; burst(c, 0, 0, 62, 5, 12, 0.6); c.rotate(-0.1); letter(c, 'VS', -2, 30, 84, { align: 'center', fill: ['#ffffff', '#ffe08a'] }); }
    this.drawWorlds(t);
    const at = this.shown(m.active), size = sizeOf(this.demoArt);
    if (!size) return;
    if (at < 0) { this.playing = ''; const on = fit(this.demoArt)!; drawRandom(...on, t, COLORS[mine.color], 0.9); return; }
    const who = `${at} ${mine.color}`;
    if (who !== this.playing) { this.playing = who; this.theater.tour(at, mine.color, m.seats.find((x, i) => x && i !== m.active && x.char >= 0)?.char ?? (at + 4) % ROSTER.length); }
    this.theater.draw(steps, ...size);
  }

  /** Behind everything: the places they come from, side by side, the brightest being yours. */
  private drawWorlds(t: number) {
    const c = this.world.getContext('2d')!, { width: w, height: hh } = this.world, on = this.m.seats.flatMap((s, i) => (s ? [[this.shown(i), s.color, i]] : []));
    on.forEach(([char, color, i], n) => {
      const x = (k: number, y: number) => (k <= 0 ? -60 : k >= on.length ? w + 60 : (w * k) / on.length + (0.5 - y / hh) * 60);
      c.save();
      c.beginPath(); c.moveTo(x(n, 0), 0); c.lineTo(x(n + 1, 0), 0); c.lineTo(x(n + 1, hh), hh); c.lineTo(x(n, hh), hh); c.closePath(); c.clip();
      const mid = (x(n, hh / 2) + x(n + 1, hh / 2)) / 2;
      c.translate(mid - w / 2, 0);
      if (char < 0 || !backdrop(c, ROSTER[char].id, w, hh, t + n * 90)) { const [deep, hot] = char < 0 ? ['#0b0714', COLORS[color]] : colorsOf(char), g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#0b0714'); g.addColorStop(0.6, deep); g.addColorStop(1, hot); c.fillStyle = g; c.fillRect(-w, 0, w * 3, hh); }
      c.fillStyle = `rgba(9,5,17,${i === this.m.active ? 0.52 : 0.72})`; c.fillRect(-w, 0, w * 3, hh);
      c.restore();
      if (n) { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x(n, 0), 0); c.lineTo(x(n, hh), hh); c.stroke(); }
    });
  }
}
