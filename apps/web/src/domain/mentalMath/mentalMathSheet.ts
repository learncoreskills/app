export interface MentalMathExercise {
  /** e.g. "12 + 7", "6 x 4", "36 / 9" */
  expression: string;
  score: number;
}

type Pool = MentalMathExercise[];

const LEVELS = [10, 20, 50, 100] as const;
const SIMPLE_SHARE = 0.1;
const PER_CATEGORY = 25;

export function hashSeed(seed: string): number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/** mulberry32: small deterministic PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Sample `n` items without replacement (all of them if the pool is smaller). */
function sample<T>(pool: T[], n: number, rand: () => number): T[] {
  return shuffle(pool, rand).slice(0, n);
}

function dedupe(pool: Pool): Pool {
  const seen = new Set<string>();
  return pool.filter((e) => {
    if (seen.has(e.expression)) return false;
    seen.add(e.expression);
    return true;
  });
}

function additionPool(): Pool {
  const out: Pool = [];
  for (const level of LEVELS) {
    for (let a = 0; a <= level; a++) {
      for (let b = 0; a + b <= level; b++) {
        out.push({ expression: `${a} + ${b}`, score: a + b });
      }
    }
  }
  return dedupe(out);
}

function subtractionPool(): Pool {
  const out: Pool = [];
  for (const level of LEVELS) {
    for (let a = 0; a <= level; a++) {
      for (let b = 0; b <= a; b++) {
        out.push({ expression: `${a} - ${b}`, score: a - b });
      }
    }
  }
  return dedupe(out);
}

function multiplicationPool(): Pool {
  const out: Pool = [];
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 20; b++) out.push({ expression: `${a} x ${b}`, score: a * b });
  }
  for (let a = 0; a <= 100; a++) out.push({ expression: `${a} x 100`, score: a * 100 });
  return dedupe(out);
}

function divisionPool(): Pool {
  const out: Pool = [];
  for (let a = 1; a <= 100; a++) {
    for (let b = 1; b <= 10; b++) {
      if (a % b === 0) out.push({ expression: `${a} / ${b}`, score: a / b });
    }
  }
  return dedupe(out);
}

const operands = (e: MentalMathExercise): number[] => e.expression.split(/ [x/] /).map(Number);

/** Simple picks: `floor(0.1 * 25)` from the simple pool, the rest from the complex pool. */
function pickWithSimpleShare(
  pool: Pool,
  isSimple: (e: MentalMathExercise) => boolean,
  rand: () => number,
): Pool {
  const simple = pool.filter(isSimple);
  const complex = pool.filter((e) => !isSimple(e));
  const picked = sample(simple, Math.floor(SIMPLE_SHARE * PER_CATEGORY), rand);
  return [...picked, ...sample(complex, PER_CATEGORY - picked.length, rand)];
}

/** Pure function of `(seed, count)`: the same inputs always give the same sheet. */
export function generateMentalMathSheet(seed: string, count = 100): MentalMathExercise[] {
  const rand = mulberry32(hashSeed(seed));
  const base = Math.floor(count / 4);
  const extra = count - base * 4;
  const quota = (i: number): number => base + (i < extra ? 1 : 0);

  const pick = (pool: Pool, simple: ((e: MentalMathExercise) => boolean) | null, i: number): Pool =>
    quota(i) === PER_CATEGORY && simple
      ? pickWithSimpleShare(pool, simple, rand)
      : sample(pool, quota(i), rand);

  const all = [
    ...pick(additionPool(), null, 0),
    ...pick(subtractionPool(), null, 1),
    ...pick(multiplicationPool(), (e) => operands(e).some((x) => x === 0 || x === 1), 2),
    ...pick(divisionPool(), (e) => operands(e)[1]! <= 1, 3),
  ];
  return shuffle(all, rand);
}
