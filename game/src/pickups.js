// Harbor pickups: repair kits, triple spray, whirlpool bombs, swift sails
// and golden anchors. Sunk raiders drop them; lantern thieves try to steal them.
import { PALETTE, PICKUP_TUNING, PLAYER_TUNING } from './config.js';
import { floatingScoreText, splashRing } from './particles.js';

export const PICKUP_KINDS = {
  repair: { label: '+1 HULL', color: PALETTE.repair, glyph: '+' },
  triple: { label: 'TRIPLE SPRAY', color: '#2f9df4', glyph: '3' },
  bomb: { label: 'WHIRLPOOL BOMB', color: '#8b5cf6', glyph: 'B' },
  swift: { label: 'SWIFT SAIL', color: '#ffb020', glyph: 'S' },
  anchor: { label: 'GOLD ANCHOR', color: PALETTE.gold, glyph: 'A' },
};

export function dropHarborPickup(world, x, y, forcedKind) {
  const kind = forcedKind || world.random.pick(['repair', 'triple', 'bomb', 'swift', 'anchor', 'anchor']);
  world.pickups.push({
    kind,
    x,
    y,
    radius: PICKUP_TUNING.radius,
    life: PICKUP_TUNING.lifetime,
    bobPhase: world.random.range(0, Math.PI * 2),
    carriedBy: null,
  });
}

export function maybeDropPickup(world, x, y) {
  if (world.random.chance(PICKUP_TUNING.dropChance)) dropHarborPickup(world, x, y);
}

export function updatePickups(world, dt) {
  for (const pickup of world.pickups) {
    pickup.life -= dt;
    pickup.bobPhase += dt * 3;
    if (pickup.carriedBy) {
      pickup.x = pickup.carriedBy.x;
      pickup.y = pickup.carriedBy.y - 26;
    }
  }
  world.pickups = world.pickups.filter((pickup) => pickup.life > 0);
}

export function applyPickup(world, pickup) {
  const boat = world.player;
  const kind = PICKUP_KINDS[pickup.kind];
  if (pickup.kind === 'repair') {
    boat.hull = Math.min(PLAYER_TUNING.maxHull, boat.hull + 1);
  } else if (pickup.kind === 'triple') {
    boat.tripleUntil = world.time + PICKUP_TUNING.tripleSeconds;
  } else if (pickup.kind === 'swift') {
    boat.swiftUntil = world.time + PICKUP_TUNING.swiftSeconds;
  } else if (pickup.kind === 'anchor') {
    const gained = PICKUP_TUNING.anchorPoints * world.tideMultiplier;
    world.score += gained;
    floatingScoreText(world.particles, pickup.x, pickup.y - 18, `+${gained}`, PALETTE.gold, true);
  } else if (pickup.kind === 'bomb') {
    world.bombFlash = 0.5;
    splashRing(world.particles, boat.x, boat.y, 340, '#8b5cf6');
    for (const enemy of world.enemies) {
      if (enemy.kind !== 'flagship') enemy.hp = 0;
      else enemy.hp -= 30;
    }
  }
  floatingScoreText(world.particles, boat.x, boat.y - 44, kind.label, kind.color, false);
  world.audio.pickup();
}

export function drawPickup(ctx, pickup, time) {
  const kind = PICKUP_KINDS[pickup.kind];
  const bob = Math.sin(pickup.bobPhase) * 3;
  const blink = pickup.life < 2.5 ? (Math.sin(time * 14) > 0 ? 1 : 0.35) : 1;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.translate(pickup.x, pickup.y + bob);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, pickup.radius + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = kind.color;
  ctx.beginPath();
  ctx.arc(0, 0, pickup.radius - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(kind.glyph, 0, 1);
  ctx.restore();
}
