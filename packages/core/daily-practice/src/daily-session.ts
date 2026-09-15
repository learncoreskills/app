import type { CompetencyMastery } from "@learncoreskills/mastery-engine";

import type { DailySession, DailySessionBlock, GenerateDailySessionOptions } from "./types.js";

const CURRENT_GRADE_BLOCK_COUNT = 3;
const QUESTIONS_PER_BLOCK = 10;

/**
 * The lowest grade that isn't yet mastered, or the highest grade if every grade is mastered.
 * `mastery.grades` is assumed to have one entry per 1..gradeCount (per 003-mastery-engine's contract).
 */
function deriveCurrentGrade(mastery: CompetencyMastery): number {
  const index = mastery.grades.findIndex((gradeMastery) => !gradeMastery.mastered);
  return index === -1 ? mastery.grades.length : index + 1;
}

/** Redirects a swing-block target that falls outside 1..gradeCount back onto a valid grade. */
function clampSwingTarget(target: number, gradeCount: number, currentGrade: number): number {
  if (target < 1) {
    return currentGrade;
  }
  if (target > gradeCount) {
    return currentGrade - 1;
  }
  return target;
}

/**
 * Picks the grade for each of the 2 "swing" blocks, based on the current grade's own mastery:
 *   - not-started (< 5 attempts)          -> both blocks at the previous grade
 *   - attempted, not mastered (< 90%)     -> 1 block next grade, 1 block previous grade
 *   - mastered (>= 90%)                   -> both blocks at the next grade
 * Targets outside 1..gradeCount are redirected per clampSwingTarget.
 */
function selectSwingTiers(mastery: CompetencyMastery, currentGrade: number): [number, number] {
  const gradeCount = mastery.grades.length;
  const currentMastery = mastery.grades[currentGrade - 1];
  if (currentMastery === undefined) {
    throw new Error(`generateDailySession: no GradeMastery found for grade ${currentGrade}`);
  }

  const nextTarget = currentGrade + 1;
  const previousTarget = currentGrade - 1;

  let targets: [number, number];
  if (currentMastery.percentage === "not-started") {
    targets = [previousTarget, previousTarget];
  } else if (currentMastery.mastered) {
    targets = [nextTarget, nextTarget];
  } else {
    targets = [nextTarget, previousTarget];
  }

  return [
    clampSwingTarget(targets[0], gradeCount, currentGrade),
    clampSwingTarget(targets[1], gradeCount, currentGrade),
  ];
}

/**
 * Generates one child's daily practice plan for a single competency: 5 fixed 10-question blocks
 * (50 questions total). 3 blocks are always at the current grade — `options.forcedGrade` if
 * supplied, otherwise the lowest grade in `mastery.grades` that isn't yet mastered (capped at the
 * highest grade if all are mastered). The other 2 ("swing") blocks are chosen from the current
 * grade's own mastery via selectSwingTiers. Pure: the same (competencyId, mastery, options) always
 * yields the same DailySession.
 */
export function generateDailySession(
  competencyId: string,
  mastery: CompetencyMastery,
  options?: GenerateDailySessionOptions,
): DailySession {
  const gradeCount = mastery.grades.length;
  if (gradeCount === 0) {
    throw new Error("generateDailySession: mastery.grades must not be empty");
  }

  const forcedGrade = options?.forcedGrade;
  if (
    forcedGrade !== undefined &&
    (!Number.isInteger(forcedGrade) || forcedGrade < 1 || forcedGrade > gradeCount)
  ) {
    throw new Error(
      `generateDailySession: forcedGrade ${String(forcedGrade)} is out of range 1..${gradeCount}`,
    );
  }

  const currentGrade = forcedGrade ?? deriveCurrentGrade(mastery);
  const swingGrades = selectSwingTiers(mastery, currentGrade);

  const grades: number[] = [
    ...Array.from({ length: CURRENT_GRADE_BLOCK_COUNT }, () => currentGrade),
    ...swingGrades,
  ];

  const blocks: DailySessionBlock[] = grades.map((grade) => ({
    competencyId,
    grade,
    questionCount: QUESTIONS_PER_BLOCK,
  }));

  return { blocks };
}
