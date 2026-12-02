// Heads-up display: score across the top, hull hearts in the corner, the
// wave badge opposite, plus combo, tide, dash and boss meters — the complete
// arcade checklist, readable in one glance.
import { COMBO_TUNING, PALETTE, PLAYER_TUNING } from './config.js';
import { accuracyPercent, comboMultiplier, formatScore } from './world.js';
import { raidersRemaining } from './wave-director.js';

function outlinedText(ctx, text, x, y, font, fill, align = 'center') {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawScoreHud(ctx, world) {
  outlinedText(ctx, 'SCORE', 640, 24, '900 17px Arial, sans-serif', '#dff7ff');
  outlinedText(ctx, formatScore(world.score), 640, 58, '900 54px Arial, sans-serif', '#ffffff');
  const combo = comboMultiplier(world);
  if (world.comboChain > 0) {
    outlinedText(ctx, `COMBO ×${combo}`, 640, 96, '900 27px Arial, sans-serif', PALETTE.gold);
    const ratio = Math.max(0, world.comboTimer / COMBO_TUNING.windowSeconds);
    ctx.save();
    ctx.fillStyle = 'rgba(20,50,74,0.65)';
    ctx.fillRect(560, 110, 160, 8);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(560, 110, 160 * ratio, 8);
    ctx.restore();
  }
  drawTideMeter(ctx, world);
}

export function drawTideMeter(ctx, world) {
  const active = world.tideMultiplier > 1;
  ctx.save();
  ctx.fillStyle = active ? PALETTE.gold : 'rgba(20,50,74,0.55)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(542, 122, 196, 30, 15);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = active ? PALETTE.ink : '#cfeef7';
  ctx.font = '900 17px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(active ? 'TIDE ×3 ACTIVE' : 'TIDE RING = ×3', 640, 138);
  ctx.restore();
}

export function drawHullHearts(ctx, world) {
  outlinedText(ctx, 'HULL', 66, 24, '900 17px Arial, sans-serif', '#dff7ff', 'left');
  for (let i = 0; i < PLAYER_TUNING.maxHull; i += 1) {
    const x = 38 + i * 30;
    const filled = i < world.player.hull;
    ctx.save();
    ctx.translate(x, 56);
    ctx.fillStyle = filled ? PALETTE.heart : 'rgba(255,255,255,0.18)';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-13, -2, -8, -13, 0, -6);
    ctx.bezierCurveTo(8, -13, 13, -2, 0, 9);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  outlinedText(ctx, `× ${world.player.hull}`, 196, 56, '900 24px Arial, sans-serif', '#ffffff', 'left');
}

export function drawWaveBadge(ctx, world) {
  outlinedText(ctx, 'WAVE', 1214, 24, '900 17px Arial, sans-serif', '#dff7ff', 'right');
  outlinedText(ctx, String(Math.max(1, world.wave)), 1214, 58, '900 52px Arial, sans-serif', '#ffffff', 'right');
  outlinedText(ctx, `RAIDERS ${raidersRemaining(world)}`, 1214, 92, '900 16px Arial, sans-serif', '#ffe9a8', 'right');
}

export function drawDashMeter(ctx, world) {
  const ready = world.time >= world.player.dashReadyAt;
  const ratio = ready ? 1 : 1 - (world.player.dashReadyAt - world.time) / PLAYER_TUNING.dashCooldown;
  outlinedText(ctx, 'GUST DASH', 36, 664, '900 15px Arial, sans-serif', '#dff7ff', 'left');
  ctx.save();
  ctx.fillStyle = 'rgba(20,50,74,0.65)';
  ctx.fillRect(36, 678, 150, 12);
  ctx.fillStyle = ready ? '#5ee1a0' : '#7fd4e8';
  ctx.fillRect(36, 678, 150 * Math.max(0, Math.min(1, ratio)), 12);
  ctx.restore();
  if (ready) outlinedText(ctx, 'READY', 196, 684, '900 15px Arial, sans-serif', '#5ee1a0', 'left');
  const effects = [];
  if (world.time < world.player.tripleUntil) effects.push(`TRIPLE ${Math.ceil(world.player.tripleUntil - world.time)}s`);
  if (world.time < world.player.swiftUntil) effects.push(`SWIFT ${Math.ceil(world.player.swiftUntil - world.time)}s`);
  effects.forEach((text, index) => {
    outlinedText(ctx, text, 1244, 664 + index * 24, '900 16px Arial, sans-serif', PALETTE.gold, 'right');
  });
}

export function drawBossBar(ctx, world) {
  if (!world.boss || world.boss.hp <= 0) return;
  const ratio = Math.max(0, world.boss.hp / world.boss.maxHp);
  outlinedText(ctx, 'FLAGSHIP GLOOM', 640, 166, '900 18px Arial, sans-serif', '#ffb3ba');
  ctx.save();
  ctx.fillStyle = 'rgba(20,50,74,0.7)';
  ctx.fillRect(340, 180, 600, 16);
  ctx.fillStyle = '#e8452c';
  ctx.fillRect(340, 180, 600 * ratio, 16);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(340, 180, 600, 16);
  ctx.restore();
}

export function drawWaveBanner(ctx, world) {
  if (world.time >= world.bannerUntil || !world.bannerText) return;
  outlinedText(ctx, world.bannerText, 640, 238, '900 40px Arial, sans-serif', '#ffffff');
}

export function drawTitleScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,60,80,0.28)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
  outlinedText(ctx, 'TIDEBREAK HARBOR', 640, 150, '900 88px Arial, sans-serif', PALETTE.cream);
  outlinedText(ctx, 'AN ARCADE HARBOR DEFENSE', 640, 208, '900 27px Arial, sans-serif', PALETTE.gold);
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(390, 238, 500, 44, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 21px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RIDE THE GOLD TIDE RING = TRIPLE SCORE', 640, 261);
  ctx.restore();
  outlinedText(ctx, 'CLICK OR PRESS ENTER TO SAIL', 640, 330, '900 34px Arial, sans-serif', '#ffffff');
  outlinedText(ctx, 'WASD / ARROWS — SAIL      MOUSE — AIM & FIRE      SHIFT / SPACE — GUST DASH', 640, 392, '900 20px Arial, sans-serif', '#eafcff');
  outlinedText(ctx, 'P — PAUSE      M — MUTE      SINK RAIDERS, GRAB PICKUPS, HOLD THE HARBOR', 640, 426, '900 20px Arial, sans-serif', '#eafcff');
  drawEnemyLegend(ctx);
  outlinedText(ctx, 'FLAGSHIP GLOOM EVERY 5TH WAVE', 640, 612, '900 21px Arial, sans-serif', '#ffb3ba');
}

