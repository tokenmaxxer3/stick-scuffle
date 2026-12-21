import { COLORS } from '@stick/shared';
import { createGame } from './sim/sim';
import { PHASE, ST, IN_JUMP } from './sim/constants';
import { ROSTER } from './sim/characters';
import { STAGES } from './sim/stages';
import type { GameState, SimEvent } from './sim/types';
import { InputReader, ACTIONS, ACTION_LABELS, keyLabel, padLabel } from './input/input';
import { Renderer } from './render/renderer';
import { Effects } from './render/effects';
import { FrameAdvTracker, type NetDebug } from './render/debug';
import { LocalMatch, type InputSource } from './game/local';
import { UI, h, btn, stepper } from './ui/dom';
import { logoCanvas } from './ui/logo';
import { charCard } from './ui/cards';
import { moveListTable } from './ui/movelist';
import { loadSettings, saveSettings, cleanName } from './settings';
import { RollbackSession } from './net/rollback';
import { FakeLink, simpleBot } from './net/loopback';
import { RollbackController } from './game/online';

const STEP = 1000 / 60;

/** Anything that can run a match: offline (local) or online (rollback). */
export interface Controller {
  state: GameState;
  tick(): SimEvent[];
  names: string[];
  localSlot: number;
  pausable: boolean;
  pings(): (number | null)[];
  net(): NetDebug | null;
  /** Effect ids from frames a rollback undid. */
  cancelled?(): string[];
  dispose?(): void;
  /** Loopback testing: the second client, drawn on the right half of the screen. */
  mirror?(): { state: GameState; events: SimEvent[]; cancelled: string[]; net: NetDebug };
}

/** Two rollback clients in one page; ticks both every frame. */
class LoopbackPair implements Controller {
  pausable = false;
  localSlot = 0;
  private bEvents: SimEvent[] = [];
  constructor(public a: RollbackController, public b: RollbackController) {}
  get state() { return this.a.state; }
  get names() { return this.a.names; }
  tick() {
    const ev = this.a.tick();
    this.bEvents = this.b.tick();
    return ev;
  }
  cancelled() { return this.a.cancelled(); }
  pings() { return this.a.pings(); }
  net() { return this.a.net(); }
  mirror() { return { state: this.b.state, events: this.bEvents, cancelled: this.b.cancelled(), net: this.b.net() }; }
}

class OfflineController implements Controller {
  pausable = true;
  constructor(public match: LocalMatch, public names: string[], public localSlot = 0) {}
  get state() { return this.match.state; }
  tick() { return this.match.tick(); }
  pings() { return this.names.map(() => null); }
  net() { return null; }
}

type DummyMode = 'stand' | 'jump';

export class App {
  renderer = new Renderer(document.getElementById('game') as HTMLCanvasElement);
  input = new InputReader();
  fx = new Effects();
  ui = new UI();
  settings = loadSettings();
  match: Controller | null = null;
  menuState: GameState = createGame({ stage: 0, stocks: 0, timer: false, weapons: false, seed: 1, players: [] });
  debug = false;
  paused = false;
  adv = new FrameAdvTracker();
  training: { dummy: number; mode: DummyMode; percent: number; lastState: number; panel: HTMLElement } | null = null;
  private acc = 0;
  private last = performance.now();
  private renderer2: Renderer | null = null;
  private fx2 = new Effects();
  private padPrev = { up: false, down: false, left: false, right: false, a: false, b: false, start: false };

  constructor() {
    window.addEventListener('keydown', (e) => this.onKey(e));
    this.renderer.reset(this.menuState);
    const q = new URLSearchParams(location.search);
    if (q.has('fakeLag') || q.has('loopback')) this.startLoopback(Number(q.get('fakeLag')) || 0, Number(q.get('jitter')) || 0, q.has('delay') ? Number(q.get('delay')) : this.settings.inputDelay);
    else this.mainMenu();
    requestAnimationFrame(this.loop);
  }

  // ---------- loop ----------

  private loop = (now: number) => {
    this.acc = Math.min(this.acc + now - this.last, 250);
    this.last = now;
    this.pollPad();
    while (this.acc >= STEP) {
      this.tick();
      this.acc -= STEP;
    }
    this.draw();
    requestAnimationFrame(this.loop);
  };

