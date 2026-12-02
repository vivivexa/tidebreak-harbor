// Deterministic screenshot staging: each scene builds a real harbor state,
// sails it briefly under autopilot so bullets, splashes and shells are live,
// then freezes the frame the maker photographs. Nothing is composited.
import { STEP_SECONDS } from './config.js';
import { spawnEnemyByKind, spawnFlagshipGloom } from './enemy-fleet.js';
import { dropHarborPickup } from './pickups.js';
import { burstSplinters, burstSplash, floatingScoreText } from './particles.js';
import { resetHarborRun, stepHarborWorld } from './world.js';

function autopilotStep(world) {
  const boat = world.player;
  let nearest = null;
  let nearestDist = Infinity;
  for (const enemy of world.enemies) {
    if (enemy.hp <= 0) continue;
    const dist = Math.hypot(enemy.x - boat.x, enemy.y - boat.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = enemy;
    }
  }
  if (nearest) {
    world.input.mouseX = nearest.x;
    world.input.mouseY = nearest.y;
  }
  world.input.firing = true;
  world.input.keys.clear();
  const dx = world.tide.x - boat.x;
  const dy = world.tide.y - boat.y;
  if (dx > 30) world.input.keys.add('d');
  if (dx < -30) world.input.keys.add('a');
  if (dy > 30) world.input.keys.add('s');
  if (dy < -30) world.input.keys.add('w');
  stepHarborWorld(world, STEP_SECONDS);
}

function runAutopilot(world, steps) {
  for (let i = 0; i < steps; i += 1) autopilotStep(world);
}

function placeEnemy(world, kind, x, y, hp) {
  const enemy = spawnEnemyByKind(world, kind, x, y);
  enemy.spawnWarn = 0;
  enemy.angle = Math.atan2(world.player.y - y, world.player.x - x);
  if (hp) enemy.hp = hp;
  return enemy;
}

function ensureKind(world, kind, count, spots) {
  let alive = world.enemies.filter((enemy) => enemy.kind === kind && enemy.hp > 0).length;
  for (const [x, y] of spots) {
    if (alive >= count) break;
    placeEnemy(world, kind, x, y);
    alive += 1;
  }
}

function pinTideOnPlayer(world, offsetX, offsetY) {
  world.tide.x = world.player.x + offsetX;
  world.tide.y = world.player.y + offsetY;
  world.tide.active = true;
  world.tideMultiplier = 3;
}

export function stageCoverScene(world) {
  resetHarborRun(world);
  world.wave = 4;
  world.spawnQueue = [];
  world.bannerUntil = -1;
  world.player.x = 520;
  world.player.y = 440;
  world.player.hull = 4;
  placeEnemy(world, 'skiff', 760, 330, 2);
  placeEnemy(world, 'skiff', 830, 430, 1);
  placeEnemy(world, 'skiff', 720, 520, 2);
  placeEnemy(world, 'skiff', 300, 250, 2);
  placeEnemy(world, 'skiff', 950, 560, 2);
  const ram = placeEnemy(world, 'ram', 880, 250, 4);
  placeEnemy(world, 'ram', 250, 520, 3);
  placeEnemy(world, 'hulk', 330, 330, 7);
  const mortar = placeEnemy(world, 'mortar', 1010, 340, 5);
  const thief = placeEnemy(world, 'thief', 620, 590, 3);
  placeEnemy(world, 'skiff', 1080, 470, 2);
  placeEnemy(world, 'hulk', 1080, 210, 8);
  dropHarborPickup(world, 700, 260, 'triple');
  dropHarborPickup(world, 400, 560, 'anchor');
  dropHarborPickup(world, 620, 562, 'repair');
  const carried = world.pickups[world.pickups.length - 1];
  thief.carrying = carried;
  carried.carriedBy = thief;
  runAutopilot(world, 46);
  ensureKind(world, 'skiff', 6, [[780, 300], [860, 470], [700, 540], [280, 230], [990, 580], [1100, 430]]);
  ensureKind(world, 'ram', 2, [[900, 240], [240, 540]]);
  ensureKind(world, 'hulk', 2, [[320, 320], [1090, 200]]);
  ensureKind(world, 'mortar', 1, [[1020, 330]]);
  ensureKind(world, 'thief', 1, [[630, 580]]);
  const liveRam = world.enemies.find((enemy) => enemy.kind === 'ram' && enemy.hp > 0);
  if (liveRam) {
    liveRam.state = 'telegraph';
    liveRam.stateTimer = 0.55;
    liveRam.chargeAngle = Math.atan2(world.player.y - liveRam.y, world.player.x - liveRam.x);
    liveRam.angle = liveRam.chargeAngle;
  }
  const liveMortar = world.enemies.find((enemy) => enemy.kind === 'mortar' && enemy.hp > 0) || mortar;
  world.player.x = 505;
  world.player.y = 425;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.invulnerableUntil = -1;
  world.player.hurtFlash = 0;
  world.player.aimAngle = Math.atan2(250 - 425, 900 - 505);
  world.shells.push({
    fromX: liveMortar.x, fromY: liveMortar.y, x: liveMortar.x - 120, y: liveMortar.y + 40,
    targetX: world.player.x + 130, targetY: world.player.y - 85, t: 0.55, flight: 0.95, splashRadius: 56, label: 'Mortar Barge',
  });
  world.shells.push({
    fromX: liveMortar.x, fromY: liveMortar.y, x: liveMortar.x - 60, y: liveMortar.y + 20,
    targetX: 830, targetY: 530, t: 0.3, flight: 0.95, splashRadius: 56, label: 'Mortar Barge',
  });
  for (let i = 0; i < 4; i += 1) {
    const angle = world.player.aimAngle + (i - 1.5) * 0.05;
    world.bullets.push({
      x: world.player.x + Math.cos(angle) * (70 + i * 52),
      y: world.player.y + Math.sin(angle) * (70 + i * 52),
      vx: Math.cos(angle) * 640,
      vy: Math.sin(angle) * 640,
      radius: 6,
      life: 0.9,
    });
  }
  burstSplinters(world.particles, world.random, 700, 395);
  floatingScoreText(world.particles, 700, 375, '+900', '#ffcf4d', true);
  floatingScoreText(world.particles, 815, 475, '+600', '#ffffff', false);
  floatingScoreText(world.particles, 425, 345, '+450', '#ffffff', false);
  world.score = 18450;
  world.comboChain = 21;
  world.comboTimer = 2.0;
  world.bestCombo = 6;
  world.player.hull = 4;
  world.bannerUntil = -1;
  pinTideOnPlayer(world, 26, -14);
  world.frozen = true;
}

