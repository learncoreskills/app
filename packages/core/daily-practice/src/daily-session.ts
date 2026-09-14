import type { CompetencyMastery } from "@learncoreskills/mastery-engine";

import type { DailySession, DailySessionBlock, GenerateDailySessionOptions } from "./types.js";

const CURRENT_TIER_BLOCK_COUNT = 3;
const QUESTIONS_PER_BLOCK = 10;

/**
 * The lowest tier that isn't yet mastered, or the highest tier if every tier is mastered.
 * `mastery.tiers` is assumed to have one entry per 1..tierCount (per 003-mastery-engine's contract).
 */
function deriveCurrentTier(mastery: CompetencyMastery): number {
  const index = mastery.tiers.findIndex((tierMastery) => !tierMastery.mastered);
  return index === -1 ? mastery.tiers.length : index + 1;
}

/** Redirects a swing-block target that falls outside 1..tierCount back onto a valid tier. */
function clampSwingTarget(target: number, tierCount: number, currentTier: number): number {
  if (target < 1) {
    return currentTier;
  }
  if (target > tierCount) {
    return currentTier - 1;
  }
  return target;
}

/**
 * Picks the tier for each of the 2 "swing" blocks, based on the current tier's own mastery:
 *   - not-started (< 5 attempts)          -> both blocks at the previous tier
 *   - attempted, not mastered (< 90%)     -> 1 block next tier, 1 block previous tier
 *   - mastered (>= 90%)                   -> both blocks at the next tier
 * Targets outside 1..tierCount are redirected per clampSwingTarget.
 */
function selectSwingTiers(mastery: CompetencyMastery, currentTier: number): [number, number] {
  const tierCount = mastery.tiers.length;
  const currentMastery = mastery.tiers[currentTier - 1];
  if (currentMastery === undefined) {
    throw new Error(`generateDailySession: no TierMastery found for tier ${currentTier}`);
  }

  const nextTarget = currentTier + 1;
  const previousTarget = currentTier - 1;

  let targets: [number, number];
  if (currentMastery.percentage === "not-started") {
    targets = [previousTarget, previousTarget];
  } else if (currentMastery.mastered) {
    targets = [nextTarget, nextTarget];
  } else {
    targets = [nextTarget, previousTarget];
  }

  return [
    clampSwingTarget(targets[0], tierCount, currentTier),
    clampSwingTarget(targets[1], tierCount, currentTier),
  ];
}

/**
 * Generates one child's daily practice plan for a single competency: 5 fixed 10-question blocks
 * (50 questions total). 3 blocks are always at the current tier — `options.forcedTier` if
 * supplied, otherwise the lowest tier in `mastery.tiers` that isn't yet mastered (capped at the
 * highest tier if all are mastered). The other 2 ("swing") blocks are chosen from the current
 * tier's own mastery via selectSwingTiers. Pure: the same (competencyId, mastery, options) always
 * yields the same DailySession.
 */
export function generateDailySession(
  competencyId: string,
  mastery: CompetencyMastery,
  options?: GenerateDailySessionOptions,
): DailySession {
  const tierCount = mastery.tiers.length;
  if (tierCount === 0) {
    throw new Error("generateDailySession: mastery.tiers must not be empty");
  }

  const forcedTier = options?.forcedTier;
  if (
    forcedTier !== undefined &&
    (!Number.isInteger(forcedTier) || forcedTier < 1 || forcedTier > tierCount)
  ) {
    throw new Error(
      `generateDailySession: forcedTier ${String(forcedTier)} is out of range 1..${tierCount}`,
    );
  }

  const currentTier = forcedTier ?? deriveCurrentTier(mastery);
  const swingTiers = selectSwingTiers(mastery, currentTier);

  const tiers: number[] = [
    ...Array.from({ length: CURRENT_TIER_BLOCK_COUNT }, () => currentTier),
    ...swingTiers,
  ];

  const blocks: DailySessionBlock[] = tiers.map((tier) => ({
    competencyId,
    tier,
    questionCount: QUESTIONS_PER_BLOCK,
  }));

  return { blocks };
}
