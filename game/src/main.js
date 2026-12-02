// Tidebreak Harbor boot: wires the canvas, input, audio and world together,
// runs the fixed-step loop, and moves between title, sailing, pause and the
// game-over screen. Instant restarts keep the arcade loop tight.
import { STEP_SECONDS } from './config.js';
import { createHarborAudio } from './audio.js';
import { createInputState, consumeQueued } from './input.js';
import { makeSeededRandom, seedFromQuery, shotFromQuery } from './random.js';
import { drawHarborFrame } from './render.js';
import { stageShotScene } from './shots.js';
import { createHarborWorld, resetHarborRun, stepHarborWorld } from './world.js';
import { raidersRemaining } from './wave-director.js';

export function bootHarborGame() {
  const canvas = document.getElementById('harbor');
  const status = document.getElementById('status');
  const ctx = canvas.getContext('2d');
  const seed = seedFromQuery(window.location.search);
  const shot = shotFromQuery(window.location.search);
  const random = makeSeededRandom(seed);
  const input = createInputState(canvas);
  const audio = createHarborAudio();
  const world = createHarborWorld(random, input, audio);
  world.frozen = false;
  fitCanvasToWindow(canvas);
  window.addEventListener('resize', () => fitCanvasToWindow(canvas));
  if (shot) {
    window.__shotState = stageShotScene(world, shot);
    drawHarborFrame(ctx, world);
    window.__shotReady = true;
    return;
  }
  let lastTimestamp = performance.now();
  let accumulator = 0;
  let lastStatus = '';
  function frame(timestamp) {
    const elapsed = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    handleStateKeys(world, audio);
    if (world.state === 'playing' || world.state === 'title') {
      accumulator += elapsed;
      while (accumulator >= STEP_SECONDS) {
        stepHarborWorld(world, STEP_SECONDS);
        accumulator -= STEP_SECONDS;
      }
    }
    drawHarborFrame(ctx, world);
    const text = statusTextFor(world);
    if (text !== lastStatus) {
      lastStatus = text;
      status.textContent = text;
    }
    window.__harborState = {
      state: world.state,
      wave: world.wave,
      score: world.score,
      hull: world.player.hull,
      enemies: world.enemies.filter((enemy) => enemy.hp > 0).length,
      player: { x: Math.round(world.player.x), y: Math.round(world.player.y) },
      nearest: nearestEnemyPoint(world),
      bossHp: world.boss ? world.boss.hp : null,
    };
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function handleStateKeys(world, audio) {
  if (consumeQueued(world.input, 'muteQueued')) audio.toggleMute();
  if (world.state === 'title') {
    if (consumeQueued(world.input, 'startQueued')) {
      audio.unlock();
      resetHarborRun(world);
    }
    return;
  }
  if (world.state === 'playing') {
    consumeQueued(world.input, 'startQueued');
    consumeQueued(world.input, 'restartQueued');
    if (consumeQueued(world.input, 'pauseQueued')) world.state = 'paused';
    return;
  }
  if (world.state === 'paused') {
    consumeQueued(world.input, 'startQueued');
    consumeQueued(world.input, 'restartQueued');
    consumeQueued(world.input, 'dashQueued');
    if (consumeQueued(world.input, 'pauseQueued')) world.state = 'playing';
    return;
  }
  if (world.state === 'gameover') {
    const restart = consumeQueued(world.input, 'restartQueued');
    const start = consumeQueued(world.input, 'startQueued');
    if (restart || start) {
      audio.unlock();
      resetHarborRun(world);
    }
  }
}

function statusTextFor(world) {
  if (world.state === 'title') return 'Title — click or press Enter to sail';
  if (world.state === 'paused') return 'Paused';
  if (world.state === 'gameover') return `Game over — final score ${world.score}, wave ${world.wave}`;
  return `Wave ${world.wave} — ${raidersRemaining(world)} raiders left, score ${world.score}, hull ${world.player.hull}`;
}

function nearestEnemyPoint(world) {
  let best = null;
  let bestDist = Infinity;
  for (const enemy of world.enemies) {
    if (enemy.hp <= 0 || enemy.spawnWarn > 0) continue;
    const dist = Math.hypot(enemy.x - world.player.x, enemy.y - world.player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = { x: Math.round(enemy.x), y: Math.round(enemy.y), kind: enemy.kind };
    }
  }
  return best;
}

function fitCanvasToWindow(canvas) {
  const scale = Math.min(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
  canvas.style.width = `${Math.floor(canvas.width * scale)}px`;
  canvas.style.height = `${Math.floor(canvas.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - canvas.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - canvas.height * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}

bootHarborGame();
