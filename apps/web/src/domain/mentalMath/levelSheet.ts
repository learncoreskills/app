import { generateMentalMathSheet, hashSeed, mulberry32, shuffle } from "./mentalMathSheet.js";

/**
 * Printable 100-question sheets, one per level. Level 3 is the original sheet (`mentalMathSheet.ts`),
 * unchanged. The others:
 *
 * - `k`  — within 20: addition and subtraction (50 + 50).
 * - `1`  — within 100: addition and subtraction (50 + 50).
 * - `2`  — within 1000: addition, subtraction, multiplication (34 + 33 + 33).
 * - `3`  — the original four-operation sheet (25 each).
 * - `4`  — the same four operations with more multiplication (20 + 20 + 40 + 20).
 * - `5`  — whole numbers including negatives, four operations (25 each).
 * - `6`  — as 5, with decimal numbers of 1 or 2 digits after the comma (0.1, 0.01, 2.5 …).
 *
 * Decimals are handled as whole hundredths, so every answer is exact.
 */
export const LEVEL_IDS = ["k", "1", "2", "3", "4", "5", "6"] as const;
export type MentalMathLevelId = (typeof LEVEL_IDS)[number];

export interface LevelExercise {
  /** e.g. "12 + 7", "(-3) x 4", "2.4 / 3" */
  expression: string;
  /** Exact answer as displayed, e.g. "19", "-0.8", "14". */
  answer: string;
}

type Rand = () => number;

