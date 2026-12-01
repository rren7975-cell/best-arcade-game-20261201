// Starlight Salvage — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 15,
  accel: 2800,
  maxSpeed: 430,
  drag: 2.6,
  /** Seconds of mercy after a hit or a dash. */
  invulnAfterHit: 2.0,
  invulnAfterDash: 0.35,
};

export const DASH = {
  speed: 980,
  time: 0.16,
  cooldown: 1.1,
  /** Cooldown while overdrive is running. */
  cooldownOverdrive: 0.5,
  /** Points for smashing a hazard with a dash. */
  killMine: 25,
  killHunter: 50,
  killSplitter: 40,
  killShard: 15,
};

export const LIVES = 3;

/** A wave is cleared by collecting this many cores: 6 + 2 per wave. */
export const WAVE = {
  coreQuotaBase: 6,
  coreQuotaPerWave: 2,
  clearBonusPerWave: 100,
  max: 12,
  /** Seconds of breather banner between waves. */
  bannerSeconds: 2.2,
};

/** Salvage cores: the points, the combo they feed, and how many may float at once. */
export const CORE = {
  radius: 11,
  points: 10,
  maxAlive: 7,
  spawnInterval: 1.1,
  /** Seconds a pickup keeps the combo chain alive. */
  comboWindow: 3.0,
  /** Multiplier caps at x8. */
  comboMax: 8,
};

export const MINE = {
  radius: 16,
  speed: 55,
  speedPerWave: 7,
  spawnInterval: 2.4,
  intervalScale: 0.9,
  minInterval: 0.9,
};

export const HUNTER = {
  radius: 14,
  accel: 320,
  accelPerWave: 28,
  maxSpeed: 165,
  maxSpeedPerWave: 14,
  spawnInterval: 5.5,
  intervalScale: 0.88,
  minInterval: 2.2,
  /** First wave hunters appear in. */
  firstWave: 2,
};

/** Big tumbling rocks (wave 3+) that split into two shards when dash-smashed. */
export const SPLITTER = {
  radius: 30,
  speed: 42,
  speedPerWave: 4,
  spawnInterval: 7.0,
  intervalScale: 0.9,
  minInterval: 3.5,
  firstWave: 3,
};

export const SHARD = {
  radius: 9,
  speed: 190,
};

export const PICKUP = {
  radius: 13,
  shieldInterval: 16,
  overdriveInterval: 26,
  overdriveSeconds: 8,
  /** First wave overdrive cells appear in. */
  overdriveFirstWave: 3,
};

/** A hazard that rushes past within this distance without touching pays a bonus. */
export const NEAR_MISS = { distance: 40, points: 5 };

/** How many particles / floating texts can exist at once; pools are allocated once. */
export const POOL = { particles: 220, floaters: 24 };

export const PALETTE = {
  backdropTop: '#0a1030',
  backdropBottom: '#05081a',
  nebulaA: '#1b2a6b',
  nebulaB: '#3d1b5e',
  star: '#cfe4ff',
  player: '#4de8ff',
  playerCore: '#eafcff',
  engine: '#ffb347',
  core: '#ffc94d',
  coreGlow: '#ff9d00',
  mine: '#ff4d5e',
  hunter: '#ff5ee1',
  splitter: '#c98f5f',
  shard: '#ff9a3d',
  shield: '#59ffa0',
  overdrive: '#b78cff',
  text: '#eaf2ff',
  muted: '#93a0c4',
  danger: '#ff5d6c',
  banner: '#ffd76a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-salvage.best';
