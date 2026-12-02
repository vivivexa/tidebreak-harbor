// The lantern boat the player sails: WASD thrust, mouse-aimed water cannon,
// a gust dash with brief invulnerability, and a hull that loses one heart per hit.
import { ARENA, PALETTE, PLAYER_TUNING } from './config.js';
import { burstSplash, spawnWakeFoam } from './particles.js';

export function createPlayerBoat() {
  return {
    x: 640,
    y: 430,
    vx: 0,
    vy: 0,
    aimAngle: -Math.PI / 2,
    radius: PLAYER_TUNING.radius,
    hull: PLAYER_TUNING.maxHull,
    fireCooldown: 0,
    dashUntil: -1,
    dashReadyAt: 0,
    invulnerableUntil: 0,
    tripleUntil: -1,
    swiftUntil: -1,
    hurtFlash: 0,
    wakeTimer: 0,
  };
}

export function updatePlayerBoat(world, sail, dashPressed, dt) {
  const boat = world.player;
  const input = world.input;
  boat.aimAngle = Math.atan2(input.mouseY - boat.y, input.mouseX - boat.x);
  const swift = world.time < boat.swiftUntil ? PLAYER_TUNING.swiftMultiplier : 1;
  const dashing = world.time < boat.dashUntil;
  if (dashPressed && world.time >= boat.dashReadyAt) {
    boat.dashUntil = world.time + PLAYER_TUNING.dashSeconds;
    boat.dashReadyAt = world.time + PLAYER_TUNING.dashCooldown;
    boat.invulnerableUntil = Math.max(boat.invulnerableUntil, world.time + PLAYER_TUNING.dashSeconds + 0.08);
    const dashAngle = sail.moving ? Math.atan2(sail.y, sail.x) : boat.aimAngle;
    boat.vx = Math.cos(dashAngle) * PLAYER_TUNING.dashSpeed;
    boat.vy = Math.sin(dashAngle) * PLAYER_TUNING.dashSpeed;
    world.audio.dash();
  }
  if (!dashing) {
    boat.vx += sail.x * PLAYER_TUNING.sailSpeed * swift * 6 * dt;
    boat.vy += sail.y * PLAYER_TUNING.sailSpeed * swift * 6 * dt;
    const drag = Math.exp(-4.2 * dt);
    boat.vx *= drag;
    boat.vy *= drag;
  }
  boat.x += boat.vx * dt;
  boat.y += boat.vy * dt;
  boat.x = Math.max(ARENA.left + boat.radius, Math.min(ARENA.right - boat.radius, boat.x));
  boat.y = Math.max(ARENA.top + boat.radius, Math.min(ARENA.bottom - boat.radius, boat.y));
  boat.hurtFlash = Math.max(0, boat.hurtFlash - dt * 2.2);
  boat.wakeTimer -= dt;
  if (Math.hypot(boat.vx, boat.vy) > 40 && boat.wakeTimer <= 0) {
    boat.wakeTimer = 0.05;
    spawnWakeFoam(world.particles, world.random, boat.x, boat.y, Math.atan2(boat.vy, boat.vx));
  }
  boat.fireCooldown -= dt;
  if (input.firing && boat.fireCooldown <= 0) fireWaterCannon(world);
}

export function fireWaterCannon(world) {
  const boat = world.player;
  boat.fireCooldown = PLAYER_TUNING.fireInterval;
  const triple = world.time < boat.tripleUntil;
  const spreads = triple ? [-0.16, 0, 0.16] : [0];
  for (const spread of spreads) {
    const angle = boat.aimAngle + spread;
    world.bullets.push({
      x: boat.x + Math.cos(angle) * 28,
      y: boat.y + Math.sin(angle) * 28,
      vx: Math.cos(angle) * PLAYER_TUNING.bulletSpeed + boat.vx * 0.25,
      vy: Math.sin(angle) * PLAYER_TUNING.bulletSpeed + boat.vy * 0.25,
      radius: PLAYER_TUNING.bulletRadius,
      life: 1.15,
    });
    world.stats.shotsFired += 1;
  }
  burstSplash(world.particles, world.random, boat.x + Math.cos(boat.aimAngle) * 30, boat.y + Math.sin(boat.aimAngle) * 30, '#ffffff', 3, 90);
  world.audio.cannon();
}

export function hurtPlayerBoat(world, causeLabel, fromX, fromY) {
  const boat = world.player;
  if (world.time < boat.invulnerableUntil || world.state !== 'playing') return false;
  boat.hull -= 1;
  boat.invulnerableUntil = world.time + PLAYER_TUNING.hurtInvulnerable;
  boat.hurtFlash = 1;
  world.comboChain = 0;
  world.comboTimer = 0;
  world.waveTookHit = true;
  const push = Math.atan2(boat.y - fromY, boat.x - fromX);
  boat.vx += Math.cos(push) * 240;
  boat.vy += Math.sin(push) * 240;
  burstSplash(world.particles, world.random, boat.x, boat.y, PALETTE.heart, 12, 220);
  world.shake = Math.max(world.shake, 7);
  world.audio.hurt();
  if (boat.hull <= 0) {
    world.deathCause = causeLabel;
    world.pendingGameOver = 0.9;
  }
  return true;
}

export function drawPlayerBoat(ctx, boat, time) {
  const blinking = time < boat.invulnerableUntil && Math.sin(time * 26) > 0.2;
  ctx.save();
  ctx.translate(boat.x, boat.y);
  ctx.globalAlpha = blinking ? 0.45 : 1;
  ctx.rotate(boat.aimAngle);
  ctx.fillStyle = PALETTE.playerHull;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(10, 15);
  ctx.lineTo(-24, 13);
  ctx.lineTo(-30, 0);
  ctx.lineTo(-24, -13);
  ctx.lineTo(10, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.moveTo(-4, -3);
  ctx.lineTo(-20, -3);
  ctx.lineTo(-4, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.playerTrim;
  ctx.fillRect(14, -3, 18, 6);
  ctx.strokeRect(14, -3, 18, 6);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(24, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (boat.hurtFlash > 0) {
    ctx.globalAlpha = boat.hurtFlash * 0.55;
    ctx.fillStyle = PALETTE.heart;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
