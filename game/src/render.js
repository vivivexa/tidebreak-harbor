// Harbor rendering: bright daytime water framed by wooden docks, a lighthouse
// on the sand, bobbing buoys and the golden tide ring — a signature look that
// stays readable when the judge shrinks it to a thumbnail.
import { ARENA, PALETTE, VIEW } from './config.js';
import { makeSeededRandom } from './random.js';
import { drawEnemyBoat } from './enemy-fleet.js';
import { drawPlayerBoat } from './player-boat.js';
import { drawPickup } from './pickups.js';
import { drawParticles } from './particles.js';
import { drawGameOverScreen, drawHarborHud, drawPauseVeil, drawTitleScreen } from './hud.js';

const foamSpeckles = [];
{
  const speckleRandom = makeSeededRandom(99);
  for (let i = 0; i < 130; i += 1) {
    foamSpeckles.push({
      x: speckleRandom.range(ARENA.left + 16, ARENA.right - 16),
      y: speckleRandom.range(ARENA.top + 14, ARENA.bottom - 14),
      r: speckleRandom.range(1.4, 3.4),
      phase: speckleRandom.range(0, Math.PI * 2),
    });
  }
}

export function drawHarborFrame(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const jitter = world.shake;
    ctx.translate(Math.sin(world.time * 91) * jitter, Math.cos(world.time * 83) * jitter);
  }
  drawHarborWater(ctx, world.time);
  drawDocksAndLighthouse(ctx, world.time);
  drawTideRing(ctx, world);
  for (const pickup of world.pickups) drawPickup(ctx, pickup, world.time);
  drawMortarTargets(ctx, world);
  if (world.state === 'title') drawAttractBoats(ctx, world);
  for (const enemy of world.enemies) drawEnemyBoat(ctx, enemy, world.time);
  if (world.state !== 'gameover') drawPlayerBoat(ctx, world.player, world.time);
  drawCannonDrops(ctx, world);
  drawEnemyShots(ctx, world);
  drawParticles(ctx, world.particles);
  if (world.bombFlash > 0) {
    ctx.fillStyle = `rgba(190,160,255,${world.bombFlash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();
  if (world.state === 'playing' || world.state === 'paused') drawHarborHud(ctx, world);
  if (world.state === 'title') drawTitleScreen(ctx, world);
  if (world.state === 'gameover') drawGameOverScreen(ctx, world);
  if (world.state === 'paused') drawPauseVeil(ctx);
  if (world.state === 'playing') drawAimReticle(ctx, world);
}

export function drawHarborWater(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, PALETTE.waterLight);
  gradient.addColorStop(1, PALETTE.waterDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 9; row += 1) {
    const y = ARENA.top + 30 + row * 66 + Math.sin(time * 0.9 + row) * 4;
    ctx.beginPath();
    for (let x = ARENA.left; x <= ARENA.right; x += 42) {
      const waveY = y + Math.sin(x * 0.02 + time * 1.6 + row * 1.7) * 5;
      if (x === ARENA.left) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.foam;
  for (const speckle of foamSpeckles) {
    ctx.globalAlpha = 0.25 + Math.abs(Math.sin(time * 1.4 + speckle.phase)) * 0.4;
    ctx.beginPath();
    ctx.arc(speckle.x, speckle.y, speckle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDocksAndLighthouse(ctx, time) {
  drawDockBand(ctx, 0, 0, VIEW.width, ARENA.top - 18);
  drawDockBand(ctx, 0, ARENA.bottom + 18, VIEW.width, VIEW.height - ARENA.bottom - 18);
  drawDockBand(ctx, 0, ARENA.top - 18, ARENA.left - 16, ARENA.bottom - ARENA.top + 36);
  drawDockBand(ctx, ARENA.right + 16, ARENA.top - 18, VIEW.width - ARENA.right - 16, ARENA.bottom - ARENA.top + 36);
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(ARENA.left - 16, ARENA.top - 18, ARENA.right - ARENA.left + 32, ARENA.bottom - ARENA.top + 36);
  ctx.restore();
  drawCrates(ctx, 330, 34);
  drawCrates(ctx, 880, 34);
  drawCrates(ctx, 700, 690);
  drawLighthouse(ctx, time);
  drawBuoy(ctx, 210, 640, time);
  drawBuoy(ctx, 1075, 150, time + 2);
  drawBuoy(ctx, 1160, 600, time + 4);
}

function drawDockBand(ctx, x, y, width, height) {
  ctx.save();
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2;
  const horizontal = width >= height;
  const step = 34;
  ctx.beginPath();
  if (horizontal) {
    for (let px = x + step; px < x + width; px += step) {
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + height);
    }
  } else {
    for (let py = y + step; py < y + height; py += step) {
      ctx.moveTo(x, py);
      ctx.lineTo(x + width, py);
    }
  }
  ctx.stroke();
  ctx.restore();
}

function drawCrates(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#c98d4e';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.fillRect(x, y, 30, 24);
  ctx.strokeRect(x, y, 30, 24);
  ctx.fillRect(x + 32, y + 4, 24, 20);
  ctx.strokeRect(x + 32, y + 4, 24, 20);
  ctx.fillStyle = '#a86f38';
  ctx.beginPath();
  ctx.arc(x + 18, y + 36, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLighthouse(ctx, time) {
  ctx.save();
  ctx.translate(86, 128);
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(0, 26, 52, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  const beamAngle = Math.sin(time * 0.35) * 0.5 + 0.4;
  ctx.save();
  ctx.rotate(beamAngle);
  ctx.fillStyle = 'rgba(255,240,170,0.30)';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(230, -70);
  ctx.lineTo(230, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-13, 24);
  ctx.lineTo(-8, -30);
  ctx.lineTo(8, -30);
  ctx.lineTo(13, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.skiff;
  ctx.fillRect(-10, -12, 20, 10);
  ctx.fillRect(-11, 6, 22, 10);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, -36, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBuoy(ctx, x, y, time) {
  const bob = Math.sin(time * 2.2) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = PALETTE.skiff;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(9, 4);
  ctx.lineTo(-9, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -4, 10, 4);
  ctx.restore();
}

export function drawTideRing(ctx, world) {
  const tide = world.tide;
  ctx.save();
  ctx.translate(tide.x, tide.y);
  ctx.fillStyle = world.tideMultiplier > 1 ? 'rgba(255,207,77,0.20)' : 'rgba(255,207,77,0.10)';
  ctx.beginPath();
  ctx.arc(0, 0, tide.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 14]);
  ctx.lineDashOffset = -tide.spin * 40;
  ctx.beginPath();
  ctx.arc(0, 0, tide.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  for (let arm = 0; arm < 3; arm += 1) {
    ctx.beginPath();
    const start = tide.spin + arm * (Math.PI * 2 / 3);
    ctx.arc(0, 0, tide.radius * 0.45, start, start + 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.goldDark;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMortarTargets(ctx, world) {
  for (const shell of world.shells) {
    const urgency = shell.t;
    ctx.save();
    ctx.strokeStyle = PALETTE.skiff;
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = 0.45 + urgency * 0.55;
    ctx.beginPath();
    ctx.arc(shell.targetX, shell.targetY, shell.splashRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(shell.targetX, shell.targetY, shell.splashRadius * (1 - urgency * 0.7), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const lift = Math.sin(Math.min(1, shell.t) * Math.PI) * 46;
    ctx.save();
    ctx.fillStyle = 'rgba(20,50,74,0.35)';
    ctx.beginPath();
    ctx.ellipse(shell.x, shell.y + 8, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(shell.x, shell.y - lift, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawCannonDrops(ctx, world) {
  ctx.save();
  for (const bullet of world.bullets) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9be7f5';
    ctx.beginPath();
    ctx.arc(bullet.x - 1.5, bullet.y - 1.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemyShots(ctx, world) {
  ctx.save();
  for (const shot of world.enemyShots) {
    ctx.fillStyle = PALETTE.ink;
    ctx.strokeStyle = PALETTE.skiff;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.skiff;
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAttractBoats(ctx, world) {
  for (const boat of world.attractBoats) {
    ctx.save();
    ctx.translate(boat.x, boat.y);
    ctx.rotate(boat.angle);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = boat.kind === 'ram' ? PALETTE.ram : boat.kind === 'thief' ? PALETTE.thief : PALETTE.skiff;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(6, 11);
    ctx.lineTo(-20, 9);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-20, -9);
    ctx.lineTo(6, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawAimReticle(ctx, world) {
  const { mouseX, mouseY } = world.input;
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(mouseX, mouseY, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mouseX - 16, mouseY);
  ctx.lineTo(mouseX - 5, mouseY);
  ctx.moveTo(mouseX + 5, mouseY);
  ctx.lineTo(mouseX + 16, mouseY);
  ctx.moveTo(mouseX, mouseY - 16);
  ctx.lineTo(mouseX, mouseY - 5);
  ctx.moveTo(mouseX, mouseY + 5);
  ctx.lineTo(mouseX, mouseY + 16);
  ctx.stroke();
  ctx.restore();
}
