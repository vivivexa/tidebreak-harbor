// Seeded randomness for Tidebreak Harbor: one small generator drives spawns,
// drift and splashes so a seed always replays the same harbor.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    float: nextFloat,
    range(min, max) {
      return min + nextFloat() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + nextFloat() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(nextFloat() * list.length)];
    },
    chance(probability) {
      return nextFloat() < probability;
    },
    angle() {
      return nextFloat() * Math.PI * 2;
    },
  };
}

export function seedFromQuery(search) {
  const params = new URLSearchParams(search);
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 7;
}

export function shotFromQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  return shot === 'cover' || shot === 'boss' || shot === 'over' || shot === 'title' ? shot : null;
}
