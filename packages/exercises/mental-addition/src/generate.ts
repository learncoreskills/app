import { createRng, randInt } from "./rng.js";
import type { AdditionQuestion, Tier } from "./types.js";

function isValidTier(tier: number): tier is Tier {
  return Number.isInteger(tier) && tier >= 1 && tier <= 5;
}

/** Tier 1: single-digit + single-digit, no carrying. Sum is always <= 9 by construction. */
function generateTier1(rng: () => number): { operandA: number; operandB: number } {
  const operandA = randInt(rng, 0, 9);
  const operandB = randInt(rng, 0, 9 - operandA);
  return { operandA, operandB };
}

/** Tier 2: single-digit + single-digit, with carrying. Sum is always >= 10 by construction. */
function generateTier2(rng: () => number): { operandA: number; operandB: number } {
  const operandA = randInt(rng, 1, 9);
  const operandB = randInt(rng, Math.max(1, 10 - operandA), 9);
  return { operandA, operandB };
}

/** Tier 3: two-digit + one-digit, no carrying. Ones digit of operandA + operandB is always <= 9. */
function generateTier3(rng: () => number): { operandA: number; operandB: number } {
  const operandB = randInt(rng, 0, 9);
  const onesA = randInt(rng, 0, 9 - operandB);
  const tensA = randInt(rng, 1, 9);
  return { operandA: tensA * 10 + onesA, operandB };
}

/** Forced-carry ones digits: onesA + onesB is always >= 10 by construction. */
function generateCarryingOnesDigits(rng: () => number): { onesA: number; onesB: number } {
  const onesB = randInt(rng, 1, 9);
  const onesA = randInt(rng, Math.max(0, 10 - onesB), 9);
  return { onesA, onesB };
}

/** Tier 4: two-digit + two-digit, with carrying (ones place always carries). */
function generateTier4(rng: () => number): { operandA: number; operandB: number } {
  const { onesA, onesB } = generateCarryingOnesDigits(rng);
  const tensA = randInt(rng, 1, 9);
  const tensB = randInt(rng, 1, 9);
  return { operandA: tensA * 10 + onesA, operandB: tensB * 10 + onesB };
}

/** Tier 5: three-digit + two/three-digit, with carrying (ones place always carries). */
function generateTier5(rng: () => number): { operandA: number; operandB: number } {
  const { onesA, onesB } = generateCarryingOnesDigits(rng);
  const tensA = randInt(rng, 0, 9);
  const hundredsA = randInt(rng, 1, 9);
  const operandA = hundredsA * 100 + tensA * 10 + onesA;

  const threeDigitB = rng() < 0.5;
  const tensB = randInt(rng, threeDigitB ? 0 : 1, 9);
  const hundredsB = threeDigitB ? randInt(rng, 1, 9) : 0;
  const operandB = hundredsB * 100 + tensB * 10 + onesB;

  return { operandA, operandB };
}

/**
 * Deterministic: same (tier, seed) always returns a deep-equal AdditionQuestion. Constructs
 * operands per each tier's digit-count/carrying rule directly, never generates-then-filters.
 * Throws if tier is not an integer in 1..5.
 */
export function generateAdditionQuestion(tier: number, seed: number): AdditionQuestion {
  if (!isValidTier(tier)) {
    throw new Error(`invalid tier: ${tier} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { operandA, operandB } =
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
    id: `mental-addition-${tier}-${seed}`,
    tier,
    operandA,
    operandB,
    correctSum: operandA + operandB,
  };
}