export function stageBossScene(world) {
  resetHarborRun(world);
  world.wave = 5;
  world.spawnQueue = [];
  world.bannerUntil = -1;
  world.player.x = 460;
  world.player.y = 480;
  world.player.hull = 4;
  const flagship = spawnFlagshipGloom(world, 850, 310, 5);
  flagship.hp = 148;
  flagship.burstTimer = 0.25;
  flagship.summonTimer = 30;
  placeEnemy(world, 'skiff', 700, 200, 2);
  placeEnemy(world, 'skiff', 1010, 430, 2);
  placeEnemy(world, 'ram', 1010, 180, 4);
  placeEnemy(world, 'skiff', 300, 220, 2);
  placeEnemy(world, 'mortar', 1120, 540, 5);
  dropHarborPickup(world, 560, 300, 'repair');
  runAutopilot(world, 42);
  ensureKind(world, 'skiff', 3, [[710, 190], [1020, 440], [290, 210]]);
  if (world.boss) world.boss.hp = Math.min(world.boss.hp, 148);
  world.player.x = 480;
  world.player.y = 470;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.invulnerableUntil = -1;
  world.player.hurtFlash = 0;
  world.player.aimAngle = Math.atan2(310 - 470, 850 - 480);
  world.score = 24600;
  world.comboChain = 17;
  world.comboTimer = 2.1;
  world.bestCombo = 5;
  world.player.hull = 4;
  world.bannerUntil = -1;
  pinTideOnPlayer(world, 40, -20);
  world.frozen = true;
}

export function stageGameOverScene(world) {
  resetHarborRun(world);
  world.wave = 6;
  world.spawnQueue = [];
  world.bannerUntil = -1;
  world.player.x = 600;
  world.player.y = 420;
  placeEnemy(world, 'skiff', 780, 320, 2);
  placeEnemy(world, 'ram', 860, 460, 4);
  placeEnemy(world, 'hulk', 360, 300, 7);
  placeEnemy(world, 'skiff', 300, 520, 2);
  placeEnemy(world, 'mortar', 1020, 300, 5);
  placeEnemy(world, 'skiff', 980, 560, 2);
  runAutopilot(world, 30);
  world.state = 'gameover';
  world.player.hull = 0;
  world.score = 32750;
  world.bestScore = 32750;
  world.deathCause = 'Ram Barge';
  world.runTime = 132;
  world.bestCombo = 8;
  world.stats = { shotsFired: 412, shotsHit: 268, raidersSunk: 74 };
  world.comboChain = 0;
  burstSplinters(world.particles, world.random, world.player.x, world.player.y);
  world.bannerUntil = -1;
  world.frozen = true;
}

export function stageTitleScene(world) {
  world.state = 'title';
  world.frozen = false;
  for (let i = 0; i < 40; i += 1) stepHarborWorld(world, STEP_SECONDS);
  world.frozen = true;
}

export function stageShotScene(world, shot) {
  if (shot === 'cover') stageCoverScene(world);
  else if (shot === 'boss') stageBossScene(world);
  else if (shot === 'over') stageGameOverScene(world);
  else stageTitleScene(world);
  return {
    scene: shot,
    state: world.state,
    score: world.score,
    wave: world.wave,
    hull: world.player.hull,
    enemies: world.enemies.filter((enemy) => enemy.hp > 0).length,
    kinds: world.enemies.filter((enemy) => enemy.hp > 0).map((enemy) => enemy.kind),
    tide: world.tideMultiplier,
    bossHp: world.boss ? world.boss.hp : null,
  };
}
