// Every tuning number and colour for Glowmoth in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const MOTH = {
  radius: 16,
  speed: 430,
  dashSpeed: 1350,
  dashTime: 0.18,
  dashCooldown: 1.8,
  invulnerable: 1.5,
  glowRadius: 260,
};

export const LIVES = 3;

export const ORB = {
  radius: 11,
  points: 10,
  comboWindow: 2.5,
  maxCombo: 5,
  interval: 0.85,
  intervalJitter: 0.5,
  maxAlive: 14,
  drift: 26,
};

export const BAT = {
  radius: 20,
  speed: 150,
  speedPerWave: 24,
  wobble: 2.4,
  interval: 2.3,
  intervalScale: 0.88,
  minInterval: 0.7,
  maxAlive: 14,
  banishPoints: 25,
};

/** Seconds of play per wave, and the last wave: speeds and spawn rates stop growing there. */
export const WAVE = { seconds: 20, max: 10, banner: 2.0 };

/** Pool sizes, allocated once at boot. */
export const POOL = { orbs: 24, bats: 16, particles: 160, fireflies: 26, flowers: 9 };

export const PALETTE = {
  backdrop: '#070a18',
  gardenTop: '#141b3a',
  gardenBottom: '#1c2650',
  ground: '#26325e',
  ridgeFar: '#1a2350',
  ridgeNear: '#141c40',
  moon: '#f4ecd2',
  grassBlade: '#2e4472',
  moth: '#ffd76a',
  mothWing: '#ffe9a8',
  orb: '#ffcf4d',
  orbCore: '#fff3c4',
  bat: '#57448a',
  batWing: '#3d2c66',
  batEdge: '#9d8cff',
  batEye: '#ff4d6d',
  flowerStem: '#2e7d5b',
  flowerPetal: '#ff8fb3',
  flowerGlow: '#7de3a8',
  panel: '#10142a',
  text: '#f2f0ff',
  muted: '#9aa3c7',
  danger: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'glowmoth.best';