  private tick() {
    const m = this.match;
    if (!m) {
      this.renderer.update(this.menuState);
      this.fx.update(this.menuState);
      return;
    }
    if (this.paused && m.pausable) return;
    this.input.enabled = !this.ui.open;
    const events = m.tick();
    for (const id of m.cancelled?.() ?? []) this.fx.cancel(id);
    for (const e of events) this.fx.handle(e, m.state, this.renderer);
    this.adv.onEvents(events);
    this.adv.update(m.state);
    if (this.training) this.trainingAfterTick(m.state);
    this.renderer.update(m.state);
    this.fx.update(m.state);
    const mir = m.mirror?.();
    if (mir && this.renderer2) {
      for (const id of mir.cancelled) this.fx2.cancel(id);
      for (const e of mir.events) this.fx2.handle(e, mir.state, this.renderer2);
      this.renderer2.update(mir.state);
      this.fx2.update(mir.state);
    }
  }

  private draw() {
    const m = this.match;
    const s = m ? m.state : this.menuState;
    this.renderer.draw(s, {
      fx: this.fx,
      hud: m ? { names: m.names, pings: m.pings() } : null,
      debug: m && this.debug ? { net: m.net(), adv: this.adv.value } : null,
    });
    const mir = m?.mirror?.();
    if (mir && this.renderer2) {
      this.renderer2.draw(mir.state, { fx: this.fx2, hud: { names: m!.names, pings: m!.pings() }, debug: this.debug ? { net: mir.net, adv: null } : null });
    }
  }

  /** ?fakeLag=120&jitter=30: two rollback clients side by side. fakeLag is the one-way delay in ms. */
  startLoopback(lag: number, jitter: number, delay: number) {
    document.body.classList.add('split');
    const c2 = h('canvas', { id: 'game2' });
    document.body.append(c2);
    this.renderer.resize();
    this.renderer2 = new Renderer(c2);
    const cfg = { stage: 0, stocks: 3, timer: false, weapons: false, seed: (Math.random() * 2 ** 31) | 0, players: [{ char: 0, color: 0 }, { char: 0, color: 1 }] };
    let sa: RollbackSession | null = null;
    let sb: RollbackSession | null = null;
    const toB = new FakeLink(lag, jitter, (msg) => sb?.receive(msg, 0));
    const toA = new FakeLink(lag, jitter, (msg) => sa?.receive(msg, 1));
    sa = new RollbackSession(createGame(cfg), 2, 0, delay, (msg) => toB.send(msg));
    sb = new RollbackSession(createGame(cfg), 2, 1, delay, (msg) => toA.send(msg));
    const bot = simpleBot();
    const ping = () => [lag * 2, lag * 2];
    const names = ['P1 (keys)', 'P2 (bot)'];
    const a = new RollbackController(sa, names, 0, () => this.input.read(), ping);
    const b = new RollbackController(sb, names, 1, () => bot(sb!.state, 1), ping);
    this.debug = true;
    this.startMatch(new LoopbackPair(a, b));
    this.renderer2.reset(sb.state);
  }

  // ---------- input for menus ----------

  private onKey(e: KeyboardEvent) {
    if (e.code === 'F1') {
      e.preventDefault();
      this.debug = !this.debug;
      return;
    }
    if (this.ui.handleKey(e)) return;
    if (!this.match) return;
    if (e.code === 'Escape') this.pause();
    else if (this.training && e.code === 'KeyR') this.trainingReset();
  }

  private pollPad() {
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const now = {
      up: b(12) || pad.axes[1] < -0.6, down: b(13) || pad.axes[1] > 0.6,
      left: b(14) || pad.axes[0] < -0.6, right: b(15) || pad.axes[0] > 0.6,
      a: b(0), b: b(1), start: b(9),
    };
    const edge = (k: keyof typeof now) => now[k] && !this.padPrev[k];
    if (this.ui.open) {
      if (edge('up')) this.ui.move(0, -1);
      if (edge('down')) this.ui.move(0, 1);
      if (edge('left')) this.ui.move(-1, 0);
      if (edge('right')) this.ui.move(1, 0);
      if (edge('a')) this.ui.activate();
      if (edge('b')) this.ui.back();
    } else if (this.match && edge('start')) this.pause();
    this.padPrev = now;
  }

  // ---------- matches ----------

  startMatch(c: Controller) {
    this.match?.dispose?.();
    this.match = c;
    this.paused = false;
    this.fx.clear();
    this.adv = new FrameAdvTracker();
    this.renderer.reset(c.state);
    this.ui.hide();
  }

