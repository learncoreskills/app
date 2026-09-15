import { createRng, randInt } from "./rng.js";
import type { SubtractionQuestion, Tier } from "./types.js";

function isValidTier(tier: number): tier is Tier {
  return Number.isInteger(tier) && tier >= 1 && tier <= 5;
}

/**
 * Reuses 002-mental-addition-exercise's Tier 1-5 operand construction verbatim, relabeled
 * (operandA -> correctDifference, operandB -> subtrahend) per research.md #6: subtraction facts
 * are the exact inverse of addition facts (minuend = subtrahend + correctDifference).
 */

/** Tier 1: single-digit - single-digit, no borrowing. Minuend is always <= 9 by construction. */
function generateTier1(rng: () => number): { correctDifference: number; subtrahend: number } {
  const correctDifference = randInt(rng, 0, 9);
  const subtrahend = randInt(rng, 0, 9 - correctDifference);
  return { correctDifference, subtrahend };
}

/** Tier 2: single-digit - single-digit, with borrowing. Minuend is always >= 10 by construction. */
function generateTier2(rng: () => number): { correctDifference: number; subtrahend: number } {
  const correctDifference = randInt(rng, 1, 9);
  const subtrahend = randInt(rng, Math.max(1, 10 - correctDifference), 9);
  return { correctDifference, subtrahend };
}

/** Tier 3: two-digit - one-digit, no borrowing. Ones digit of correctDifference + subtrahend is always <= 9. */
function generateTier3(rng: () => number): { correctDifference: number; subtrahend: number } {
  const subtrahend = randInt(rng, 0, 9);
  const onesDiff = randInt(rng, 0, 9 - subtrahend);
  const tensDiff = randInt(rng, 1, 9);
  return { correctDifference: tensDiff * 10 + onesDiff, subtrahend };
}

/** Forced-borrow ones digits: onesDiff + onesSubtrahend is always >= 10 by construction. */
function generateBorrowingOnesDigits(rng: () => number): { onesDiff: number; onesSubtrahend: number } {
  const onesSubtrahend = randInt(rng, 1, 9);
  const onesDiff = randInt(rng, Math.max(0, 10 - onesSubtrahend), 9);
  return { onesDiff, onesSubtrahend };
}

/** Tier 4: two-digit - two-digit, with borrowing (ones place always borrows). */
function generateTier4(rng: () => number): { correctDifference: number; subtrahend: number } {
  const { onesDiff, onesSubtrahend } = generateBorrowingOnesDigits(rng);
  const tensDiff = randInt(rng, 1, 9);
  const tensSubtrahend = randInt(rng, 1, 9);
  return {
    correctDifference: tensDiff * 10 + onesDiff,
    subtrahend: tensSubtrahend * 10 + onesSubtrahend,
  };
}

/** Tier 5: three-digit - two/three-digit, with borrowing (ones place always borrows). */
function generateTier5(rng: () => number): { correctDifference: number; subtrahend: number } {
  const { onesDiff, onesSubtrahend } = generateBorrowingOnesDigits(rng);
  const tensDiff = randInt(rng, 0, 9);
  const hundredsDiff = randInt(rng, 1, 9);
  const correctDifference = hundredsDiff * 100 + tensDiff * 10 + onesDiff;

  const threeDigitSubtrahend = rng() < 0.5;
  const tensSubtrahend = randInt(rng, threeDigitSubtrahend ? 0 : 1, 9);
  const hundredsSubtrahend = threeDigitSubtrahend ? randInt(rng, 1, 9) : 0;
  const subtrahend = hundredsSubtrahend * 100 + tensSubtrahend * 10 + onesSubtrahend;

  return { correctDifference, subtrahend };
}

/**
 * Deterministic: same (tier, seed) always returns a deep-equal SubtractionQuestion. Constructs
 * subtrahend/correctDifference per each tier's digit-count/borrowing rule directly (reusing
 * addition's proven construction, relabeled), never generates-then-filters. Throws if tier is not
 * an integer in 1..5.
 */
export function generateSubtractionQuestion(tier: number, seed: number): SubtractionQuestion {
  if (!isValidTier(tier)) {
    throw new Error(`invalid tier: ${tier} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { correctDifference, subtrahend } =
    tier === 1
      ? generateTier1(rng)
      : tier === 2
        ? generateTier2(rng)
        : tier === 3
          ? generateTier3(rng)
          : tier === 4
            ? generateTier4(rng)
            : generateTier5(rng);

  return {
    id: `mental-subtraction-${tier}-${seed}`,
    tier,
    minuend: subtrahend + correctDifference,
    subtrahend,
    correctDifference,
  };
}
