// The harbor world: one object holds the whole sim — boats, shells, score,
// combo chain and tide — and stepHarborWorld advances it one fixed tick.
import { COMBO_TUNING, PALETTE, WAVE_TUNING } from './config.js';
import { createParticleField, burstSplinters, burstSplash, floatingScoreText, splashRing, updateParticles } from './particles.js';
import { applyPickup, maybeDropPickup, updatePickups, dropHarborPickup } from './pickups.js';
import { createPlayerBoat, hurtPlayerBoat, updatePlayerBoat } from './player-boat.js';
import { spawnRaiderSkiff, updateEnemyFleet } from './enemy-fleet.js';
import { applyTidePull, createTideRing, tideMultiplierFor, updateTideDrift } from './tide-system.js';
import { readSailVector, consumeQueued } from './input.js';
import { startNextWave, updateWaveDirector } from './wave-director.js';

export function createHarborWorld(random, input, audio) {
  return {
    random,
    input,
    audio,
    state: 'title',
    time: 0,
    runTime: 0,
    score: 0,
    bestScore: 0,
    wave: 0,
    player: createPlayerBoat(),
    tide: createTideRing(random),
    tideMultiplier: 1,
    enemies: [],
    bullets: [],
    shells: [],
    enemyShots: [],
    pickups: [],
    particles: createParticleField(),
    spawnQueue: [],
    spawnTimer: 0,
    calmTimer: WAVE_TUNING.calmSeconds,
    comboChain: 0,
    comboTimer: 0,
    bestCombo: 0,
    boss: null,
    bannerText: '',
    bannerUntil: -1,
    waveTookHit: false,
    shake: 0,
    bombFlash: 0,
    deathCause: '',
    pendingGameOver: 0,
    stats: { shotsFired: 0, shotsHit: 0, raidersSunk: 0 },
    attractBoats: [],
  };
}

export function resetHarborRun(world) {
  world.state = 'playing';
  world.runTime = 0;
  world.score = 0;
  world.wave = 0;
  world.player = createPlayerBoat();
  world.enemies = [];
  world.bullets = [];
  world.shells = [];
  world.enemyShots = [];
  world.pickups = [];
  world.spawnQueue = [];
  world.comboChain = 0;
  world.comboTimer = 0;
  world.bestCombo = 0;
  world.boss = null;
  world.deathCause = '';
  world.pendingGameOver = 0;
  world.stats = { shotsFired: 0, shotsHit: 0, raidersSunk: 0 };
  startNextWave(world);
}

export function comboMultiplier(world) {
  return 1 + Math.min(COMBO_TUNING.maxMultiplier - 1, Math.floor(world.comboChain / COMBO_TUNING.killsPerStep));
}

export function stepHarborWorld(world, dt) {
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt * 22);
  world.bombFlash = Math.max(0, world.bombFlash - dt);
  updateTideDrift(world.tide, world.time, dt);
  updateParticles(world.particles, dt);
  if (world.state === 'title') {
    updateAttractBoats(world, dt);
    return;
  }
  if (world.state !== 'playing') return;
  world.runTime += dt;
  const sail = readSailVector(world.input);
  const dashPressed = consumeQueued(world.input, 'dashQueued');
  world.tideMultiplier = tideMultiplierFor(world.tide, world.player);
  updatePlayerBoat(world, sail, dashPressed, dt);
  applyTidePull(world.tide, world.player, dt);
  updateEnemyFleet(world, dt);
  updateBullets(world, dt);
  updateShells(world, dt);
  updateEnemyShots(world, dt);
  updatePickups(world, dt);
  resolveCollisions(world);
  settleSunkenRaiders(world);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.comboChain = 0;
  }
  updateWaveDirector(world, dt);
  if (world.pendingGameOver > 0) {
    world.pendingGameOver -= dt;
    if (world.pendingGameOver <= 0) finishGameOver(world);
  }
}

function updateBullets(world, dt) {
  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  }
  world.bullets = world.bullets.filter((bullet) => bullet.life > 0);
}

function updateShells(world, dt) {
  for (const shell of world.shells) {
    shell.t += dt / shell.flight;
    shell.x = shell.fromX + (shell.targetX - shell.fromX) * shell.t;
    shell.y = shell.fromY + (shell.targetY - shell.fromY) * shell.t;
    if (shell.t >= 1 && !shell.landed) {
      shell.landed = true;
      splashRing(world.particles, shell.targetX, shell.targetY, shell.splashRadius, PALETTE.skiff);
      burstSplash(world.particles, world.random, shell.targetX, shell.targetY, '#ffffff', 12, 210);
      const boat = world.player;
      if (Math.hypot(boat.x - shell.targetX, boat.y - shell.targetY) <= shell.splashRadius + boat.radius * 0.4) {
        hurtPlayerBoat(world, shell.label, shell.targetX, shell.targetY);
      }
    }
  }
  world.shells = world.shells.filter((shell) => !shell.landed);
}

function updateEnemyShots(world, dt) {
  for (const shot of world.enemyShots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
  }
  world.enemyShots = world.enemyShots.filter((shot) => shot.life > 0);
}

