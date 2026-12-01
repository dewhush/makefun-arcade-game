// Prism Drift tuning: every number and colour the game uses lives here.
// The arena is a fixed 1280x720 logical field; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step in seconds (60 updates a second at any display rate). */
export const STEP = 1 / 60;

export const DRONE = {
  radius: 16,
  speed: 340,
  invulnerable: 2,
};

export const LIVES = 3;

export const SHARD = {
  radius: 13,
  points: 10,
  interval: 1.1,
  intervalJitter: 0.7,
  life: 9,
};

export const HUNTER = {
  radius: 20,
  speed: 95,
  speedPerWave: 16,
  maxSpeed: 300,
  turn: 2.4,
  interval: 3.2,
  baseMax: 2,
  maxPerWave: 1,
  cap: 9,
  grazePoints: 5,
  grazeBand: 34,
};

/** Seconds per wave; hunters get faster and one more can hunt you each wave. */
export const WAVE = { seconds: 18, max: 12 };

/** Quick pickups and grazes chain a multiplier; it decays after this many quiet seconds. */
export const COMBO = { window: 3.5, max: 8 };

export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#0d0a1f',
  arena: '#171233',
  grid: '#241b4d',
  drone: '#37e0ff',
  droneCore: '#e8fbff',
  hunter: '#ff3d8a',
  hunterCore: '#ffd7ea',
  shard: '#ffd23d',
  shardCore: '#fff3c4',
  text: '#f4f1ff',
  muted: '#a79fd0',
  danger: '#ff5d5d',
  panel: 'rgba(13, 10, 31, 0.82)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'prism-drift.best';
