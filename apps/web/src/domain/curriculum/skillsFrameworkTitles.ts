/**
 * Short row titles for the Mathematics syllabus, read live from the loaded mathematics subject
 * module's `skillsTitles` (index-aligned with its `skillsReference`). A row's title is the heading;
 * the framework bullet itself is the description shown under it.
 */
import type { Language } from "@learncoreskills/preferences";

import { getLoadedSubjectModule } from "../session/subjectLoader.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";

interface MathSubjectModuleShape {
  skillsTitles?: {
    en: Partial<Record<SkillsFrameworkTier, string[]>>;
    fr: Partial<Record<SkillsFrameworkTier, string[]>>;
  };
}

/**
 * The title for the Mathematics bullet whose English text is `englishLabel`, or `undefined` when the
 * loaded module carries no titles (older module) or none for that bullet — callers then render the
 * bullet alone, as before.
 */
export function mathTitleForBullet(
  englishLabel: string,
  tier: SkillsFrameworkTier,
  lang: Language,
): string | undefined {
  const index = skillsFrameworkSkillsByDomain["mathematics"]?.[tier]?.indexOf(englishLabel) ?? -1;
  if (index === -1) return undefined;
  const mod = getLoadedSubjectModule("math") as MathSubjectModuleShape | undefined;
  const titles = mod?.skillsTitles?.[lang === "fr" ? "fr" : "en"]?.[tier];
  return titles?.[index];
}
