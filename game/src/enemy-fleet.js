// The raider fleet: five boat types with readable silhouettes and habits —
// chasers, telegraphed rammers, splitters, mortar barges and pickup thieves —
// plus the Flagship Gloom that anchors every fifth wave.
import { ARENA, ENEMY_TUNING, PALETTE } from './config.js';
import { burstSplash } from './particles.js';

function baseEnemy(kind, x, y, random) {
  const tuning = ENEMY_TUNING[kind];
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    angle: 0,
    radius: tuning.radius,
    hp: tuning.hp,
    maxHp: tuning.hp,
    score: tuning.score,
    label: tuning.label,
    wobblePhase: random.range(0, Math.PI * 2),
    hitFlash: 0,
    state: 'sail',
    stateTimer: random.range(0.4, 1.2),
    chargeAngle: 0,
    lobTimer: random.range(1.2, 2.4),
    burstTimer: 2.2,
    summonTimer: 4,
    carrying: null,
    spawnWarn: 0.8,
  };
}

export function spawnRaiderSkiff(world, x, y) {
  const enemy = baseEnemy('skiff', x, y, world.random);
  world.enemies.push(enemy);
  return enemy;
}

export function spawnRamBarge(world, x, y) {
  const enemy = baseEnemy('ram', x, y, world.random);
  world.enemies.push(enemy);
  return enemy;
}

export function spawnSplitterHulk(world, x, y) {
  const enemy = baseEnemy('hulk', x, y, world.random);
  world.enemies.push(enemy);
  return enemy;
}

export function spawnMortarBarge(world, x, y) {
  const enemy = baseEnemy('mortar', x, y, world.random);
  world.enemies.push(enemy);
  return enemy;
}

export function spawnLanternThief(world, x, y) {
  const enemy = baseEnemy('thief', x, y, world.random);
  world.enemies.push(enemy);
  return enemy;
}

export function spawnFlagshipGloom(world, x, y, wave) {
  const enemy = baseEnemy('flagship', x, y, world.random);
  enemy.hp = Math.round(ENEMY_TUNING.flagship.hp * (1 + (wave / 5 - 1) * 0.45));
  enemy.maxHp = enemy.hp;
  enemy.spawnWarn = 0;
  world.enemies.push(enemy);
  world.boss = enemy;
  world.audio.alarm();
  return enemy;
}

export function spawnEnemyByKind(world, kind, x, y) {
  if (kind === 'ram') return spawnRamBarge(world, x, y);
  if (kind === 'hulk') return spawnSplitterHulk(world, x, y);
  if (kind === 'mortar') return spawnMortarBarge(world, x, y);
  if (kind === 'thief') return spawnLanternThief(world, x, y);
  return spawnRaiderSkiff(world, x, y);
}

function steerToward(enemy, targetX, targetY, speed, dt, turnRate) {
  const desired = Math.atan2(targetY - enemy.y, targetX - enemy.x);
  let delta = desired - enemy.angle;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  enemy.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, delta));
  enemy.vx = Math.cos(enemy.angle) * speed;
  enemy.vy = Math.sin(enemy.angle) * speed;
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
}

function clampToArena(enemy) {
  enemy.x = Math.max(ARENA.left + enemy.radius * 0.5, Math.min(ARENA.right - enemy.radius * 0.5, enemy.x));
  enemy.y = Math.max(ARENA.top + enemy.radius * 0.5, Math.min(ARENA.bottom - enemy.radius * 0.5, enemy.y));
}

function updateSkiff(world, enemy, dt) {
  const boat = world.player;
  const wobble = Math.sin(world.time * 3.1 + enemy.wobblePhase) * 26;
  const px = -Math.sin(enemy.angle) * wobble;
  const py = Math.cos(enemy.angle) * wobble;
  steerToward(enemy, boat.x + px, boat.y + py, ENEMY_TUNING.skiff.speed, dt, 3.4);
}

function updateRam(world, enemy, dt) {
  const boat = world.player;
  const tuning = ENEMY_TUNING.ram;
  enemy.stateTimer -= dt;
  if (enemy.state === 'sail') {
    steerToward(enemy, boat.x, boat.y, tuning.speed, dt, 2.6);
    if (Math.hypot(boat.x - enemy.x, boat.y - enemy.y) < 285 && enemy.stateTimer <= 0) {
      enemy.state = 'telegraph';
      enemy.stateTimer = tuning.telegraphSeconds;
      enemy.chargeAngle = Math.atan2(boat.y - enemy.y, boat.x - enemy.x);
    }
  } else if (enemy.state === 'telegraph') {
    enemy.angle = enemy.chargeAngle;
    enemy.x += Math.cos(enemy.angle) * 14 * dt;
    enemy.y += Math.sin(enemy.angle) * 14 * dt;
    if (enemy.stateTimer <= 0) {
      enemy.state = 'charge';
      enemy.stateTimer = tuning.chargeSeconds;
      burstSplash(world.particles, world.random, enemy.x, enemy.y, '#ffffff', 6, 130);
    }
  } else if (enemy.state === 'charge') {
    enemy.x += Math.cos(enemy.chargeAngle) * tuning.chargeSpeed * dt;
    enemy.y += Math.sin(enemy.chargeAngle) * tuning.chargeSpeed * dt;
    if (enemy.stateTimer <= 0) {
      enemy.state = 'sail';
      enemy.stateTimer = world.random.range(0.9, 1.6);
    }
  }
  clampToArena(enemy);
}

