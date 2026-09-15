import { createRng, randInt } from "./rng.js";
import type { DivisionQuestion, Tier } from "./types.js";

function isValidTier(tier: number): tier is Tier {
  return Number.isInteger(tier) && tier >= 1 && tier <= 5;
}

/**
 * Tiers 1-4: divisor drawn from [1, max] (excludes 0, per FR-003), quotient drawn from [0, max]
 * (0 included, per the spec's Clarifications session) — dividend constructed as their product so
 * the result is always exact, by construction, never by post hoc filtering (research.md #3).
 */
function generateSymmetricTier(
  rng: () => number,
  max: number,
): { divisor: number; correctQuotient: number } {
  const divisor = randInt(rng, 1, max);
  const correctQuotient = randInt(rng, 0, max);
  return { divisor, correctQuotient };
}

/**
 * Tier 5: divisor is always the single-digit role (1-9, matching multiplication's single-digit
 * factor, excluding 0), correctQuotient is always the two-digit role (11-20, matching
 * multiplication's two-digit factor) — asymmetric roles pinned per research.md #4.
 */
function generateTier5(rng: () => number): { divisor: number; correctQuotient: number } {
  const divisor = randInt(rng, 1, 9);
  const correctQuotient = randInt(rng, 11, 20);
  return { divisor, correctQuotient };
}

/**
 * Deterministic: same (tier, seed) always returns a deep-equal DivisionQuestion. Constructs
 * divisor/quotient per each tier's range directly, so dividend = divisor * correctQuotient
 * exactly and divisor is never 0 — never generates-then-filters. Throws if tier is not an integer
 * in 1..5.
 */
export function generateDivisionQuestion(tier: number, seed: number): DivisionQuestion {
  if (!isValidTier(tier)) {
    throw new Error(`invalid tier: ${tier} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { divisor, correctQuotient } =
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
    id: `mental-division-${tier}-${seed}`,
    tier,
    dividend: divisor * correctQuotient,
    divisor,
    correctQuotient,
  };
}