  endMatch() {
    this.match?.dispose?.();
    this.match = null;
    this.paused = false;
    this.closeTraining();
    this.fx.clear();
    this.renderer.reset(this.menuState);
  }

  pause() {
    if (!this.match || this.ui.open) return;
    this.paused = true;
    const ch = ROSTER[this.match.state.fighters[this.match.localSlot].char];
    const resume = () => { this.paused = false; this.ui.hide(); };
    this.ui.show({
      el: h('div', { class: 'screen dim' },
        h('div', { class: 'menu' },
          btn('Resume', resume, { accent: COLORS[1] }),
          btn('Move list', () => this.moveList(ch.id, () => { this.ui.hide(); this.paused = false; this.pause(); }), { accent: COLORS[2] }),
          this.training ? btn('Change characters', () => { this.endMatch(); this.trainingSetup(); }, { accent: COLORS[3] }) : null,
          btn('Quit to menu', () => { this.endMatch(); this.mainMenu(); }, { accent: COLORS[0] }),
        )),
      back: resume,
    });
  }

  // ---------- screens ----------

  mainMenu() {
    this.ui.show({
      el: h('div', { class: 'screen' },
        logoCanvas(Math.min(560, window.innerWidth * 0.8)),
        h('div', { class: 'menu' },
          btn('Play online', () => {}, { accent: COLORS[0], disabled: true }),
          btn('Practice vs CPU', () => {}, { accent: COLORS[1], disabled: true }),
          btn('Training', () => this.trainingSetup(), { accent: COLORS[2] }),
          btn('Controls', () => this.controls(), { accent: COLORS[3] }),
          btn('Settings', () => this.settingsScreen(), { accent: COLORS[4] }),
        ),
        h('div', { class: 'status-line', id: 'status' }),
      ),
    });
  }

  moveList(charId: string, back: () => void) {
    const ch = ROSTER.find((c) => c.id === charId) ?? ROSTER[0];
    this.ui.show({
      el: h('div', { class: 'screen dim' },
        h('div', { class: 'panel' },
          h('h1', {}, `${ch.name} moves`),
          h('p', {}, ch.playstyle),
          moveListTable(ch),
          ch.combos.length ? h('h2', {}, 'Combos') : null,
          ...ch.combos.map((c) => h('p', {}, `${c.name} (${c.range}): ${c.inputs}`)),
          h('div', { class: 'actions' }, btn('Back', back)),
        )),
      back,
    });
  }

  private pickRow(label: string, value: number, color: number, onPick: (i: number) => void) {
    return h('div', {}, h('h2', {}, label), h('div', { class: 'cards' }, ...ROSTER.map((_, i) => charCard(i, color, i === value, () => onPick(i)))));
  }

  trainingSetup(me = 0, dummy = 0, stage = 0) {
    const rerender = () => this.trainingSetup(me, dummy, stage);
    this.ui.show({
      el: h('div', { class: 'screen dim' },
        h('div', { class: 'panel', style: `--accent:${COLORS[3]}` },
          h('h1', {}, 'Training'),
          this.pickRow('You', me, 0, (i) => { me = i; rerender(); }),
          this.pickRow('Dummy', dummy, 1, (i) => { dummy = i; rerender(); }),
          stepper('Stage', STAGES.map((_, i) => i), stage, (i) => STAGES[i].name, (i) => { stage = i; }),
          h('div', { class: 'actions' },
            btn('Start training', () => this.startTraining(me, dummy, stage), { class: 'primary' }),
            btn('Back', () => this.mainMenu()),
          ),
        )),
      back: () => this.mainMenu(),
    });
  }

  startTraining(me: number, dummy: number, stage: number) {
    const sources: InputSource[] = [
      () => this.input.read(),
      (s) => (this.training?.mode === 'jump' && s.frame % 70 === 0 ? IN_JUMP : 0),
    ];
    const lm = new LocalMatch({ stage, stocks: 0, timer: false, weapons: false, seed: 7, players: [{ char: me, color: 0 }, { char: dummy, color: 1 }] }, sources);
    lm.state.phase = PHASE.PLAY;
    this.startMatch(new OfflineController(lm, [this.settings.name || 'You', 'Dummy']));
    this.openTraining();
  }

