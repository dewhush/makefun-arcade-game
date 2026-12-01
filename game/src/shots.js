// Screenshot scenes behind ?shot=start|play|end. Each plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot:
// chase the nearest shard, flee the nearest hunter. The end scene's pilot reacts
// late, so it is caught as waves speed up, like a hurried player.

import { DRONE, FIELD, HUNTER, STEP } from './config.js';
import { EVENT_OVER, KIND_HUNTER, KIND_SHARD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 900;

function autopilot(state, care) {
  const drone = state.drone;
  let shard = null;
  let shardD = Infinity;
  let hunter = null;
  let hunterD = Infinity;
  for (const item of state.items) {
    if (!item.active) continue;
    const d = Math.hypot(item.x - drone.x, item.y - drone.y);
    if (item.kind === KIND_SHARD && d < shardD) {
      shardD = d;
      shard = item;
    }
    if (item.kind === KIND_HUNTER && d < hunterD) {
      hunterD = d;
      hunter = item;
    }
  }
  let x = 0;
  let y = 0;
  if (shard) {
    x += (shard.x - drone.x) / (shardD || 1);
    y += (shard.y - drone.y) / (shardD || 1);
  }
  if (hunter && hunterD < care) {
    const weight = (care - hunterD) / care;
    x += ((drone.x - hunter.x) / (hunterD || 1)) * weight * 1.7;
    y += ((drone.y - hunter.y) / (hunterD || 1)) * weight * 1.7;
  }
  // Stay off the walls a little.
  if (drone.x < 90) x += 0.6;
  if (drone.x > FIELD.width - 90) x -= 0.6;
  if (drone.y < 110) y += 0.6;
  if (drone.y > FIELD.height - 90) y -= 0.6;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, pointer: null };
}

/** Set `world` to the named scene and return the screen to draw and the best score. */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0, pointer: null }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const care = name === 'end' ? HUNTER.radius + DRONE.radius + 8 : 150;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, care), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