/** Inclusive random integer in [lo, hi]. */
function int(rand: Rand, lo: number, hi: number): number {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/** Format a non-negative amount held in hundredths: 350 → "3.5", 305 → "3.05", 300 → "3". */
export function formatCents(cents: number): string {
  const whole = Math.trunc(cents / 100);
  const frac = cents % 100;
  if (frac === 0) return String(whole);
  if (frac % 10 === 0) return `${whole}.${frac / 10}`;
  return `${whole}.${String(frac).padStart(2, "0")}`;
}

/** Signed amount in hundredths. Negative operands are wrapped in parentheses: "(-3.5)". */
function signedCents(cents: number, operand: boolean): string {
  if (cents >= 0) return formatCents(cents);
  const body = formatCents(-cents);
  return operand ? `(-${body})` : `-${body}`;
}

/** Signed whole number as an operand: "7", "(-7)". */
function signedInt(n: number): string {
  return n < 0 ? `(${n})` : String(n);
}

/** A whole number, or a decimal with 1 or 2 digits after the comma, in hundredths. */
function decimalOrWhole(rand: Rand, maxWhole: number): number {
  if (rand() < 0.5) return int(rand, -maxWhole, maxWhole) * 100;
  let c: number;
  do {
    c = int(rand, -maxWhole * 100, maxWhole * 100);
  } while (c % 100 === 0);
  return c;
}

interface OperationSpec {
  count: number;
  make: (rand: Rand) => LevelExercise;
}

const add = (a: number, b: number): LevelExercise => ({
  expression: `${a} + ${b}`,
  answer: String(a + b),
});
const sub = (a: number, b: number): LevelExercise => ({
  expression: `${a} - ${b}`,
  answer: String(a - b),
});
const mul = (a: number, b: number): LevelExercise => ({
  expression: `${a} x ${b}`,
  answer: String(a * b),
});
/** Exact quotient: the dividend is built as quotient × divisor. */
const div = (q: number, b: number): LevelExercise => ({
  expression: `${q * b} / ${b}`,
  answer: String(q),
});

const LEVEL_OPERATIONS: Record<Exclude<MentalMathLevelId, "3">, OperationSpec[]> = {
  k: [
    {
      count: 50,
      make: (rand) => {
        const a = int(rand, 1, 19);
        return add(a, int(rand, 1, 20 - a));
      },
    },
    {
      count: 50,
      make: (rand) => {
        const a = int(rand, 1, 20);
        return sub(a, int(rand, 1, a));
      },
    },
  ],
  "1": [
    {
      count: 50,
      make: (rand) => {
        const a = int(rand, 10, 99);
        return add(a, int(rand, 1, 100 - a));
      },
    },
    {
      count: 50,
      make: (rand) => {
        const a = int(rand, 10, 100);
        return sub(a, int(rand, 1, a));
      },
    },
  ],
  "2": [
    {
      count: 34,
      make: (rand) => {
        const a = int(rand, 10, 999);
        return add(a, int(rand, 1, 1000 - a));
      },
    },
    {
      count: 33,
      make: (rand) => {
        const a = int(rand, 10, 1000);
        return sub(a, int(rand, 1, a));
      },
    },
    {
      count: 33,
      make: (rand) => mul(int(rand, 2, 99), int(rand, 2, 9)),
    },
  ],
  "4": [
    {
      count: 20,
      make: (rand) => {
        const a = int(rand, 1, 99);
        return add(a, int(rand, 1, 100 - a));
      },
    },
    {
      count: 20,
      make: (rand) => {
        const a = int(rand, 10, 100);
        return sub(a, int(rand, 1, a));
      },
    },
    {
      count: 40,
      make: (rand) => mul(int(rand, 2, 12), int(rand, 2, 12)),
    },
    {
      count: 20,
      make: (rand) => div(int(rand, 2, 12), int(rand, 2, 10)),
    },
  ],
  "5": [
    {
      count: 25,
      make: (rand) => {
        const a = int(rand, -20, 20);
        const b = int(rand, -20, 20);
        return {
          expression: `${signedInt(a)} + ${signedInt(b)}`,
          answer: String(a + b),
        };
      },
    },
    {
      count: 25,
      make: (rand) => {
        const a = int(rand, -20, 20);
        const b = int(rand, -20, 20);
        return {
          expression: `${signedInt(a)} - ${signedInt(b)}`,
          answer: String(a - b),
        };
      },
    },
    {
      count: 25,
      make: (rand) => {
        const a = int(rand, -12, 12);
        const b = int(rand, -12, 12);
        return {
          expression: `${signedInt(a)} x ${signedInt(b)}`,
          answer: String(a * b),
        };
      },
    },
    {
      count: 25,
      make: (rand) => {
        let b = int(rand, -10, 10);
        if (b === 0) b = 2;
        let q = int(rand, -12, 12);
        if (q === 0) q = 3;
        return {
          expression: `${signedInt(q * b)} / ${signedInt(b)}`,
          answer: String(q),
        };
      },
    },
  ],
  "6": [
    {
      count: 25,
      make: (rand) => {
        const a = decimalOrWhole(rand, 20);
        const b = decimalOrWhole(rand, 20);
        return {
          expression: `${signedCents(a, true)} + ${signedCents(b, true)}`,
          answer: signedCents(a + b, false),
        };
      },
    },
    {
      count: 25,
      make: (rand) => {
        const a = decimalOrWhole(rand, 20);
        const b = decimalOrWhole(rand, 20);
        return {
          expression: `${signedCents(a, true)} - ${signedCents(b, true)}`,
          answer: signedCents(a - b, false),
        };
      },
    },
    {
      count: 25,
      make: (rand) => {
        const a = decimalOrWhole(rand, 12);
        const b = int(rand, 2, 12) * (rand() < 0.5 ? -1 : 1);
        return {
          expression: `${signedCents(a, true)} x ${signedInt(b)}`,
          answer: signedCents(a * b, false),
        };
      },
    },
    {
      count: 25,
      make: (rand) => {
        const b = int(rand, 2, 10) * (rand() < 0.5 ? -1 : 1);
        let q = decimalOrWhole(rand, 10);
        while (q === 0) q = decimalOrWhole(rand, 10);
        return {
          expression: `${signedCents(q * b, true)} / ${signedInt(b)}`,
          answer: signedCents(q, false),
        };
      },
    },
  ],
};

/** Draw `n` distinct expressions (by text); bounded attempts so a tiny pool cannot loop forever. */
function draw(n: number, rand: Rand, make: (rand: Rand) => LevelExercise): LevelExercise[] {
  const seen = new Set<string>();
  const out: LevelExercise[] = [];
  for (let tries = 0; out.length < n && tries < n * 500; tries++) {
    const e = make(rand);
    if (seen.has(e.expression)) continue;
    seen.add(e.expression);
    out.push(e);
  }
  return out;
}

export function isMentalMathLevelId(value: string): value is MentalMathLevelId {
  return (LEVEL_IDS as readonly string[]).includes(value);
}

/** Pure function of `(level, seed)`: the same inputs always give the same 100-question sheet.
 *  Level 3 uses the original generator, so its questions are exactly the existing sheet's. */
export function generateLevelSheet(level: MentalMathLevelId, seed: string): LevelExercise[] {
  if (level === "3") {
    return generateMentalMathSheet(seed).map((e) => ({
      expression: e.expression,
      answer: String(e.score),
    }));
  }
  const rand = mulberry32(hashSeed(`${level}:${seed}`));
  const all = LEVEL_OPERATIONS[level].flatMap((op) => draw(op.count, rand, op.make));
  return shuffle(all, rand);
}
