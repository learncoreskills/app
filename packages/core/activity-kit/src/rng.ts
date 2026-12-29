/**
 * Deterministic seeded PRNG (mulberry32), the same stream the legacy template packages use, so a
 * migrated activity can reproduce its legacy output. Same seed, same sequence of [0, 1) floats.
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded generator handed to `generate`. */
export type Rng = () => number;

/** Deterministic inclusive integer in [min, max], drawn from the given rng stream. */
export function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Deterministic Fisher-Yates shuffle driven entirely by the given rng. Does not mutate input. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = result[i]!;
    result[i] = result[j]!;
    result[j] = temp;
  }
  return result;
}