function updateHulk(world, enemy, dt) {
  steerToward(enemy, world.player.x, world.player.y, ENEMY_TUNING.hulk.speed, dt, 1.6);
}

function updateMortar(world, enemy, dt) {
  const boat = world.player;
  const tuning = ENEMY_TUNING.mortar;
  const dist = Math.hypot(boat.x - enemy.x, boat.y - enemy.y);
  if (dist > tuning.range + 40) steerToward(enemy, boat.x, boat.y, tuning.speed, dt, 2.2);
  else if (dist < tuning.range - 70) steerToward(enemy, enemy.x * 2 - boat.x, enemy.y * 2 - boat.y, tuning.speed * 0.7, dt, 2.2);
  else enemy.angle = Math.atan2(boat.y - enemy.y, boat.x - enemy.x);
  enemy.lobTimer -= dt;
  if (enemy.lobTimer <= 0 && dist < 560) {
    enemy.lobTimer = tuning.lobInterval;
    const lead = 0.55;
    world.shells.push({
      fromX: enemy.x, fromY: enemy.y,
      x: enemy.x, y: enemy.y,
      targetX: boat.x + boat.vx * lead,
      targetY: boat.y + boat.vy * lead,
      t: 0,
      flight: tuning.flightSeconds,
      splashRadius: tuning.splashRadius,
      label: tuning.label,
    });
  }
  clampToArena(enemy);
}

function updateThief(world, enemy, dt) {
  const boat = world.player;
  if (!enemy.carrying) {
    const loose = world.pickups.find((pickup) => !pickup.carriedBy);
    if (loose) {
      steerToward(enemy, loose.x, loose.y, ENEMY_TUNING.thief.speed, dt, 3.8);
      if (Math.hypot(loose.x - enemy.x, loose.y - enemy.y) < enemy.radius + loose.radius) {
        enemy.carrying = loose;
        loose.carriedBy = enemy;
      }
    } else {
      const orbit = world.time * 1.6 + enemy.wobblePhase;
      steerToward(enemy, boat.x + Math.cos(orbit) * 210, boat.y + Math.sin(orbit) * 210, ENEMY_TUNING.thief.speed * 0.8, dt, 3.2);
    }
  } else {
    const escapeX = enemy.x < 640 ? ARENA.left - 30 : ARENA.right + 30;
    steerToward(enemy, escapeX, enemy.y, ENEMY_TUNING.thief.speed * 1.15, dt, 3.6);
    if (enemy.x <= ARENA.left + 6 || enemy.x >= ARENA.right - 6) {
      world.pickups = world.pickups.filter((pickup) => pickup !== enemy.carrying);
      enemy.hp = 0;
      enemy.escaped = true;
    }
  }
}

function updateFlagship(world, enemy, dt) {
  const boat = world.player;
  steerToward(enemy, boat.x, boat.y, ENEMY_TUNING.flagship.speed, dt, 1.1);
  enemy.burstTimer -= dt;
  if (enemy.burstTimer <= 0) {
    enemy.burstTimer = ENEMY_TUNING.flagship.burstInterval;
    const base = world.random.angle();
    for (let i = 0; i < ENEMY_TUNING.flagship.burstCount; i += 1) {
      const angle = base + (i / ENEMY_TUNING.flagship.burstCount) * Math.PI * 2;
      world.enemyShots.push({
        x: enemy.x + Math.cos(angle) * 58,
        y: enemy.y + Math.sin(angle) * 58,
        vx: Math.cos(angle) * 215,
        vy: Math.sin(angle) * 215,
        radius: 8,
        life: 3.2,
        label: ENEMY_TUNING.flagship.label,
      });
    }
    burstSplash(world.particles, world.random, enemy.x, enemy.y, '#ffffff', 10, 180);
  }
  enemy.summonTimer -= dt;
  if (enemy.summonTimer <= 0) {
    enemy.summonTimer = ENEMY_TUNING.flagship.summonInterval;
    for (let i = 0; i < 3; i += 1) {
      const angle = world.random.angle();
      spawnRaiderSkiff(world, enemy.x + Math.cos(angle) * 95, enemy.y + Math.sin(angle) * 95);
    }
  }
  clampToArena(enemy);
}

