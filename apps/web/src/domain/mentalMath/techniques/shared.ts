export { hashSeed, mulberry32, shuffle } from "../mentalMathSheet.js";

/** One generated question: ASCII expression (same style as the sheet), exact answer and the step text. */
export interface GeneratedQuestion {
  expression: string;
  answer: number;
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
