// The wave director: builds each raider fleet from the wave number, unlocks
// one new boat type at a time so escalation stays readable, and sends the
// Flagship Gloom in on every fifth wave.
import { ARENA, SCORE_TUNING, WAVE_TUNING } from './config.js';
import { spawnEnemyByKind, spawnFlagshipGloom } from './enemy-fleet.js';
import { dropHarborPickup } from './pickups.js';

export function buildWaveFleet(wave) {
  const fleet = [];
  if (wave % WAVE_TUNING.bossEvery === 0) {
    fleet.push('flagship');
    const escorts = 4 + wave;
    for (let i = 0; i < escorts; i += 1) fleet.push(i % 3 === 0 ? 'ram' : 'skiff');
    if (wave >= 10) fleet.push('mortar', 'hulk');
    return fleet;
  }
  const count = Math.min(34, WAVE_TUNING.baseCount + wave * WAVE_TUNING.perWave);
  for (let i = 0; i < count; i += 1) {
    const roll = (i * 37 + wave * 13) % 100;
    if (wave >= 4 && roll < 14) fleet.push('mortar');
    else if (wave >= 3 && roll < 30) fleet.push('hulk');
    else if (wave >= 2 && roll < 52) fleet.push('ram');
    else fleet.push('skiff');
  }
  if (wave >= 3) fleet.push('thief');
  if (wave >= 6) fleet.push('thief');
  return fleet;
}

export function waveBannerText(wave) {
  if (wave % WAVE_TUNING.bossEvery === 0) return `WAVE ${wave} — FLAGSHIP GLOOM INBOUND`;
  if (wave === 2) return 'WAVE 2 — RAM BARGES INBOUND';
  if (wave === 3) return 'WAVE 3 — SPLITTER HULKS INBOUND';
  if (wave === 4) return 'WAVE 4 — MORTAR BARGES INBOUND';
  return `WAVE ${wave} — HOLD THE HARBOR`;
}

export function startNextWave(world) {
  world.wave += 1;
  world.spawnQueue = buildWaveFleet(world.wave);
  world.spawnTimer = 0.4;
  world.waveTookHit = false;
  world.bannerText = waveBannerText(world.wave);
  world.bannerUntil = world.time + 2.4;
  world.audio.horn();
  if (world.wave % WAVE_TUNING.bossEvery === 0) world.audio.alarm();
}

export function updateWaveDirector(world, dt) {
  if (world.state !== 'playing') return;
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    const alive = world.enemies.filter((enemy) => enemy.hp > 0).length;
    if (world.spawnTimer <= 0 && alive < WAVE_TUNING.maxAlive) {
      world.spawnTimer = WAVE_TUNING.spawnGapSeconds;
      const kind = world.spawnQueue.shift();
      const spot = pickSpawnSpot(world);
      if (kind === 'flagship') spawnFlagshipGloom(world, spot.x, spot.y, world.wave);
      else spawnEnemyByKind(world, kind, spot.x, spot.y);
    }
    return;
  }
  const remaining = world.enemies.some((enemy) => enemy.hp > 0);
  if (!remaining && world.pendingGameOver <= 0) {
    world.calmTimer -= dt;
    if (world.calmTimer <= 0) {
      awardWaveClear(world);
      startNextWave(world);
      world.calmTimer = WAVE_TUNING.calmSeconds;
    }
  } else {
    world.calmTimer = WAVE_TUNING.calmSeconds;
  }
}

function awardWaveClear(world) {
  if (world.wave === 0) return;
  let bonus = SCORE_TUNING.waveClearBonus;
  if (!world.waveTookHit) bonus += SCORE_TUNING.noHitWaveBonus;
  world.score += bonus;
  world.bannerText = world.waveTookHit ? `WAVE ${world.wave} CLEAR  +${bonus}` : `WAVE ${world.wave} CLEAR — NO HITS  +${bonus}`;
  world.bannerUntil = world.time + 2.2;
  if (world.random.chance(0.6)) {
    dropHarborPickup(world, 640 + world.random.range(-180, 180), 386 + world.random.range(-110, 110));
  }
}

function pickSpawnSpot(world) {
  const boat = world.player;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const edge = world.random.int(0, 3);
    let x = 640;
    let y = 386;
    if (edge === 0) { x = world.random.range(ARENA.left + 40, ARENA.right - 40); y = ARENA.top + 34; }
    if (edge === 1) { x = world.random.range(ARENA.left + 40, ARENA.right - 40); y = ARENA.bottom - 34; }
    if (edge === 2) { x = ARENA.left + 34; y = world.random.range(ARENA.top + 40, ARENA.bottom - 40); }
    if (edge === 3) { x = ARENA.right - 34; y = world.random.range(ARENA.top + 40, ARENA.bottom - 40); }
    if (Math.hypot(x - boat.x, y - boat.y) > 240) return { x, y };
  }
  return { x: ARENA.left + 60, y: ARENA.top + 60 };
}

export function raidersRemaining(world) {
  return world.spawnQueue.length + world.enemies.filter((enemy) => enemy.hp > 0).length;
}
