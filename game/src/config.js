// Tidebreak Harbor tuning: every number the harbor sim reads lives here, so the
// wave director, the boats and the tide ring all balance from one table.
export const VIEW = { width: 1280, height: 720 };
export const ARENA = { left: 44, top: 96, right: 1236, bottom: 676 };
export const STEP_SECONDS = 1 / 60;

export const PALETTE = {
  ink: '#14324a',
  waterDeep: '#1d8fa8',
  waterLight: '#39c2d4',
  foam: 'rgba(255,255,255,0.55)',
  wood: '#b07a45',
  woodDark: '#8a5a30',
  sand: '#f2d492',
  cream: '#fff3d6',
  gold: '#ffcf4d',
  goldDark: '#d99a16',
  playerHull: '#1d4e89',
  playerTrim: '#ffd166',
  skiff: '#e8452c',
  ram: '#f07f13',
  hulk: '#7b4bb7',
  mortar: '#16697a',
  thief: '#3aa655',
  flagship: '#26222e',
  flagshipSail: '#c22f3d',
  heart: '#ff4d6d',
  repair: '#37c978',
};

export const PLAYER_TUNING = {
  radius: 24,
  maxHull: 5,
  sailSpeed: 255,
  swiftMultiplier: 1.35,
  fireInterval: 0.14,
  bulletSpeed: 640,
  bulletRadius: 6,
  dashSpeed: 780,
  dashSeconds: 0.18,
  dashCooldown: 1.5,
  hurtInvulnerable: 1.0,
};

export const TIDE_TUNING = {
  radius: 158,
  multiplier: 3,
  pull: 150,
  driftX: 300,
  driftY: 120,
  driftPeriod: 26,
};

export const COMBO_TUNING = {
  windowSeconds: 2.6,
  killsPerStep: 4,
  maxMultiplier: 8,
};

export const ENEMY_TUNING = {
  skiff: { hp: 2, speed: 102, radius: 20, score: 100, label: 'Raider Skiff' },
  ram: { hp: 4, speed: 88, radius: 24, score: 200, label: 'Ram Barge', chargeSpeed: 445, telegraphSeconds: 0.7, chargeSeconds: 0.55 },
  hulk: { hp: 9, speed: 56, radius: 31, score: 300, label: 'Splitter Hulk', splitCount: 2 },
  mortar: { hp: 5, speed: 74, radius: 26, score: 250, label: 'Mortar Barge', range: 345, lobInterval: 2.7, splashRadius: 56, flightSeconds: 0.95 },
  thief: { hp: 3, speed: 138, radius: 19, score: 400, label: 'Lantern Thief' },
  flagship: { hp: 240, speed: 40, radius: 66, score: 3000, label: 'Flagship Gloom', burstInterval: 3.1, burstCount: 14, summonInterval: 6.5 },
};

export const PICKUP_TUNING = {
  dropChance: 0.17,
  radius: 17,
  lifetime: 11,
  tripleSeconds: 12,
  swiftSeconds: 10,
  anchorPoints: 500,
};

export const WAVE_TUNING = {
  baseCount: 6,
  perWave: 2,
  maxAlive: 16,
  spawnGapSeconds: 0.55,
  calmSeconds: 2.2,
  bossEvery: 5,
};

export const SCORE_TUNING = {
  waveClearBonus: 250,
  noHitWaveBonus: 400,
};
