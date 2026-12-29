export { hashSeed, mulberry32, shuffle } from "../mentalMathSheet.js";

/** One generated question: ASCII expression (same style as the sheet), exact answer and the step text. */
export interface GeneratedQuestion {
  expression: string;
  /** Exact numeric value of the answer (a fraction a/b is stored as its value). */
  answer: number;
  /** Displayed answer when it is not a plain integer: reduced fraction "3/4", decimal, or the right choice. */
  answerText?: string;
  /** Reduced fraction answer (denominator > 1); the typed answer may be any equal fraction. */
  fraction?: { num: number; den: number };
  /** Multiple-choice options (shuffled, exactly one equals `answerText`); no typed answer. */
  choices?: string[];
  /** Language-neutral step text built from the same numbers, always ending on the answer. */
  steps: string;
}

export type Rand = () => number;
export type TechniqueGenerator = (rand: Rand) => GeneratedQuestion;

/** Minus and times signs used in step text. */
export const M = "−";
export const X = "×";

/** Integer in [lo, hi]. */
export function int(rand: Rand, lo: number, hi: number): number {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

export function pick<T>(rand: Rand, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)]!;
}

export function coin(rand: Rand): boolean {
  return rand() < 0.5;
}

/** Formats an integer count of 10^-dp units as a decimal string (3.4, 0.56). */
export function dec(units: number, dp: number): string {
  return (units / 10 ** dp).toFixed(dp);
}

/** Exact decimal value of `units` * 10^-dp (no floating drift). */
export function decValue(units: number, dp: number): number {
  return Number(dec(units, dp));
}

/** Prints a signed number in step text with the proper minus sign. */
export function signed(n: number): string {
  return n < 0 ? `${M}${-n}` : String(n);
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x || 1;
}

/** Reduced form of num/den as the answer fields of a question. */
export function fractionAnswer(num: number, den: number): Pick<GeneratedQuestion, "answer" | "answerText" | "fraction"> {
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  if (d === 1) return { answer: n, answerText: String(n) };
  return { answer: n / d, answerText: `${n}/${d}`, fraction: { num: n, den: d } };
}

/** "num/den" for step text, followed by " = reduced" when reduction changes it, so steps end on the answer. */
export function fractionSteps(num: number, den: number): string {
  const text = fractionAnswer(num, den).answerText!;
  const raw = `${num}/${den}`;
  return raw === text ? raw : `${raw} = ${text}`;
}