  private openTraining() {
    const side = document.getElementById('side')!;
    const pct = h('span', { class: 'big' }, '0');
    const t = { dummy: 1, mode: 'stand' as DummyMode, percent: 0, lastState: -1, panel: h('div', {}) };
    const setPct = (p: number) => {
      t.percent = Math.max(0, Math.min(300, p));
      pct.textContent = String(t.percent);
      const d = this.match?.state.fighters[t.dummy];
      if (d) d.percent = t.percent;
    };
    const modeBtn = h('button', {}, 'Dummy: stand');
    modeBtn.addEventListener('click', () => {
      t.mode = t.mode === 'stand' ? 'jump' : 'stand';
      modeBtn.textContent = `Dummy: ${t.mode}`;
      modeBtn.blur();
    });
    const tiny = (label: string, fn: () => void) => h('button', { onclick: (e: Event) => { fn(); (e.currentTarget as HTMLElement).blur(); } }, label);
    t.panel = h('div', { class: 'side-panel' },
      h('h3', {}, 'Training'),
      h('div', { class: 'row' }, 'Dummy %', tiny('−10', () => setPct(t.percent - 10)), pct, tiny('+10', () => setPct(t.percent + 10))),
      h('div', { class: 'row' }, tiny('Reset %', () => setPct(0)), tiny('Reset positions', () => this.trainingReset())),
      h('div', { class: 'row' }, modeBtn),
      h('p', { class: 'hint' }, 'F1 shows hitboxes and frame data. R resets positions. Esc pauses and opens the move list.'),
    );
    side.replaceChildren(t.panel);
    this.training = t;
  }

  private closeTraining() {
    document.getElementById('side')!.replaceChildren();
    this.training = null;
  }

  private trainingReset() {
    const m = this.match;
    if (!(m instanceof OfflineController) || !this.training) return;
    const fresh = createGame(m.match.cfg);
    fresh.phase = PHASE.PLAY;
    fresh.fighters[this.training.dummy].percent = this.training.percent;
    m.match.state = fresh;
    this.fx.clear();
    this.renderer.reset(fresh);
  }

  private trainingAfterTick(s: GameState) {
    const t = this.training!;
    const d = s.fighters[t.dummy];
    // After a KO the dummy comes back at the chosen %.
    if (d.state === ST.RESPAWN && t.lastState !== ST.RESPAWN) d.percent = t.percent;
    t.lastState = d.state;
  }

  controls() {
    const b = this.input.bindings;
    this.ui.show({
      el: h('div', { class: 'screen dim' },
        h('div', { class: 'panel', style: `--accent:${COLORS[3]}` },
          h('h1', {}, 'Controls'),
          h('p', {}, 'Direction + attack picks the move. Every character uses the same buttons.'),
          h('table', { class: 'moves' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Action'), h('th', {}, 'Keyboard'), h('th', {}, 'Gamepad'))),
            h('tbody', {}, ...ACTIONS.map((a) => h('tr', {}, h('td', { class: 'input' }, ACTION_LABELS[a]), h('td', {}, b.keys[a].map(keyLabel).join(' / ')), h('td', {}, b.pad[a].map(padLabel).join(' / ')))))),
          h('p', {}, 'Hold a heavy on the ground to charge it. Light + Heavy together throws a held weapon. F1 toggles the debug overlay.'),
          h('div', { class: 'actions' }, btn('Back', () => this.mainMenu())),
        )),
      back: () => this.mainMenu(),
    });
  }

  settingsScreen() {
    const s = this.settings;
    const name = h('input', { value: s.name, maxlength: 16, placeholder: 'Your name', autocomplete: 'off' }) as HTMLInputElement;
    name.addEventListener('input', () => { s.name = cleanName(name.value); saveSettings(s); });
    this.ui.show({
      el: h('div', { class: 'screen dim' },
        h('div', { class: 'panel', style: `--accent:${COLORS[4]}` },
          h('h1', {}, 'Settings'),
          h('label', { class: 'field' }, 'Name shown to other players', name),
          stepper('Input delay (online)', [0, 1, 2, 3, 4], s.inputDelay, (v) => `${v} frame${v === 1 ? '' : 's'}`, (v) => { s.inputDelay = v; saveSettings(s); }),
          stepper('Volume', [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], Math.round(s.volume * 10) / 10, (v) => `${Math.round(v * 100)}%`, (v) => { s.volume = v; saveSettings(s); }),
          h('p', {}, 'More input delay means fewer corrections online but slower-feeling controls. 2 frames suits most connections.'),
          h('div', { class: 'actions' }, btn('Back', () => this.mainMenu())),
        )),
      back: () => this.mainMenu(),
    });
  }
}

