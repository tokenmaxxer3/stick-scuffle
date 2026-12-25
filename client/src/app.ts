import { DEFAULT_SETTINGS, STAGE_IDS, ROOM_CODE_LENGTH, type ClientMsg, type ServerMsg, type StartPlayer } from '@stick/shared';
import { createGame, step, type MatchConfig } from './sim/sim';
import { PHASE, ST, IN_JUMP, IN_BLOCK, AMMO, COUNTDOWN_FRAMES, INTRO_FRAMES, READY_FRAMES } from './sim/constants';
import { ROSTER, charIndex } from './sim/characters';
import { STAGES } from './sim/stages';
import type { GameState, SimEvent } from './sim/types';
import { InputReader, ACTIONS, ACTION_LABELS, MOVE_ACTIONS, DEFAULT_BINDINGS, keyLabel, padLabel, saveBindings, type Action } from './input/input';
import { Renderer } from './render/renderer';
import { Finish } from './render/finish';
import { beats, LEAVE } from './render/intro';
import { Effects } from './render/effects';
import { LIGHTNING_EVERY } from './render/downpour';
import { filming, prepareMenus, ultOf } from './render/ultimates';
import { FrameAdvTracker, type NetDebug } from './render/debug';
import { LocalMatch, type InputSource } from './game/local';
import { Brawl, VIEW } from './render/brawl';
import { UI, type Screen, h, btn, slider } from './ui/dom';
import { finishScreen, finishSize } from './ui/finish';
import { titleScreen } from './ui/title';
import { Select } from './ui/select';
import { Cpu } from './game/cpu';
import { fightersScreen, keycaps } from './ui/fighters';
import { KEYS } from './ui/movelist';
import { pauseScreen } from './ui/pause';
import type { Theater } from './ui/theater';
import { COMBO_PLACES, loadSettings, saveSettings, cleanName } from './settings';
import { RollbackSession } from './net/rollback';
import { FakeLink, simpleBot } from './net/loopback';
import { RollbackController } from './game/online';
import { Connection, type Status } from './net/socket';
import { combatRules, lobbyModel, type LobbyState } from './ui/lobby';
import { board, shells, small } from './ui/board';
import { animate, performer } from './ui/pictures';
import { PAINT } from './render/tropics';
import { resultsScreen } from './ui/results';
import { GROUPS, Sound, type Group } from './audio/sound';

const { coral, sea, sun, orchid, leaf, ocean } = PAINT;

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

type DummyMode = 'stand' | 'jump' | 'block' | 'fight back';
/** char -1 = random */
const DEFAULT_STAGE = STAGE_IDS.indexOf(DEFAULT_SETTINGS.stage);

interface PracticeSetup { me: number; cpus: { char: number; level: number }[]; stage: number; stocks: number; timer: boolean; weapons: boolean; ez: boolean; breakouts: number }
type Capture = { kind: 'keys'; done: (code: string) => void; cancel: () => void } | { kind: 'pad'; done: (button: number) => void; cancel: () => void };

export class App {
  renderer = new Renderer(document.getElementById('game') as HTMLCanvasElement);
  input = new InputReader();
  fx = new Effects();
  ui = new UI();
  settings = loadSettings();
  sound = new Sound();
  private countdownStep = -1;
  private read = () => this.input.read(!!this.match && filming(this.match.state));
  private introAt = 0; // how much of the versus screen has been heard
  match: Controller | null = null;
  brawl = new Brawl();
  private main: Screen | null = null;
  private theater: Theater | null = null; // the little stage of the Fighters screen, while it is open
  debug = false;
  paused = false;
  adv = new FrameAdvTracker();
  training: { dummy: number; mode: DummyMode; percent: number; lastState: number; panel: HTMLElement; weaponBtn: HTMLElement; ultBtn: HTMLElement } | null = null;
  private acc = 0;
  private last = performance.now();
  private lastRaf = 0;
  private renderer2: Renderer | null = null;
  private fx2 = new Effects();
  private padPrev = { up: false, down: false, left: false, right: false, a: false, b: false, start: false };
  private padPrevButtons: boolean[] = [];
  /** Waiting for a key or button to bind on the Controls screen. */
  private capture: Capture | null = null;
  practice: PracticeSetup = { me: 0, cpus: [{ char: -1, level: 1 }], stage: DEFAULT_STAGE, stocks: 3, timer: false, weapons: true, ez: false, breakouts: DEFAULT_SETTINGS.breakouts };
  private sparring = { ez: false, breakouts: DEFAULT_SETTINGS.breakouts }; // how combos work in training
  private practicing = false;
  /** Sim frames left at one-third speed (offline, match-winning KO). */
  private slowmo = 0;
  // Online play
  conn = new Connection();
  lobby: LobbyState | null = null;
  mySlot = -1;
  online: { players: StartPlayer[]; session: RollbackSession } | null = null;
  private room: Select | null = null;
  private waiting = 0; // who trains while you wait for the server
  private banner: HTMLElement | null = null;
  private toastEl: HTMLElement | null = null;

