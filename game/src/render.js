// Prism Drift drawing: canvas 2D only, no assets. Bold shapes and high contrast so
// the nearest threat reads at a glance: cyan drone, magenta spiked hunters, gold
// diamond shards on a deep indigo arena. HUD: score top centre, lives top left,
// wave top right. Screens: title, play, game over.

import { DRONE, FIELD, FONT, HUNTER, PALETTE, SHARD } from './config.js';
import { KIND_HUNTER } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

const STARS = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({ x: (i * 137.5) % FIELD.width, y: (i * 89.3) % FIELD.height, r: 1 + (i % 3) * 0.7 });
}

function drawArena(ctx) {
  ctx.fillStyle = PALETTE.arena;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 80; x < FIELD.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
  }
  for (let y = 80; y < FIELD.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(244, 241, 255, 0.5)';
  for (const star of STARS) {
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShard(ctx, item, time) {
  const pulse = 1 + Math.sin(time * 5 + item.x) * 0.12;
  const r = SHARD.radius * pulse;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = PALETTE.shard;
  ctx.fillRect(-r / 1.4, -r / 1.4, (r / 1.4) * 2, (r / 1.4) * 2);
  ctx.fillStyle = PALETTE.shardCore;
  ctx.fillRect(-r / 3.2, -r / 3.2, (r / 3.2) * 2, (r / 3.2) * 2);
  ctx.restore();
}

function drawHunter(ctx, item, time) {
  const spikes = 8;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(time * 1.6 + item.x * 0.01);
  ctx.fillStyle = PALETTE.hunter;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const angle = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? HUNTER.radius + 7 : HUNTER.radius - 4;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hunterCore;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDrone(ctx, drone, time) {
  if (drone.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return;
  const angle = Math.atan2(drone.vy, drone.vx);
  ctx.save();
  ctx.translate(drone.x, drone.y);
  if (drone.vx !== 0 || drone.vy !== 0) ctx.rotate(angle);
  ctx.fillStyle = PALETTE.drone;
  ctx.beginPath();
  ctx.moveTo(DRONE.radius + 6, 0);
  ctx.lineTo(-DRONE.radius, -DRONE.radius * 0.8);
  ctx.lineTo(-DRONE.radius * 0.4, 0);
  ctx.lineTo(-DRONE.radius, DRONE.radius * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.droneCore;
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 56);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', FIELD.width / 2, 80);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('LIVES', 28, 44);
  for (let i = 0; i < Math.max(0, state.lives); i += 1) {
    ctx.fillStyle = PALETTE.drone;
    ctx.beginPath();
    ctx.arc(36 + i * 30, 68, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`x ${Math.max(0, state.lives)}`, 36 + Math.max(0, state.lives) * 30 + 6, 77);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('WAVE', FIELD.width - 28, 44);
  ctx.font = `700 36px ${FONT}`;
  ctx.fillText(String(state.wave), FIELD.width - 28, 82);

  if (state.combo > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.shard;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 112);
  }
}

function panel(ctx, title, lines, titleColor) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 28px ${FONT}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, 330 + i * 42);
  });
}

export function drawGame(ctx, state, screen, best, time, shake) {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 14);
  }
  drawArena(ctx);
  for (const item of state.items) {
    if (!item.active) continue;
    if (item.kind === KIND_HUNTER) drawHunter(ctx, item, time);
    else drawShard(ctx, item, time);
  }
  drawDrone(ctx, state.drone, time);
  drawHud(ctx, state);
  ctx.restore();

  if (screen === SCREEN_TITLE) {
    panel(ctx, 'PRISM DRIFT', [
      'Steer with WASD, arrows, or hold the pointer',
      'Collect gold shards. Graze hunters for bonus points.',
      'Do not touch a hunter. You have 3 lives.',
      '',
      'PRESS ENTER OR CLICK TO START',
    ], PALETTE.drone);
  } else if (screen === SCREEN_OVER) {
    panel(ctx, 'GAME OVER', [
      `FINAL SCORE  ${state.score}`,
      `BEST  ${Math.max(best, state.score)}`,
      `WAVE REACHED  ${state.wave}   SHARDS  ${state.pickups}   GRAZES  ${state.grazes}`,
      '',
      'PRESS R OR CLICK FOR INSTANT RETRY',
    ], PALETTE.danger);
  }
}
