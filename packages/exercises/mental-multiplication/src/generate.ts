import { createRng, randInt } from "./rng.js";
import type { MultiplicationQuestion, Tier } from "./types.js";

function isValidTier(tier: number): tier is Tier {
  return Number.isInteger(tier) && tier >= 1 && tier <= 5;
}

/** Tiers 1-4: both factors drawn independently from the same [0, max] range. */
function generateSymmetricTier(
  rng: () => number,
  max: number,
): { factorA: number; factorB: number } {
  const factorA = randInt(rng, 0, max);
  const factorB = randInt(rng, 0, max);
  return { factorA, factorB };
}

/**
 * Tier 5: factorA is always the two-digit factor (11-20), factorB is always the single-digit
 * factor (0-9) — asymmetric roles per data-model.md's Tier Rules. Result may be up to three
 * digits (max 20*9=180), per the spec's Clarifications session.
 */
function generateTier5(rng: () => number): { factorA: number; factorB: number } {
  const factorA = randInt(rng, 11, 20);
  const factorB = randInt(rng, 0, 9);
  return { factorA, factorB };
}

/**
 * Deterministic: same (tier, seed) always returns a deep-equal MultiplicationQuestion. Constructs
 * factors per each tier's range directly (never generates-then-filters). Throws if tier is not an
 * integer in 1..5.
 */
export function generateMultiplicationQuestion(tier: number, seed: number): MultiplicationQuestion {
  if (!isValidTier(tier)) {
    throw new Error(`invalid tier: ${tier} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { factorA, factorB } =
    tier === 1
      ? generateSymmetricTier(rng, 2)
      : tier === 2
        ? generateSymmetricTier(rng, 5)
        : tier === 3
          ? generateSymmetricTier(rng, 10)
          : tier === 4
            ? generateSymmetricTier(rng, 12)
            : generateTier5(rng);

  return {
    id: `mental-multiplication-${tier}-${seed}`,
    tier,
    factorA,
    factorB,
    correctProduct: factorA * factorB,
  };
}
