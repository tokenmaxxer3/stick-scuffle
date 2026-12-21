import './style.css';
import { createGame, step } from './sim/sim';
import { InputReader } from './input/input';
import { Renderer } from './render/renderer';

// Milestone 1: offline sandbox with Ace and an idle second Ace to test movement and the camera.
const renderer = new Renderer(document.getElementById('game') as HTMLCanvasElement);
const input = new InputReader();
const state = createGame({ stage: 0, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char: 0, color: 0 }, { char: 0, color: 1 }] });
renderer.reset(state);

const STEP = 1000 / 60;
let acc = 0;
let last = performance.now();
function frame(now: number) {
  acc = Math.min(acc + now - last, 250);
  last = now;
  while (acc >= STEP) {
    step(state, [input.read(), 0], null);
    renderer.update(state);
    acc -= STEP;
  }
  renderer.draw(state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
