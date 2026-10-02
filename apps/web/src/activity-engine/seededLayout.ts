/** mulberry32 — a tiny seeded PRNG so a scene's scatter is stable for a given question. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A point in percent of the field's width/height. */
export interface FieldPoint {
  x: number;
  y: number;
}

const MARGIN_X = 7;
const MARGIN_Y = 10;
const LINED_ROW_GAP = 24;

/**
 * `count` non-overlapping points scattered over a field: a jittered grid (one point per cell,
 * cells picked at random) — random-looking, but never two objects on top of each other.
 */
export function scatterPoints(count: number, random: () => number): FieldPoint[] {
  if (count <= 0) return [];
  const cols = Math.max(2, Math.ceil(Math.sqrt(count * 1.6)));
  const rows = Math.max(2, Math.ceil(count / cols) + 1);
  const cells = shuffled(
    Array.from({ length: cols * rows }, (_, i) => i),
    random,
  ).slice(0, count);
  return cells.map((cell) => {
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    const jx = (random() - 0.5) * 0.36;
    const jy = (random() - 0.5) * 0.36;
    return {
      x: MARGIN_X + ((col + 0.5 + jx) / cols) * (100 - 2 * MARGIN_X),
      y: MARGIN_Y + ((row + 0.5 + jy) / rows) * (100 - 2 * MARGIN_Y),
    };
  });
}

/** Position of the `index`-th object of row `row` when every group lines up, one row per group,
 *  columns aligned so objects pair up one-to-one across rows. */
export function linedPoint(
  row: number,
  rowCount: number,
  index: number,
  maxCount: number,
): FieldPoint {
  return {
    x: MARGIN_X + ((index + 0.5) / Math.max(1, maxCount)) * (100 - 2 * MARGIN_X),
    // Rows sit close together around the middle so each pair reads as a pair.
    y: 50 + (row - (rowCount - 1) / 2) * LINED_ROW_GAP,
  };
}