export function updateEnemyFleet(world, dt) {
  for (const enemy of world.enemies) {
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 5);
    if (enemy.spawnWarn > 0) {
      enemy.spawnWarn -= dt;
      continue;
    }
    if (enemy.kind === 'skiff') updateSkiff(world, enemy, dt);
    else if (enemy.kind === 'ram') updateRam(world, enemy, dt);
    else if (enemy.kind === 'hulk') updateHulk(world, enemy, dt);
    else if (enemy.kind === 'mortar') updateMortar(world, enemy, dt);
    else if (enemy.kind === 'thief') updateThief(world, enemy, dt);
    else if (enemy.kind === 'flagship') updateFlagship(world, enemy, dt);
  }
  separateFleet(world);
}

function separateFleet(world) {
  const list = world.enemies;
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius - 4;
      if (dist > 0.01 && dist < minDist) {
        const push = ((minDist - dist) / dist) * 0.5;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
  }
}

export function drawEnemyBoat(ctx, enemy, time) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  if (enemy.spawnWarn > 0) {
    ctx.globalAlpha = 0.55 + Math.sin(time * 16) * 0.3;
    ctx.strokeStyle = PALETTE.skiff;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.skiff;
    ctx.font = '900 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 7);
    ctx.restore();
    return;
  }
  ctx.rotate(enemy.angle);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = enemy.kind === 'flagship' ? 5 : 3.5;
  if (enemy.kind === 'skiff') drawSkiffHull(ctx);
  else if (enemy.kind === 'ram') drawRamHull(ctx, enemy);
  else if (enemy.kind === 'hulk') drawHulkHull(ctx);
  else if (enemy.kind === 'mortar') drawMortarHull(ctx);
  else if (enemy.kind === 'thief') drawThiefHull(ctx);
  else drawFlagshipHull(ctx, time);
  if (enemy.hitFlash > 0) {
    ctx.globalAlpha = enemy.hitFlash * 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  drawEnemyHealthBar(ctx, enemy);
}

function hullPath(ctx, length, width) {
  ctx.beginPath();
  ctx.moveTo(length / 2, 0);
  ctx.lineTo(length / 4, width / 2);
  ctx.lineTo(-length / 2, width / 2.4);
  ctx.lineTo(-length / 2 - 4, 0);
  ctx.lineTo(-length / 2, -width / 2.4);
  ctx.lineTo(length / 4, -width / 2);
  ctx.closePath();
}

function drawSkiffHull(ctx) {
  ctx.fillStyle = PALETTE.skiff;
  hullPath(ctx, 46, 30);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-12, 0);
  ctx.lineTo(2, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawRamHull(ctx, enemy) {
  ctx.fillStyle = PALETTE.ram;
  hullPath(ctx, 58, 38);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(18, 8);
  ctx.lineTo(18, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe1b3';
  ctx.fillRect(-14, -9, 18, 18);
  ctx.strokeRect(-14, -9, 18, 18);
  if (enemy.state === 'telegraph') {
    ctx.strokeStyle = 'rgba(232,69,44,0.85)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(215, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawHulkHull(ctx) {
  ctx.fillStyle = PALETTE.hulk;
  hullPath(ctx, 72, 52);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-20, -18);
  ctx.lineTo(8, 0);
  ctx.lineTo(-20, 18);
  ctx.stroke();
  ctx.fillStyle = '#d9c7ff';
  ctx.beginPath();
  ctx.arc(10, -12, 7, 0, Math.PI * 2);
  ctx.arc(10, 12, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
}

function drawMortarHull(ctx) {
  ctx.fillStyle = PALETTE.mortar;
  hullPath(ctx, 62, 42);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(2, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(2, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-22, -6, 10, 12);
  ctx.strokeRect(-22, -6, 10, 12);
}

function drawThiefHull(ctx) {
  ctx.fillStyle = PALETTE.thief;
  hullPath(ctx, 44, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(6, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-16, 0);
  ctx.lineTo(-6, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawFlagshipHull(ctx, time) {
  ctx.fillStyle = PALETTE.flagship;
  hullPath(ctx, 168, 104);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.flagshipSail;
  for (const offset of [-38, 0, 38]) {
    ctx.beginPath();
    ctx.moveTo(offset - 12, 0);
    ctx.lineTo(offset + 14, 0);
    ctx.lineTo(offset, -44 - Math.sin(time * 2 + offset) * 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(58, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 17px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GLOOM', -6, 34);
}

function drawEnemyHealthBar(ctx, enemy) {
  if (enemy.hp >= enemy.maxHp || enemy.kind === 'flagship' || enemy.spawnWarn > 0) return;
  const width = enemy.radius * 1.7;
  const ratio = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.save();
  ctx.fillStyle = 'rgba(20,50,74,0.75)';
  ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 14, width, 6);
  ctx.fillStyle = ratio > 0.45 ? '#37c978' : '#ff4d6d';
  ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 14, width * ratio, 6);
  ctx.restore();
}
