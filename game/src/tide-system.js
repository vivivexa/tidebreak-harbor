// The golden tide ring: Tidebreak Harbor's one big rule. Kills scored while
// the boat rides inside the ring pay triple, but the vortex keeps pulling the
// boat toward its heart, so the bonus is always bought with risk.
import { ARENA, TIDE_TUNING } from './config.js';

export function createTideRing(random) {
  return {
    x: 640,
    y: 386,
    radius: TIDE_TUNING.radius,
    phase: random.range(0, Math.PI * 2),
    spin: 0,
    active: false,
  };
}

export function updateTideDrift(tide, time, dt) {
  const period = TIDE_TUNING.driftPeriod;
  const wave = (time / period) * Math.PI * 2 + tide.phase;
  tide.x = 640 + Math.sin(wave) * TIDE_TUNING.driftX;
  tide.y = 386 + Math.sin(wave * 1.7 + 1.3) * TIDE_TUNING.driftY;
  tide.x = Math.max(ARENA.left + tide.radius * 0.55, Math.min(ARENA.right - tide.radius * 0.55, tide.x));
  tide.y = Math.max(ARENA.top + tide.radius * 0.55, Math.min(ARENA.bottom - tide.radius * 0.55, tide.y));
  tide.spin += dt * 1.4;
}

export function tideMultiplierFor(tide, boat) {
  const inside = Math.hypot(boat.x - tide.x, boat.y - tide.y) <= tide.radius;
  tide.active = inside;
  return inside ? TIDE_TUNING.multiplier : 1;
}

export function applyTidePull(tide, boat, dt) {
  const dx = tide.x - boat.x;
  const dy = tide.y - boat.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4 || dist > tide.radius) return;
  const strength = TIDE_TUNING.pull * (1 - dist / tide.radius) + 40;
  boat.vx += (dx / dist) * strength * dt;
  boat.vy += (dy / dist) * strength * dt;
}
