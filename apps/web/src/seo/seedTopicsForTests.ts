import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { setPrerenderSkillReferenceIds } from "../domain/curriculum/topics.js";

const TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

/** Test helper: gives every Mathematics bullet a reference id in the Numbers strand, so route-building
 *  tests (which run without the deployed mathematics module) get topic-nested Mathematics paths.
 *  Undo with `setPrerenderSkillReferenceIds({})` (or `resetMathExercisesForTests()`). */
export function seedMathTopicReferenceIds(): void {
  const ids: Partial<Record<SkillsFrameworkTier, string[]>> = {};
  for (const tier of TIERS) {
    ids[tier] = (skillsFrameworkSkillsByDomain["mathematics"]?.[tier] ?? []).map((_, index) => `${tier}.NUM.${index + 1}`);
  }
  setPrerenderSkillReferenceIds(ids);
}
