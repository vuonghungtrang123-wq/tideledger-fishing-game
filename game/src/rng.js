export function seedState(seed) {
  let value = Math.floor(Math.abs(Number(seed) || 1)) % 2147483647;
  if (value <= 0) value += 2147483646;
  return value;
}

export function nextRandom(game) {
  game.rngState = (game.rngState * 48271) % 2147483647;
  return (game.rngState - 1) / 2147483646;
}

export function randomRange(game, min, max) {
  return min + nextRandom(game) * (max - min);
}

export function randomInt(game, min, max) {
  return Math.floor(randomRange(game, min, max + 1));
}

export function pickWeighted(game, entries) {
  const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
  if (total <= 0) return entries[0]?.value;
  let roll = nextRandom(game) * total;
  for (const entry of entries) {
    roll -= Math.max(0, entry.weight);
    if (roll <= 0) return entry.value;
  }
  return entries[entries.length - 1].value;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
