// Prism Drift entry point: wires input, world and renderer together with a fixed
// timestep loop. Screens: title (Enter/click to start), play, game over (R/click
// for instant retry). With ?shot=start|play|end&seed=N it stages one frozen scene
// for screenshots instead of running live.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { drawGame, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, EVENT_HIT, EVENT_OVER } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const world = createWorld(createRandom(seed));

let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  offsetX = (canvas.width - FIELD.width * scale) / 2;
  offsetY = (canvas.height - FIELD.height * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toField(clientX, clientY) {
  return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
}

function render(screen, best, time, shake) {
  ctx.fillStyle = '#0d0a1f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  drawGame(ctx, world.state, screen, best, time, shake);
  ctx.restore();
}

const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  render(staged.screen, staged.best, 3.2, 0);
  status.textContent = `Prism Drift ${shot} scene, score ${world.state.score}, lives ${world.state.lives}, wave ${world.state.wave}`;
} else {
  const input = createInput(canvas, toField);
  let screen = SCREEN_TITLE;
  let best = 0;
  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { best = 0; }
  let shake = 0;
  let accumulator = 0;
  let last = performance.now();

  function startRun() {
    world.reset();
    screen = SCREEN_PLAY;
    shake = 0;
    status.textContent = 'Prism Drift started. Collect shards, graze hunters, do not touch them.';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    const move = input.read();

    if (screen === SCREEN_TITLE && (move.pressed.has('Enter') || move.pressed.has('Space') || move.pressed.has('Pointer'))) {
      startRun();
    } else if (screen === SCREEN_OVER && (move.pressed.has('KeyR') || move.pressed.has('Enter') || move.pressed.has('Pointer'))) {
      startRun();
    }

    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (screen === SCREEN_PLAY) {
        const events = world.step(STEP, move, false);
        if (events & EVENT_HIT) shake = 1;
        if (events & EVENT_OVER) {
          screen = SCREEN_OVER;
          if (world.state.score > best) {
            best = world.state.score;
            try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* storage blocked: best lives in memory only */ }
          }
          status.textContent = `Game over. Final score ${world.state.score}, wave ${world.state.wave}. Press R to retry.`;
        }
      } else if (screen === SCREEN_TITLE) {
        world.step(STEP, { x: 0, y: 0, pointer: null }, true);
      }
    }
    if (shake > 0) shake = Math.max(0, shake - dt * 3);
    render(screen, best, now / 1000, shake);
  }
  requestAnimationFrame(frame);
}
