// Prism Drift rules and state, with no drawing and no browser in it: the drone,
// shards to collect, hunters that home in, graze bonuses for flying close without
// touching, combo multiplier, waves, lives and score. step() advances one fixed
// step and returns what happened as bit flags. Nothing allocates after creation.

import { COMBO, DRONE, FIELD, HUNTER, LIVES, POOL_SIZE, SHARD, WAVE } from './config.js';

export const KIND_SHARD = 0;
export const KIND_HUNTER = 1;

export const EVENT_PICKUP = 1;
export const EVENT_GRAZE = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const drone = { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, invulnerable: 0 };
  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    items.push({ active: false, kind: KIND_SHARD, x: 0, y: 0, vx: 0, vy: 0, age: 0, grazed: false });
  }
  const state = {
    drone,
    items,
    score: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    combo: 1,
    comboTimer: 0,
    shardTimer: 0,
    hunterTimer: 0,
    grazes: 0,
    pickups: 0,
  };

  function reset() {
    drone.x = FIELD.width / 2;
    drone.y = FIELD.height / 2;
    drone.vx = 0;
    drone.vy = 0;
    drone.invulnerable = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.shardTimer = 0.4;
    state.hunterTimer = 1.2;
    state.grazes = 0;
    state.pickups = 0;
  }

  function freeItem() {
    for (let i = 0; i < items.length; i += 1) if (!items[i].active) return items[i];
    return null;
  }

  function edgeSpawn() {
    const side = Math.floor(random() * 4);
    if (side === 0) return { x: random() * FIELD.width, y: -30 };
    if (side === 1) return { x: random() * FIELD.width, y: FIELD.height + 30 };
    if (side === 2) return { x: -30, y: random() * FIELD.height };
    return { x: FIELD.width + 30, y: random() * FIELD.height };
  }

  function spawnShard() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_SHARD;
    item.x = 40 + random() * (FIELD.width - 80);
    item.y = 90 + random() * (FIELD.height - 140);
    item.vx = 0;
    item.vy = 0;
    item.age = 0;
    item.grazed = false;
  }

  function hunterCount() {
    let n = 0;
    for (const item of items) if (item.active && item.kind === KIND_HUNTER) n += 1;
    return n;
  }

  function hunterMax() {
    return Math.min(HUNTER.cap, HUNTER.baseMax + HUNTER.maxPerWave * (state.wave - 1));
  }

  function spawnHunter() {
    if (hunterCount() >= hunterMax()) return;
    const item = freeItem();
    if (item === null) return;
    const p = edgeSpawn();
    item.active = true;
    item.kind = KIND_HUNTER;
    item.x = p.x;
    item.y = p.y;
    item.vx = 0;
    item.vy = 0;
    item.age = 0;
    item.grazed = false;
  }

  function bumpCombo() {
    state.combo = Math.min(COMBO.max, state.combo + 1);
    state.comboTimer = COMBO.window;
  }

  /**
   * One fixed step. `move` is {x, y} in -1..1 (or a pointer target in move.pointer).
   * With `harmless` set (title backdrop) hunters drift but nothing scores or hits.
   */
  function step(dt, move, harmless) {
    let events = 0;
    state.elapsed += dt;
    const newWave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (newWave !== state.wave) {
      state.wave = newWave;
      events |= EVENT_WAVE;
    }

    // Drone movement: direct velocity, same-frame response.
    let mx = move.x;
    let my = move.y;
    if (move.pointer) {
      const dx = move.pointer.x - drone.x;
      const dy = move.pointer.y - drone.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        mx = dx / d;
        my = dy / d;
      } else {
        mx = 0;
        my = 0;
      }
    }
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    drone.vx = mx * DRONE.speed;
    drone.vy = my * DRONE.speed;
    drone.x = Math.min(FIELD.width - DRONE.radius, Math.max(DRONE.radius, drone.x + drone.vx * dt));
    drone.y = Math.min(FIELD.height - DRONE.radius, Math.max(DRONE.radius, drone.y + drone.vy * dt));
    if (drone.invulnerable > 0) drone.invulnerable -= dt;

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer = SHARD.interval + random() * SHARD.intervalJitter;
    }
    state.hunterTimer -= dt;
    if (state.hunterTimer <= 0) {
      spawnHunter();
      state.hunterTimer = HUNTER.interval;
    }

    const hunterSpeed = Math.min(HUNTER.maxSpeed, HUNTER.speed + HUNTER.speedPerWave * (state.wave - 1));

    for (const item of items) {
      if (!item.active) continue;
      item.age += dt;
      if (item.kind === KIND_SHARD) {
        if (item.age > SHARD.life) {
          item.active = false;
          continue;
        }
        if (!harmless && dist2(item.x, item.y, drone.x, drone.y) < (SHARD.radius + DRONE.radius) ** 2) {
          item.active = false;
          state.score += SHARD.points * state.combo;
          state.pickups += 1;
          bumpCombo();
          events |= EVENT_PICKUP;
        }
      } else {
        // Hunter: steer toward the drone with a limited turn rate.
        const dx = drone.x - item.x;
        const dy = drone.y - item.y;
        const d = Math.hypot(dx, dy) || 1;
        const wantX = (dx / d) * hunterSpeed;
        const wantY = (dy / d) * hunterSpeed;
        const blend = Math.min(1, HUNTER.turn * dt);
        item.vx += (wantX - item.vx) * blend;
        item.vy += (wantY - item.vy) * blend;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        if (item.x < -60 || item.x > FIELD.width + 60 || item.y < -60 || item.y > FIELD.height + 60) {
          item.active = false;
          continue;
        }
        if (!harmless && drone.invulnerable <= 0) {
          const hitDist = HUNTER.radius + DRONE.radius;
          const d2 = dist2(item.x, item.y, drone.x, drone.y);
          if (d2 < hitDist * hitDist) {
            item.active = false;
            state.lives -= 1;
            state.combo = 1;
            state.comboTimer = 0;
            drone.invulnerable = DRONE.invulnerable;
            events |= EVENT_HIT;
            if (state.lives <= 0) events |= EVENT_OVER;
          } else if (!item.grazed && d2 < (hitDist + HUNTER.grazeBand) ** 2) {
            item.grazed = true;
            state.score += HUNTER.grazePoints * state.combo;
            state.grazes += 1;
            bumpCombo();
            events |= EVENT_GRAZE;
          }
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
