// Splashes, splinters and floating score text: the juice layer that makes
// every sinking readable at a glance, even in a shrunk screenshot.
import { PALETTE } from './config.js';

export function createParticleField() {
  return { drops: [], texts: [], rings: [] };
}

export function burstSplash(field, random, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = random.angle();
    const velocity = random.range(speed * 0.3, speed);
    field.drops.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 40,
      life: random.range(0.3, 0.75),
      maxLife: 0.75,
      size: random.range(2.5, 6),
      color,
    });
  }
  if (field.drops.length > 420) field.drops.splice(0, field.drops.length - 420);
}

export function burstSplinters(field, random, x, y) {
  burstSplash(field, random, x, y, PALETTE.wood, 10, 190);
  burstSplash(field, random, x, y, '#ffffff', 14, 240);
  burstSplash(field, random, x, y, PALETTE.gold, 6, 160);
}

export function spawnWakeFoam(field, random, x, y, angle) {
  field.drops.push({
    x: x - Math.cos(angle) * 20 + random.range(-4, 4),
    y: y - Math.sin(angle) * 20 + random.range(-4, 4),
    vx: -Math.cos(angle) * 26,
    vy: -Math.sin(angle) * 26,
    life: 0.55,
    maxLife: 0.55,
    size: random.range(3, 6.5),
    color: PALETTE.foam,
  });
}

export function floatingScoreText(field, x, y, text, color, big) {
  field.texts.push({ x, y, text, color, life: 1.0, maxLife: 1.0, big: Boolean(big) });
  if (field.texts.length > 24) field.texts.shift();
}

export function splashRing(field, x, y, radius, color) {
  field.rings.push({ x, y, radius: 8, maxRadius: radius, life: 0.4, maxLife: 0.4, color });
}

export function updateParticles(field, dt) {
  for (const drop of field.drops) {
    drop.x += drop.vx * dt;
    drop.y += drop.vy * dt;
    drop.vy += 260 * dt;
    drop.life -= dt;
  }
  field.drops = field.drops.filter((drop) => drop.life > 0);
  for (const text of field.texts) {
    text.y -= 42 * dt;
    text.life -= dt;
  }
  field.texts = field.texts.filter((text) => text.life > 0);
  for (const ring of field.rings) {
    ring.life -= dt;
    ring.radius = ring.maxRadius * (1 - ring.life / ring.maxLife);
  }
  field.rings = field.rings.filter((ring) => ring.life > 0);
}

export function drawParticles(ctx, field) {
  for (const ring of field.rings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife) * 0.8;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const drop of field.drops) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, drop.life / drop.maxLife + 0.25));
    ctx.fillStyle = drop.color;
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const text of field.texts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, text.life * 1.6));
    ctx.font = text.big ? '900 30px Arial, sans-serif' : '900 21px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText(text.text, text.x, text.y);
    ctx.fillStyle = text.color;
    ctx.fillText(text.text, text.x, text.y);
    ctx.restore();
  }
}