function resolveCollisions(world) {
  const boat = world.player;
  for (const bullet of world.bullets) {
    for (const enemy of world.enemies) {
      if (enemy.hp <= 0 || enemy.spawnWarn > 0) continue;
      if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) <= bullet.radius + enemy.radius) {
        bullet.life = 0;
        enemy.hp -= 1;
        enemy.hitFlash = 1;
        world.stats.shotsHit += 1;
        burstSplash(world.particles, world.random, bullet.x, bullet.y, '#ffffff', 5, 150);
        world.audio.splashHit();
        break;
      }
    }
  }
  for (const enemy of world.enemies) {
    if (enemy.hp <= 0 || enemy.spawnWarn > 0) continue;
    if (Math.hypot(boat.x - enemy.x, boat.y - enemy.y) <= boat.radius + enemy.radius - 6) {
      const hurt = hurtPlayerBoat(world, enemy.label, enemy.x, enemy.y);
      enemy.hp -= 2;
      enemy.hitFlash = 1;
      const away = Math.atan2(enemy.y - boat.y, enemy.x - boat.x);
      enemy.x += Math.cos(away) * 26;
      enemy.y += Math.sin(away) * 26;
      if (hurt) world.shake = Math.max(world.shake, 6);
    }
  }
  for (const shot of world.enemyShots) {
    if (Math.hypot(shot.x - boat.x, shot.y - boat.y) <= shot.radius + boat.radius - 4) {
      shot.life = 0;
      hurtPlayerBoat(world, shot.label, shot.x, shot.y);
    }
  }
  for (const pickup of world.pickups) {
    if (pickup.carriedBy) continue;
    if (Math.hypot(pickup.x - boat.x, pickup.y - boat.y) <= pickup.radius + boat.radius + 4) {
      pickup.life = 0;
      applyPickup(world, pickup);
    }
  }
}

function settleSunkenRaiders(world) {
  const sunk = world.enemies.filter((enemy) => enemy.hp <= 0);
  for (const enemy of sunk) {
    if (enemy.escaped) continue;
    world.comboChain += 1;
    world.comboTimer = COMBO_TUNING.windowSeconds;
    world.bestCombo = Math.max(world.bestCombo, comboMultiplier(world));
    const gained = enemy.score * comboMultiplier(world) * world.tideMultiplier;
    world.score += gained;
    world.stats.raidersSunk += 1;
    floatingScoreText(world.particles, enemy.x, enemy.y - 20, `+${gained}`, world.tideMultiplier > 1 ? PALETTE.gold : '#ffffff', enemy.kind === 'flagship');
    burstSplinters(world.particles, world.random, enemy.x, enemy.y);
    splashRing(world.particles, enemy.x, enemy.y, enemy.radius + 26, '#ffffff');
    world.audio.sink();
    if (enemy.kind === 'hulk') {
      spawnRaiderSkiff(world, enemy.x - 22, enemy.y);
      spawnRaiderSkiff(world, enemy.x + 22, enemy.y);
      for (const child of world.enemies.slice(-2)) child.spawnWarn = 0.25;
    }
    if (enemy.kind === 'thief' && enemy.carrying) {
      enemy.carrying.carriedBy = null;
      enemy.carrying.x = enemy.x;
      enemy.carrying.y = enemy.y;
      enemy.carrying.life = Math.max(enemy.carrying.life, 6);
    } else if (enemy.kind === 'flagship') {
      dropHarborPickup(world, enemy.x - 40, enemy.y, 'repair');
      dropHarborPickup(world, enemy.x + 40, enemy.y, 'anchor');
      world.boss = null;
      world.shake = Math.max(world.shake, 10);
      world.bannerText = 'FLAGSHIP GLOOM SUNK';
      world.bannerUntil = world.time + 2.4;
    } else {
      maybeDropPickup(world, enemy.x, enemy.y);
    }
  }
  world.enemies = world.enemies.filter((enemy) => enemy.hp > 0);
  if (world.boss && world.boss.hp <= 0) world.boss = null;
}

function finishGameOver(world) {
  world.state = 'gameover';
  world.bestScore = Math.max(world.bestScore, world.score);
  burstSplinters(world.particles, world.random, world.player.x, world.player.y);
  world.audio.gameOver();
}

function updateAttractBoats(world, dt) {
  if (world.attractBoats.length === 0) {
    for (let i = 0; i < 5; i += 1) {
      world.attractBoats.push({
        x: world.random.range(160, 1120),
        y: world.random.range(170, 620),
        angle: world.random.angle(),
        speed: world.random.range(26, 48),
        kind: world.random.pick(['skiff', 'ram', 'thief', 'skiff']),
      });
    }
  }
  for (const boat of world.attractBoats) {
    boat.x += Math.cos(boat.angle) * boat.speed * dt;
    boat.y += Math.sin(boat.angle) * boat.speed * dt;
    if (boat.x < 90 || boat.x > 1190) boat.angle = Math.PI - boat.angle;
    if (boat.y < 150 || boat.y > 640) boat.angle = -boat.angle;
  }
}

export function accuracyPercent(world) {
  if (world.stats.shotsFired === 0) return 0;
  return Math.round((world.stats.shotsHit / world.stats.shotsFired) * 100);
}

export function formatScore(score) {
  return String(Math.floor(score)).padStart(6, '0');
}