function drawEnemyLegend(ctx) {
  const entries = [
    ['RAIDER', PALETTE.skiff],
    ['RAM BARGE', PALETTE.ram],
    ['SPLITTER', PALETTE.hulk],
    ['MORTAR', PALETTE.mortar],
    ['THIEF', PALETTE.thief],
  ];
  entries.forEach(([label, color], index) => {
    const x = 300 + index * 170;
    ctx.save();
    ctx.translate(x, 500);
    ctx.fillStyle = color;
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
    outlinedText(ctx, label, x, 536, '900 16px Arial, sans-serif', '#ffffff');
  });
}

export function drawGameOverScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,40,60,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
  outlinedText(ctx, 'GAME OVER', 640, 168, '900 96px Arial, sans-serif', PALETTE.heart);
  outlinedText(ctx, 'FINAL SCORE', 640, 248, '900 24px Arial, sans-serif', '#dff7ff');
  outlinedText(ctx, formatScore(world.score), 640, 300, '900 80px Arial, sans-serif', '#ffffff');
  if (world.score >= world.bestScore && world.score > 0) {
    outlinedText(ctx, '★ NEW BEST SCORE ★', 640, 352, '900 26px Arial, sans-serif', PALETTE.gold);
  }
  const cause = world.deathCause ? `Sunk by ${world.deathCause} — Wave ${world.wave}` : `Wave ${world.wave}`;
  outlinedText(ctx, cause, 640, 396, '900 24px Arial, sans-serif', '#ffe9a8');
  const stats = [
    `WAVE REACHED ${world.wave}`,
    `RAIDERS SUNK ${world.stats.raidersSunk}`,
    `BEST COMBO ×${world.bestCombo}`,
    `ACCURACY ${accuracyPercent(world)}%`,
    `SURVIVED ${Math.floor(world.runTime)}s`,
  ];
  stats.forEach((text, index) => {
    outlinedText(ctx, text, 640, 444 + index * 34, '900 22px Arial, sans-serif', '#eafcff');
  });
  outlinedText(ctx, `BEST ${formatScore(world.bestScore)}`, 640, 628, '900 20px Arial, sans-serif', '#bfe9f5');
  outlinedText(ctx, 'PRESS R OR CLICK TO SAIL AGAIN', 640, 664, '900 24px Arial, sans-serif', '#ffffff');
}

export function drawPauseVeil(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,40,60,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
  outlinedText(ctx, 'PAUSED', 640, 330, '900 64px Arial, sans-serif', '#ffffff');
  outlinedText(ctx, 'PRESS P TO RESUME', 640, 390, '900 24px Arial, sans-serif', '#dff7ff');
}

export function drawHarborHud(ctx, world) {
  drawScoreHud(ctx, world);
  drawHullHearts(ctx, world);
  drawWaveBadge(ctx, world);
  drawDashMeter(ctx, world);
  drawBossBar(ctx, world);
  drawWaveBanner(ctx, world);
}