  constructor() {
    window.addEventListener('keydown', (e) => this.onKey(e));
    // Audio may only start after a user gesture.
    const unlock = () => this.sound.unlock();
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);
    this.sound.setVolumes(this.settings.volume, this.settings.mix);
    this.applyDetail();
    document.getElementById('ui')!.addEventListener('click', (e) => {
      const on = (e.target as HTMLElement).closest('button:not(.finish), .stepper');
      if (on) this.sound.menu(on.matches('.plank, .fight, .primary') ? 'confirm' : on.textContent === 'Back' ? 'back' : 'click');
    });
    document.getElementById('ui')!.addEventListener('focusin', () => { if (performance.now() - this.ui.shownAt > 80) this.sound.menu('hover'); });
    this.ui.onBack = () => { if (!this.ui.current?.el.matches('.finish')) this.sound.menu('back'); };
    this.ui.onTide = (kind) => this.sound.flood(kind !== 'back');
    this.ui.rider = () => { const me = this.lobby?.players.find((p) => p.slot === this.mySlot); return { char: Math.max(0, me ? charIndex(me.char) : this.practice.me), color: me?.color ?? 0 }; };
    this.conn.onMessage = (m) => this.onServer(m);
    this.conn.onStatus = (st, detail) => this.onConnStatus(st, detail);
    this.showBrawl();
    prepareMenus();
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.sound.ambience(null); });
    this.renderer.onStep = (char, x, y, slot) => {
      if (this.match) this.sound.step(char, this.pan(x, y));
      const s = this.match?.state ?? this.brawl?.state;
      if (s) this.fx.tread(s, slot, x, y);
    };
    this.keepAliveInBackground();
    const q = new URLSearchParams(location.search);
    const room = q.get('room')?.toUpperCase() ?? '';
    if (q.has('fakeLag') || q.has('loopback')) this.startLoopback(Number(q.get('fakeLag')) || 0, Number(q.get('jitter')) || 0, q.has('delay') ? Number(q.get('delay')) : this.settings.inputDelay);
    else if (room.length === ROOM_CODE_LENGTH) this.connect({ t: 'join', code: room, name: this.settings.name || 'Player' }); // share link
    else this.mainMenu();
    requestAnimationFrame(this.loop);
  }

  private applyDetail() {
    this.renderer.low = this.fx.low = this.settings.lowDetail;
    this.renderer.resize();
  }

  // ---------- loop ----------

  private loop = (now: number) => {
    requestAnimationFrame(this.loop); // first, so an error in one frame can't stop the game
    this.lastRaf = performance.now();
    this.pollPad();
    this.advance(now);
    this.draw();
  };

  private advance(now: number) {
    this.acc = Math.min(this.acc + Math.max(0, now - this.last), 250);
    this.last = now;
    for (;;) {
      const step = this.slowmo > 0 ? STEP * 3 : STEP;
      if (this.acc < step) break;
      this.tick();
      this.acc -= step;
    }
  }

  /** Browsers stop animation frames in background tabs; online matches keep simulating from a worker timer so nobody else freezes. */
  private keepAliveInBackground() {
    try {
      const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 16)'], { type: 'text/javascript' })));
      w.onmessage = () => {
        if (this.match && !this.match.pausable && performance.now() - this.lastRaf > 100) this.advance(performance.now());
      };
    } catch {
      // No workers: the match just pauses while the tab is hidden.
    }
  }

  private tick() {
    const m = this.match, u = m && !(this.paused && m.pausable) ? ultOf(m.state) : null;
    const shown = m ? null : this.ui.current?.el.matches('.finish') ? this.cheer : this.theater?.music;
    if (shown) this.sound.scene(...shown);
    else this.sound.scene(u?.mv.cutscene && u.fr <= u.mv.cutscene ? (u.fr - 1 - u.mv.lead!) / 60 : null, u?.id); // below 0 while they are being caught
    if (!m && this.ui.current?.el.matches('.cs, .fx, .finish')) return; // nobody sees the beach from here
    if (!m) {
      const events = this.brawl.update(this.renderer, this.fx);
      if (this.ui.current === this.main) this.hear(events, 0.2); // quietly, and not while you set the volume or wait in a room
      this.renderer.update(this.brawl.state);
      this.fx.update(this.brawl.state);
      this.weather(this.brawl.state, []);
      return;
    }
    this.input.enabled = !this.ui.open;
    if (this.paused && m.pausable) return void this.input.read();
    const events = m.tick();
    for (const id of m.cancelled?.() ?? []) this.fx.cancel(id);
    for (const e of events) this.fx.handle(e, m.state, this.renderer);
    this.hear(events);
    if (this.slowmo > 0) this.slowmo--;
    if (m.pausable && events.some((e) => e.kind === 'ko')) this.slowmo = Math.max(this.slowmo, 8); // the hardest frames of a knockout linger
    this.watchFinalBlow(m, events);
    this.countdownBeeps(m.state);
    this.adv.onEvents(events);
    this.adv.update(m.state);
    if (this.training) this.trainingAfterTick(m.state);
    this.renderer.update(m.state);
    this.fx.update(m.state);
    this.weather(m.state, events);
    const o = this.online;
    if ((o || this.practicing) && m.state.phase === PHASE.OVER) this.prepareFinish(m);
    // The ending is final once every player's inputs past it are known.
    if (o && m.state.phase === PHASE.OVER && o.session.confirmed >= m.state.endFrame + 90) this.finishOnline();
    else if (this.practicing && m.state.phase === PHASE.OVER && m.state.frame >= m.state.endFrame + 90) this.finishPractice();
    const mir = m.mirror?.();
    if (mir && this.renderer2) {
      for (const id of mir.cancelled) this.fx2.cancel(id);
      for (const e of mir.events) this.fx2.handle(e, mir.state, this.renderer2);
      this.renderer2.update(mir.state);
      this.fx2.update(mir.state);
    }
  }

  /** How far left (-0.7) or right (0.7) something in the arena is heard. */
  private pan(x: number, y: number) {
    return Math.max(-0.7, Math.min(0.7, ((this.renderer.toScreen(x, y)[0] / this.renderer.W) * 2 - 1) * 0.7));
  }

  private hear(events: SimEvent[], gain = 1) {
    for (const e of events) this.sound.play(e, this.pan(e.x, e.y), gain);
  }

  /** Surf at the Lagoon; rain on Downpour, and thunder a moment after each flash of lightning. */
  private weather(s: GameState, events: SimEvent[]) {
    const where = STAGES[s.stage].id;
    this.sound.ambience(document.hidden ? null : where === 'downpour' ? 'rain' : where === 'lagoon' ? 'sea' : null);
    if (where !== 'downpour') return;
    if (events.some((e) => e.kind === 'ko')) this.sound.thunder(0.16, 0.5); // a KO brings lightning too
    else if (this.renderer.time % LIGHTNING_EVERY === 0 && !this.fx.cheer) this.sound.thunder(0.25, 0.5 + Math.random() * 0.8);
  }

  /** When a hit is sure to KO the last stock that decides the match: zoom in, and offline slow down too. Visual only. */
  private watchFinalBlow(m: Controller, events: SimEvent[]) {
    const s = m.state;
    if (this.renderer.focus || s.phase !== PHASE.PLAY || s.stocks === 0) return;
    for (const e of events) {
      if (e.kind !== 'hit' || e.victim === undefined || s.fighters[e.victim].stocks !== 1) continue;
      // Play it out on a copy with a hard CPU trying to save the victim: if even that fails, the KO is sure.
      const ahead = structuredClone(s);
      const rescuer = new Cpu(e.victim, 2, 1);
      for (let i = 0; i < 90; i++) {
        step(ahead, ahead.fighters.map((_, k) => (k === e.victim ? rescuer.input(ahead) : 0)), null);
        if (ahead.phase === PHASE.OVER) {
          if (ahead.fighters[e.victim].state !== ST.OUT) return; // the timer ran out instead
          this.renderer.focus = { slot: e.victim, frames: i + 12 };
          if (m.pausable) this.slowmo = Math.min(45, i + 8);
          return;
        }
      }
    }
  }

  /** The versus screen's sounds, then beeps on Ready, Set and Fight. */
  private countdownBeeps(s: GameState) {
    if (s.phase !== PHASE.COUNTDOWN) {
      this.countdownStep = -1;
      return;
    }
    if (s.phaseTimer > READY_FRAMES) {
      const t = COUNTDOWN_FRAMES - s.phaseTimer, { slams, vs, leave } = beats(s.fighters.length), now = (at: number) => at > this.introAt && at <= t;
      if (slams.some(now)) this.sound.intro('panel');
      if (now(vs)) this.sound.intro('versus');
      if (now(leave)) this.sound.intro('open');
      this.introAt = Math.max(this.introAt, t);
      return;
    }
    const step = s.phaseTimer > 60 ? 2 : s.phaseTimer > 30 ? 1 : 0;
    if (step !== this.countdownStep) this.sound.beep(step);
    this.countdownStep = step;
  }

  private draw() {
    const m = this.match;
    if (!m && this.ui.current?.el.matches('.cs, .fx, .finish')) return;
    const s = m ? m.state : this.brawl.state;
    const keys = MOVE_ACTIONS.map((a) => keyLabel(this.input.bindings.keys[a][0] ?? ''));
    const plain = (['attack', 'up', 'down', 'dodge'] as const).map((a) => keyLabel(this.input.bindings.keys[a][0] ?? '')) as [string, string, string, string];
    const skip = m?.pausable ? keyLabel(this.input.bindings.keys.attack[0] ?? 'Enter') : undefined;
    const hud = (me: number) => ({ names: m!.names, pings: m!.pings(), me, keys, skip, plain, combos: this.settings.combos });
    this.renderer.draw(s, {
      fx: this.fx,
      behind: m ? undefined : this.brawl.draw,
      hud: m ? hud(m.localSlot) : null,
      debug: m && this.debug ? { net: m.net(), adv: this.adv.value } : null,
    });
    const mir = m?.mirror?.();
    if (mir && this.renderer2) {
      this.renderer2.draw(mir.state, { fx: this.fx2, hud: hud(1), debug: this.debug ? { net: mir.net, adv: null } : null });
    }
  }

  /** ?fakeLag=120&jitter=30: two rollback clients side by side. fakeLag is the one-way delay in ms. */
  startLoopback(lag: number, jitter: number, delay: number) {
    document.body.classList.add('split');
    const c2 = h('canvas', { id: 'game2' });
    document.body.append(c2);
    this.renderer.resize();
    this.renderer2 = new Renderer(c2);
    const cfg = { stage: 0, stocks: 3, timer: false, weapons: false, seed: (Math.random() * 2 ** 31) | 0, players: [{ char: 0, color: 0 }, { char: 0, color: 1, cpu: true }] };
    let sa: RollbackSession | null = null;
    let sb: RollbackSession | null = null;
    const toB = new FakeLink(lag, jitter, (msg) => sb?.receive(msg, 0));
    const toA = new FakeLink(lag, jitter, (msg) => sa?.receive(msg, 1));
    sa = new RollbackSession(createGame(cfg), 2, 0, delay, (msg) => toB.send(msg));
    sb = new RollbackSession(createGame(cfg), 2, 1, delay, (msg) => toA.send(msg));
    const bot = simpleBot();
    const ping = () => [lag * 2, lag * 2];
    const names = ['P1 (keys)', 'P2 (bot)'];
    const a = new RollbackController(sa, names, 0, this.read, ping);
    const b = new RollbackController(sb, names, 1, () => bot(sb!.state, 1), ping);
    this.debug = true;
    this.startMatch(new LoopbackPair(a, b));
    this.renderer2.reset(sb.state);
  }

  // ---------- input for menus ----------

  private onKey(e: KeyboardEvent) {
    if (this.capture) {
      e.preventDefault();
      if (e.code === 'Escape') this.capture.cancel();
      else if (this.capture.kind === 'keys' && e.code !== 'F1') this.capture.done(e.code);
      return;
    }
    if (e.code === 'F1') {
      e.preventDefault();
      this.debug = !this.debug;
      return;
    }
    if (this.ui.handleKey(e)) return;
    if (!this.match) return;
    if (!e.repeat && ['Enter', 'Space', ...this.input.bindings.keys.attack].includes(e.code)) this.skipIntro();
    if (e.code === 'Escape') this.pause();
    else if (this.training && e.code === 'KeyR') this.trainingReset();
  }

  private pollPad() {
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const prevButtons = this.padPrevButtons;
    this.padPrevButtons = pad.buttons.map((x) => x.pressed);
    if (this.capture) {
      const i = this.padPrevButtons.findIndex((p, k) => p && !prevButtons[k]);
      if (this.capture.kind === 'pad' && i >= 0) this.capture.done(i);
      return;
    }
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
    else if (edge('a')) this.skipIntro();
    this.padPrev = now;
  }

  // ---------- matches ----------

  startMatch(c: Controller) {
    this.match?.dispose?.();
    this.finish = null;
    this.match = c;
    this.paused = false;
    this.fx.clear();
    this.adv = new FrameAdvTracker();
    this.introAt = 0;
    this.renderer.still = null;
    this.renderer.reset(c.state);
    this.ui.hide(true);
  }

  /** Offline only: online, everybody watches the versus screen together. */
  private skipIntro() {
    const s = this.match?.pausable ? this.match.state : null;
    if (!s || s.phase !== PHASE.COUNTDOWN || s.phaseTimer <= READY_FRAMES + LEAVE) return;
    s.phaseTimer = READY_FRAMES + LEAVE; // the slabs still fly apart
    this.introAt = INTRO_FRAMES - LEAVE - 1; // and nothing that was skipped is heard
  }

  endMatch() {
    this.match?.dispose?.();
    this.match = null;
    this.paused = false;
    this.practicing = false;
    this.slowmo = 0;
    this.closeTraining();
    this.fx.clear();
    this.showBrawl();
  }

  /** Behind every menu. */
  private showBrawl() {
    this.renderer.still = VIEW;
    this.renderer.reset(this.brawl.state);
  }

  pause() {
    if (!this.match || this.ui.open) return;
    this.paused = true;
    this.pauseMenu();
  }

  private pauseMenu() {
    if (!this.match) return;
    this.nameKeys();
    const ch = ROSTER[this.match.state.fighters[this.match.localSlot].char];
    const resume = () => { this.paused = false; this.ui.hide(); };
    const again = () => this.pauseMenu();
    this.ui.show({
      el: pauseScreen(this.match.state.fighters[this.match.localSlot], this.match.state.ez, [
        ['Resume', resume],
        ['Move list', () => this.moveList(ch.id, again)],
        ['Sound', () => this.soundScreen(again)],
        ...(this.training ? [['Change fighters', () => { this.endMatch(); this.trainingSetup(); }] as [string, () => void]] : []),
        [`Detail: ${this.settings.lowDetail ? 'low' : 'high'}`, () => {
          this.settings.lowDetail = !this.settings.lowDetail;
          saveSettings(this.settings);
          this.applyDetail();
          const i = this.ui.focusIndex();
          again();
          this.ui.focusAt(i);
        }],
        this.online ? ['Leave match', () => this.leaveOnline()] : ['Quit to menu', () => { this.endMatch(); this.mainMenu(); }],
      ]),
      back: resume,
    });
  }

  // ---------- screens ----------

  mainMenu() {
    this.ui.show(this.main = {
      el: titleScreen([
        { id: 'online', label: 'Play online', hint: 'Up to four players, each at their own PC. Send your friends the room code.', run: () => this.onlineMenu() },
        { id: 'cpu', label: 'Practice against the CPU', hint: 'One to three opponents, as nasty as you like.', run: () => this.practiceSetup() },
        { id: 'training', label: 'Training', hint: 'A dummy that never gets tired. Try out combos and see every hitbox.', run: () => this.trainingSetup() },
        { id: 'fighters', label: 'Fighters', hint: 'Meet them all and watch every move, combo and ultimate.', run: () => this.moveList(ROSTER[Math.floor(Math.random() * ROSTER.length)].id, () => this.mainMenu()) },
        { id: 'controls', label: 'Controls', hint: 'Every key and button, and how to change them.', run: () => this.controls() },
        { id: 'settings', label: 'Settings', hint: 'Your name, sound and picture quality.', run: () => this.settingsScreen() },
      ], () => this.brawl.dead),
    });
  }

  // ---------- online ----------

  private viewIs(v: string) {
    return this.ui.current?.el.dataset.view === v;
  }

  toast(msg: string, ms = 3500) {
    this.toastEl?.remove();
    const t = h('div', { class: 'toast', role: 'status' }, msg);
    this.toastEl = t;
    document.body.append(t);
    setTimeout(() => t.remove(), ms);
  }

  private setBanner(text: string | null) {
    this.banner?.remove();
    this.banner = text ? h('div', { class: 'banner', role: 'status' }, text) : null;
    if (this.banner) document.body.append(this.banner);
  }

  onlineMenu(error = '', code = '') {
    const s = this.settings;
    const name = h('input', { value: s.name, maxlength: 16, placeholder: 'Player', autocomplete: 'off' }) as HTMLInputElement;
    name.addEventListener('input', () => { s.name = cleanName(name.value); saveSettings(s); });
    const codeIn = h('input', { value: code, maxlength: ROOM_CODE_LENGTH, placeholder: 'ABCDE', autocomplete: 'off', class: 'code-input' }) as HTMLInputElement;
    const msg = h('p', { class: 'error', role: 'alert' }, error);
    const join = () => {
      const c = codeIn.value.trim().toUpperCase();
      if (c.length !== ROOM_CODE_LENGTH) {
        msg.textContent = 'Room codes have 5 letters.';
        return;
      }
      this.connect({ t: 'join', code: c, name: s.name || 'Player' });
    };
    codeIn.addEventListener('keydown', (e) => { if (e.code === 'Enter') join(); });
    const make = small({ label: 'Create room', run: () => this.connect({ t: 'create', name: s.name || 'Player' }) }, 0, coral), enter = small({ label: 'Join room', run: join, color: sea }, 1, coral);
    const el = board({
      picture: 'online', title: 'Play online', color: coral, wide: 560,
      rows: [
        h('label', { class: 'field' }, 'Your name', name),
        h('div', { class: 'board-pair' }, h('p', {}, 'Start a room and send your friends its code.'), make.el),
        h('div', { class: 'board-pair' }, h('label', { class: 'field' }, 'Or type the code a friend sent you', codeIn), enter.el),
        msg,
      ],
      actions: [{ label: 'Back', run: () => this.mainMenu(), color: ocean }],
    });
    let start = -1;
    animate(el, (t) => { if (start < 0) start = t; make.draw(t, start); enter.draw(t, start); });
    this.ui.show({
      el,
      back: () => this.mainMenu(),
    });
  }

  private connect(hello: ClientMsg) {
    this.waiting = Math.floor(Math.random() * ROSTER.length);
    this.showConnecting('Connecting…');
    this.conn.start(hello);
  }

  private showConnecting(title: string, detail = '') {
    const el = board({
      picture: 'wait', title, word: title.split(' server')[0].replace('…', ''), color: sun,
      rows: [performer(this.waiting, 2, 'performer wide'), h('p', {}, detail || 'Getting a line to the server.')],
      actions: [{ label: 'Cancel', run: () => this.leaveOnline(true), color: coral }],
    });
    el.dataset.view = 'connecting';
    this.ui.show({
      el,
      back: () => this.leaveOnline(true),
    });
  }

  private onConnStatus(st: Status, detail?: string) {
    if (st === 'connecting' && this.viewIs('connecting')) this.showConnecting('Connecting…');
    else if (st === 'waking' && this.viewIs('connecting')) this.showConnecting('Waking up server…', 'The free server sleeps when nobody is playing. Starting it can take up to a minute.');
    else if (st === 'reconnecting') this.setBanner('Reconnecting…');
    else if (st === 'open') this.setBanner(null);
    else if (st === 'failed') {
      this.setBanner(null);
      this.dropOnline();
      this.onlineMenu(detail ?? 'Disconnected.');
    }
  }

  private onServer(m: ServerMsg) {
    switch (m.t) {
      case 'joined': {
        const resumed = this.lobby?.code === m.code && this.mySlot === m.slot;
        this.mySlot = m.slot;
        history.replaceState(null, '', `${location.pathname}?room=${m.code}`);
        if (resumed) this.online?.session.resendRecent();
        break;
      }
      case 'lobby': {
        const before = this.lobby;
        this.lobby = m;
        if (this.online) {
          for (const p of m.players) {
            const was = before?.players.find((x) => x.slot === p.slot);
            if (was?.connected && !p.connected && p.slot !== this.mySlot) this.toast(`Waiting for ${p.name} to reconnect…`, 5000);
            // Inputs relayed while their old socket was closing are lost; send ours again to fill the gap.
            if (was && !was.connected && p.connected) this.online.session.resendRecent();
          }
        } else if (this.viewIs('lobby') || this.viewIs('connecting')) this.showLobby();
        break;
      }
      case 'start':
        this.startOnline(m);
        break;
      case 'in':
      case 'ck': {
        const o = this.online;
        const i = o ? o.players.findIndex((p) => p.slot === m.p) : -1;
        if (o && i >= 0) o.session.receive(m.t === 'in' ? { t: 'in', f: m.f, b: m.b, fr: m.fr, d: m.d } : { t: 'ck', f: m.f, h: m.h }, i);
        break;
      }
      case 'left':
        if (this.online) this.endOnline(`${m.name} left the match.`);
        break;
      case 'err':
        if (this.mySlot < 0) {
          // Create/join was refused.
          this.leaveOnline(true);
          this.onlineMenu(m.msg);
        } else this.toast(m.msg);
        break;
    }
  }

  /** The room stays on screen between messages; only what changed is redone. */
  private showLobby() {
    const model = () => this.lobby && lobbyModel(this.lobby, this.mySlot, (msg) => this.conn.send(msg), { copyLink: () => this.copyInvite(), leave: () => this.leaveOnline() });
    let last = model();
    if (!last) return;
    if (this.viewIs('lobby')) return this.room!.update();
    this.room = new Select(() => (last = model() ?? last)!);
    this.room.el.dataset.view = 'lobby';
    // No back action: K and Esc are game buttons too, so leaving takes the Leave room button.
    this.ui.show({ el: this.room.el });
  }

  private copyInvite() {
    if (!this.lobby) return;
    const link = `${location.origin}${location.pathname}?room=${this.lobby.code}`;
    navigator.clipboard?.writeText(link).then(() => this.toast('Invite link copied'), () => this.toast(link, 8000));
  }

  private startOnline(m: Extract<ServerMsg, { t: 'start' }>) {
    const players = [...m.players].sort((a, b) => a.slot - b.slot);
    const local = players.findIndex((p) => p.slot === this.mySlot);
    if (local < 0) return;
    const cfg: MatchConfig = {
      stage: Math.max(0, STAGE_IDS.indexOf(m.settings.stage)),
      stocks: m.settings.stocks,
      timer: m.settings.timer,
      weapons: m.settings.weapons,
      ez: m.settings.ez,
      breakouts: m.settings.breakouts,
      seed: m.seed,
      players: players.map((p) => ({ char: charIndex(p.char), color: p.color })),
    };
    const session = new RollbackSession(createGame(cfg), players.length, local, this.settings.inputDelay, (msg) => this.conn.send(msg));
    const pings = () => players.map((p) => (p.slot === this.mySlot ? this.conn.rtt : (this.lobby?.players.find((x) => x.slot === p.slot)?.ping ?? null)));
    this.online = { players, session };
    this.startMatch(new RollbackController(session, players.map((p) => p.name), local, this.read, pings));
  }

  private finish: Finish | null = null;
  /** How far the winner's sound is, and whose it is. */
  private cheer: [number, string] | null = null;
  /** Paints the victory screen a piece per frame while the last blow still hangs in the air. */
  private prepareFinish(m: Controller) {
    const { winner, fighters } = m.state, who = ({ char, color }: { char: number; color: number }) => ({ char, color });
    if (winner < 0) return;
    this.finish ??= new Finish(who(fighters[winner]), fighters.filter((_, i) => i !== winner).map(who), m.names[winner]);
    this.finish.warm(...finishSize(this.settings.lowDetail));
  }

  /** Everybody watches the winner for a moment; then come the `results`. */
  private celebrate(results: Screen) {
    const f = this.finish, id = f && ROSTER[f.won.char].id;
    this.finish = null;
    results.who = f?.won;
    if (!f) { this.endMatch(); return this.ui.show(results); } // a draw
    const game = document.getElementById('game') as HTMLCanvasElement, still = h('canvas', { width: game.width, height: game.height });
    still.getContext('2d')!.drawImage(game, 0, 0);
    this.cheer = [0, `win ${id}`];
    this.endMatch();
    const screen = finishScreen(f, still, this.settings.lowDetail, (s) => { this.cheer![0] = s; }, () => { if (this.ui.current === screen) this.ui.show(results); }); // not if the next match has begun meanwhile
    this.ui.show(screen);
  }

  private finishOnline() {
    const m = this.match!;
    const state = structuredClone(m.state);
    const names = m.names;
    this.conn.send({ t: 'over' });
    this.online = null;
    this.celebrate({ el: resultsScreen(state, names, [['Back to lobby', () => this.showLobby()]]), sudden: true });
  }

  private endOnline(msg: string) {
    this.online = null;
    this.endMatch();
    this.toast(msg, 5000);
    this.showLobby();
  }

  private dropOnline() {
    this.online = null;
    this.lobby = null;
    this.mySlot = -1;
    if (this.match) this.endMatch();
    history.replaceState(null, '', location.pathname);
  }

  /** Leaves the room (and any match) and closes the connection. */
  leaveOnline(toOnlineMenu = false) {
    this.conn.stop();
    this.setBanner(null);
    this.dropOnline();
    if (toOnlineMenu) this.onlineMenu();
    else this.mainMenu();
  }

  /** Who they are and everything they can do, shown on a stage of its own. */
  /** The move list shows the keys the player really has to press. */
  private nameKeys() {
    for (const [k, a] of Object.entries({ J: 'attack', W: 'up', S: 'down', 1: 'm1', 2: 'm2', 3: 'm3', 4: 'm4', 5: 'm5' } as Record<string, Action>)) KEYS[k] = keyLabel(this.input.bindings.keys[a][0] ?? k);
  }

  moveList(charId: string, back: () => void) {
    this.nameKeys();
    const char = Math.max(0, ROSTER.findIndex((c) => c.id === charId)), color = this.match?.state.fighters.find((f) => f.char === char)?.color ?? 0;
    const leave = () => { this.theater = null; back(); };
    const { el, theater } = fightersScreen(char, color, leave, (e) => { if (!this.match) this.hear(e, 0.5); }, this.match?.state.ez);
    this.theater = theater;
    this.ui.show({ el, back: leave });
  }

  // ---------- practice vs CPU ----------

  practiceSetup() {
    const p = this.practice, back = () => this.mainMenu();
    let active = 0; // whose fighter is being picked
    const seat = (i: number) => (i ? p.cpus[i - 1] : null);
    this.ui.show({
      el: new Select(() => ({
        title: active ? `Choose a fighter for CPU ${active}` : 'Choose your fighter',
        seats: [
          { who: this.settings.name || 'You', color: 0, char: p.me },
          ...p.cpus.map((c, k) => ({ who: `CPU ${k + 1}`, color: k + 1, char: c.char, level: c.level })),
          ...(p.cpus.length < 3 ? [null] : []),
        ],
        active,
        pick: (c) => {
          const s = seat(active);
          if (s) s.char = c; else p.me = c;
          this.sound.pick(c);
          if (active === p.cpus.length) return true;
          active++; // on to the next one
          return false;
        },
        random: true,
        choose: (i) => { active = i; },
        open: 'Add a CPU',
        add: () => { p.cpus.push({ char: -1, level: p.cpus[p.cpus.length - 1].level }); active = p.cpus.length; },
        remove: p.cpus.length > 1 ? (i) => { p.cpus.splice(i - 1, 1); active = Math.min(active, p.cpus.length); } : undefined,
        setLevel: (i, v) => { seat(i)!.level = v; },
        stage: p.stage,
        setStage: (i) => { p.stage = i; },
        rules: [
          { label: 'Stocks', value: p.stocks, options: [1, 2, 3, 4, 5], show: String, set: (v) => { p.stocks = v; } },
          { label: 'Timer', value: p.timer, options: [false, true], show: (v) => (v ? '3 minutes' : 'Off'), set: (v) => { p.timer = v; } },
          { label: 'Weapons and orbs', value: p.weapons, options: [true, false], show: (v) => (v ? 'On' : 'Off'), set: (v) => { p.weapons = v; } },
          ...combatRules(p, (c) => Object.assign(p, c)),
        ],
        buttons: [{ label: 'Back', run: back }, { label: 'Fight!', fight: true, run: () => this.startPractice() }],
      })).el,
      back,
    });
  }

  startPractice() {
    const p = this.practice;
    const pick = (c: number) => (c < 0 ? Math.floor(Math.random() * ROSTER.length) : c);
    const seed = (Math.random() * 2 ** 31) | 0;
    const cfg: MatchConfig = {
      stage: p.stage, stocks: p.stocks, timer: p.timer, weapons: p.weapons, ez: p.ez, breakouts: p.breakouts, seed,
      players: [p.me, ...p.cpus.map((c) => c.char)].map((c, i) => ({ char: pick(c), color: i, cpu: i > 0 })),
    };
    const sources: InputSource[] = [this.read, ...p.cpus.map((c, k) => new Cpu(k + 1, c.level, seed + k + 1).input)];
    const names = [this.settings.name || 'You', ...p.cpus.map((c, k) => `CPU ${k + 1}`)];
    this.startMatch(new OfflineController(new LocalMatch(cfg, sources), names));
    this.practicing = true;
  }

  private finishPractice() {
    const m = this.match!;
    const state = structuredClone(m.state);
    const names = m.names;
    this.celebrate({
      el: resultsScreen(state, names, [
        ['Play again', () => this.startPractice()],
        ['Change setup', () => this.practiceSetup()],
        ['Main menu', () => this.mainMenu()],
      ]),
      back: () => this.practiceSetup(),
      sudden: true,
    });
  }

  trainingSetup(me = 0, dummy = 0, stage = DEFAULT_STAGE) {
    const back = () => this.mainMenu();
    let active = 0;
    this.ui.show({
      el: new Select(() => ({
        title: active ? 'Choose a fighter for the dummy' : 'Choose your fighter',
        seats: [{ who: this.settings.name || 'You', color: 0, char: me }, { who: 'Dummy', color: 1, char: dummy }],
        active,
        pick: (c) => {
          if (active) dummy = c; else me = c;
          this.sound.pick(c);
          return !!active || !(active = 1);
        },
        random: true,
        choose: (i) => { active = i; },
        stage,
        setStage: (i) => { stage = i; },
        rules: combatRules(this.sparring, (c) => { this.sparring = c; }),
        buttons: [{ label: 'Back', run: back }, { label: 'Train!', fight: true, run: () => this.startTraining(...([me, dummy].map((c) => (c < 0 ? Math.floor(Math.random() * ROSTER.length) : c)) as [number, number]), stage) }],
      })).el,
      back,
    });
  }

  startTraining(me: number, dummy: number, stage: number) {
    const sparring = new Cpu(1, 1, 11);
    const sources: InputSource[] = [
      this.read,
      (s) => (this.training?.mode === 'block' ? IN_BLOCK : this.training?.mode === 'fight back' ? sparring.input(s) : this.training?.mode === 'jump' && s.frame % 70 === 0 ? IN_JUMP : 0),
    ];
    const lm = new LocalMatch({ stage, stocks: 0, timer: false, weapons: false, ...this.sparring, seed: 7, players: [{ char: me, color: 0 }, { char: dummy, color: 1, cpu: true }] }, sources);
    lm.state.phase = PHASE.PLAY;
    this.startMatch(new OfflineController(lm, [this.settings.name || 'You', 'Dummy']));
    this.openTraining();
  }

  private openTraining() {
    const key = (a: Action) => keyLabel(this.input.bindings.keys[a][0] ?? '');
    const side = document.getElementById('side')!;
    const pct = h('span', { class: 'big' }, '0');
    const t = { dummy: 1, mode: 'stand' as DummyMode, percent: 0, lastState: -1, panel: h('div', {}), weaponBtn: h('button', {}), ultBtn: h('button', {}) };
    const setPct = (p: number) => {
      t.percent = Math.max(0, Math.min(300, p));
      pct.textContent = String(t.percent);
      const d = this.match?.state.fighters[t.dummy];
      if (d) d.percent = t.percent;
    };
    const modeBtn = h('button', {}, 'Dummy: stand');
    modeBtn.addEventListener('click', () => {
      t.mode = ({ stand: 'jump', jump: 'block', block: 'fight back', 'fight back': 'stand' } as const)[t.mode];
      modeBtn.textContent = `Dummy: ${t.mode}`;
      modeBtn.blur();
    });
    const { weaponBtn, ultBtn } = t;
    ultBtn.addEventListener('click', () => {
      const f = this.match!.state.fighters[0];
      f.ult = !f.ult;
      ultBtn.blur();
    });
    weaponBtn.addEventListener('click', () => {
      const f = this.match!.state.fighters[0];
      f.weapon = (f.weapon + 1) % 4;
      f.ammo = AMMO;
      weaponBtn.blur();
    });
    const tips = h('div', {}), ezBtn = h('button', {});
    const explain = () => {
      const ez = this.match!.state.ez;
      ezBtn.textContent = `EZ Mode: ${ez ? 'on' : 'off'}`;
      ezBtn.className = ez ? 'on' : '';
      tips.replaceChildren(
        h('p', { class: 'hint' }, ez ? 'Every hit goes into every move. Land one, then press 1, 2, 3 and 4 in any order.' : 'After a hit, the moves that light up in the corner can follow. Everybody has routes of their own; a gold frame costs guts.'),
        h('dl', { class: 'keys' }, ...([
          [[`${key('up')}+${key('attack')}`], 'launch them'], [[`${key('down')}+${key('attack')}`], 'low hit, or a dive in the air'], [[key('left'), key('left'), key('attack')], 'attack out of a dash'],
          ...(ez ? [] : [[[key('m4')], 'finisher; hold it to land later'], [[key('block')], 'tapped just before a hit: parry'], [[key('dodge')], 'slips a finisher when the ring turns green'], [[key('dodge')], 'after two hits: break out, for guts']]),
          [['R'], 'reset positions'], [['F1'], 'show hitboxes'], [['Esc'], 'every move and combo'],
        ] as [string[], string][]).flatMap(([k, what]) => [h('dt', {}, keycaps(k, true)), h('dd', {}, what)])),
      );
    };
    ezBtn.addEventListener('click', () => {
      const m = this.match as OfflineController;
      this.sparring = { ez: !m.state.ez, breakouts: m.state.ez ? DEFAULT_SETTINGS.breakouts : 0 };
      Object.assign(m.match.cfg, this.sparring);
      Object.assign(m.state, this.sparring);
      for (const f of m.state.fighters) f.guts = m.state.breakouts;
      explain();
      ezBtn.blur();
    });
    const tiny = (label: string, fn: () => void) => h('button', { onclick: (e: Event) => { fn(); (e.currentTarget as HTMLElement).blur(); } }, label);
    t.panel = h('div', { class: 'side-panel' },
      h('h3', {}, 'Training'),
      h('div', { class: 'row' }, 'Dummy %', tiny('−10', () => setPct(t.percent - 10)), pct, tiny('+10', () => setPct(t.percent + 10))),
      h('div', { class: 'row' }, tiny('Reset %', () => setPct(0)), tiny('Reset positions', () => this.trainingReset())),
      h('div', { class: 'row' }, modeBtn, weaponBtn),
      h('div', { class: 'row' }, ultBtn),
      h('div', { class: 'row' }, ezBtn),
      tips,
    );
    explain();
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
    fresh.fighters[0].weapon = m.state.fighters[0].weapon;
    fresh.fighters[0].ult = m.state.fighters[0].ult;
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
    if (s.fighters.every((f) => f.state !== ST.HITSTUN && f.state !== ST.ATTACK)) s.fighters[0].guts = s.breakouts; // nobody has to earn it here
    const weapon = `Weapon: ${['none', 'sword', 'hammer', 'gun'][s.fighters[0].weapon]}`;
    if (t.weaponBtn.textContent !== weapon) t.weaponBtn.textContent = weapon; // it can be thrown or lost
    const ult = `Ultimate: ${s.fighters[0].ult ? 'ready, press 5' : 'not ready'}`;
    if (t.ultBtn.textContent !== ult) t.ultBtn.textContent = ult;
    t.panel.classList.toggle('quiet', filming(s)); // a cutscene has the whole picture
  }

  controls(waiting: { action: Action; kind: 'keys' | 'pad' } | null = null) {
    const b = this.input.bindings;
    const rerender = (next: typeof waiting = null) => {
      const i = this.ui.focusIndex();
      this.controls(next);
      this.ui.focusAt(i);
    };
    const bind = (action: Action, kind: 'keys' | 'pad') => {
      const finish = () => { this.capture = null; rerender(); };
      const cancel = finish;
      if (kind === 'keys') {
        this.capture = { kind, cancel, done: (code) => {
          for (const a of ACTIONS) b.keys[a] = b.keys[a].filter((c) => c !== code); // one action per key
          b.keys[action] = [code];
          saveBindings(b);
          finish();
        } };
      } else {
        this.capture = { kind, cancel, done: (button) => {
          for (const a of ACTIONS) b.pad[a] = b.pad[a].filter((x) => x !== button);
          b.pad[action] = [button];
          saveBindings(b);
          finish();
        } };
      }
      rerender({ action, kind });
    };
    const cell = (a: Action, kind: 'keys' | 'pad') => {
      const isWaiting = waiting?.action === a && waiting.kind === kind;
      const label = isWaiting ? (kind === 'keys' ? 'Press a key…' : 'Press a button…')
        : (kind === 'keys' ? b.keys[a].map(keyLabel) : b.pad[a].map(padLabel)).join(' / ') || (kind === 'pad' && a.startsWith('aim') ? 'Right stick' : 'Not set');
      return btn(label, () => bind(a, kind), { class: `bind${isWaiting ? ' waiting' : ''}${label.length > 13 ? ' long' : ''}` });
    };
    const back = () => { this.capture = null; this.mainMenu(); };
    const half = Math.ceil(ACTIONS.length / 2), list = (some: readonly Action[]) => h('div', { class: 'binds' }, h('b', {}), h('b', {}, 'Keyboard'), h('b', {}, 'Gamepad'), ...some.flatMap((a) => [h('span', {}, ...ACTION_LABELS[a].split(/ \((?=[^(]*\)$)/).map((part, k) => (k ? h('small', {}, part.slice(0, -1)) : part))), cell(a, 'keys'), cell(a, 'pad')]));
    this.ui.show({
      el: board({
        picture: 'controls', title: 'Controls', color: ocean, wide: 1010,
        rows: [
          h('p', {}, 'Pick a key, then press the new one. Esc cancels.'),
          h('div', { class: 'binds-all' }, list(ACTIONS.slice(0, half)), list(ACTIONS.slice(half))),
          h('p', {}, 'The left stick always moves and the right stick always aims the gun. Move 1 also gets you back to the stage. In a cutscene Space (A on a gamepad) is a vote to skip it; once every player has voted, it is over. Blocking wears down your posture; when it runs out you are helpless for a moment. Hitting the glowing orb, or grabbing it, turns 5 into your ultimate. F1 shows hitboxes and frame data.'),
        ],
        actions: [{ label: 'Back', run: back }, { label: 'Reset to defaults', color: coral, run: () => {
          this.input.bindings = structuredClone(DEFAULT_BINDINGS);
          saveBindings(this.input.bindings);
          this.capture = null;
          rerender();
        } }],
      }),
      back,
    });
  }

  settingsScreen() {
    const s = this.settings;
    const name = h('input', { value: s.name, maxlength: 16, placeholder: 'Your name', autocomplete: 'off' }) as HTMLInputElement;
    name.addEventListener('input', () => { s.name = cleanName(name.value); saveSettings(s); });
    this.ui.show({
      el: board({
        picture: 'settings', title: 'Settings', color: leaf,
        rows: [
          h('label', { class: 'field' }, 'Name shown to other players', name),
          shells('Detail', [false, true], s.lowDetail, (v) => (v ? 'Low' : 'High'), (v) => { s.lowDetail = v; saveSettings(s); this.applyDetail(); }, 'Low draws a still background, fewer particles and a less sharp picture. Use it if the game stutters.'),
          shells('Combo counter', [...COMBO_PLACES], s.combos, (v) => ({ side: 'Side', over: 'Over them', off: 'Off' })[v], (v) => { s.combos = v; saveSettings(s); }, 'At the left edge of the screen, over whoever is being hit, or not at all.'),
          shells('Input delay online', [0, 1, 2, 3, 4], s.inputDelay, String, (v) => { s.inputDelay = v; saveSettings(s); }, 'In frames. More means fewer corrections online, but controls that feel slower. 2 suits most connections.'),
        ],
        actions: [{ label: 'Back', run: () => this.mainMenu() }, { label: 'Sound', color: orchid, run: () => this.soundScreen(() => this.settingsScreen()) }],
      }),
      back: () => this.mainMenu(),
    });
  }

  soundScreen(back: () => void) {
    const s = this.settings;
    const row = (label: string, value: number, max: number, set: (v: number) => void, sample: Group) =>
      slider(label, value, max, (v) => { set(v); this.sound.setVolumes(s.volume, s.mix); }, () => { saveSettings(s); this.sound.sample(sample); });
    this.ui.show({
      el: board({
        picture: 'sound', title: 'Sound', color: orchid, wide: 600,
        rows: [
          row('Everything', s.volume, 1, (v) => { s.volume = v; }, 'hits'),
          h('p', {}, 'Each kind of sound on top of that. 100% is normal, 200% is a boost.'),
          ...(Object.keys(GROUPS) as Group[]).map((g) => row(GROUPS[g].label, s.mix[g], 2, (v) => { s.mix[g] = v; }, g)),
        ],
        actions: [{ label: 'Back', run: back }, { label: 'Reset', color: coral, run: () => { for (const g of Object.keys(GROUPS) as Group[]) s.mix[g] = 1; saveSettings(s); this.sound.setVolumes(s.volume, s.mix); this.soundScreen(back); } }],
      }),
      back,
    });
  }
}

