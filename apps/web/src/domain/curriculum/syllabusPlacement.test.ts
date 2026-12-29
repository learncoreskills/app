import { describe, expect, it } from "vitest";

import { buildMathematicsSyllabusGrade } from "./syllabus.js";
import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { syllabusSkillsForTier, type SyllabusSkillView } from "./syllabusSkills.js";

// 057 T039: an activity keeps its original app grade (`regrade`) as metadata only. It must be
// listed under the level of the skill that owns it, and not under the original grade's level,
// unless that level explicitly reuses it (role "reuse").

const TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];
const noop = (): void => {};

interface Placed {
  skill: SyllabusSkillView;
  exerciseKey: string;
  regrade: string;
}

function regradedLinks(): Placed[] {
  return TIERS.flatMap((tier) =>
    syllabusSkillsForTier(tier).flatMap((skill) =>
      skill.activities.flatMap((link) =>
        link.status === "built" && link.exerciseKey !== undefined && link.regrade !== undefined
          ? [{ skill, exerciseKey: link.exerciseKey, regrade: link.regrade }]
          : [],
      ),
    ),
  );
}

function hostedAt(tier: SkillsFrameworkTier, exerciseKey: string): boolean {
  return syllabusSkillsForTier(tier).some((s) => s.activities.some((link) => link.exerciseKey === exerciseKey));
}

// "g2" -> "G2"; the original grade is a level tier in the same syllabus.
function tierOfRegrade(regrade: string): SkillsFrameworkTier {
  return regrade.toUpperCase() as SkillsFrameworkTier;
}

describe("activity placement follows the skill's level (057 T039)", () => {
  it("the syllabus carries regraded activities to test", () => {
    expect(regradedLinks().length).toBeGreaterThan(0);
  });

  it("each regraded activity is built under the level of its owning skill", () => {
    for (const { skill, exerciseKey } of regradedLinks()) {
      expect(syllabusSkillsForTier(skill.level).some((s) => s.id === skill.id && s.builtExerciseKeys.includes(exerciseKey))).toBe(true);
    }
  });

  it("a regraded activity is listed at its original grade's level only where that level hosts it", () => {
    // The original grade is metadata: any listing at that level must come from a link there
    // (its own primary or an explicit reuse), never from the regrade value.
    for (const { skill, exerciseKey, regrade } of regradedLinks()) {
      const originalTier = tierOfRegrade(regrade);
      if (originalTier === skill.level) continue;
      const hostedAtOriginal = hostedAt(originalTier, exerciseKey);
      const listedAtOriginal = syllabusSkillsForTier(originalTier).some((s) => s.builtExerciseKeys.includes(exerciseKey));
      expect(listedAtOriginal, `${skill.id} (${exerciseKey}) at ${originalTier}`).toBe(hostedAtOriginal);
    }
  });

  it("the rendered rows of the original grade's level show the activity only where that level hosts it", () => {
    for (const { skill, exerciseKey, regrade } of regradedLinks()) {
      const ownRow = buildMathematicsSyllabusGrade([], [], skill.level, noop).rows.find((row) => row.skillId === skill.id);
      expect(ownRow, `${skill.id} row at ${skill.level}`).toBeDefined();
      const originalTier = tierOfRegrade(regrade);
      if (originalTier === skill.level) continue;
      const shownAtOriginal = buildMathematicsSyllabusGrade([], [], originalTier, noop).rows.some((row) =>
        row.activities.some((a) => a.key === exerciseKey),
      );
      expect(shownAtOriginal, `${exerciseKey} at ${originalTier}`).toBe(hostedAt(originalTier, exerciseKey));
    }
  });
});
