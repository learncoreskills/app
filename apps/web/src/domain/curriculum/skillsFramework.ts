export interface SkillsFrameworkDomain {
  /** Stable key. "mathematics" is the one domain the whole-child radar ever computes a real value
   *  for (radar/wholeChildRadar.ts) — every other domain is a static, illustrative placeholder. */
  domainKey: string;
  /** Translation key (Constitution Principle VII), resolved by `resolveContent()`
   *  (i18n/contentStrings.ts, someimprovements.md #13). */
  nameKey: string;
  /** English fallback, used when `nameKey` has no translation entry yet. */
  label: string;
}

/**
 * The 20 top-level domains from `docs/product/PRIMARY-SKILLS-FRAMEWORK.md` (sections A-T), in
 * that document's order — the whole-child radar's axes (012-progression-radar-chart User Story
 * 3). Display-only: per the constitution's v1.5.0 illustrative-only exception, this list never
 * drives real computation, exercises, or a new `Subject`/`Competency` record for any domain other
 * than mathematics.
 */
/**
 * `label` is a short display form for the chart axis (long-form names collide/clip once 20 of
 * them share a circle) — the framework doc's full name for each domain is documented in the
 * comment beside it, for anyone updating this list against `PRIMARY-SKILLS-FRAMEWORK.md`.
 */
export const skillsFrameworkDomains: SkillsFrameworkDomain[] = [
  // A — Language & Literacy
  { domainKey: "language-literacy", nameKey: "skillsFramework.domain.language-literacy", label: "Language" },
  // B — Mathematics
  { domainKey: "mathematics", nameKey: "skillsFramework.domain.mathematics", label: "Mathematics" },
  // C — Science & the Natural World
  { domainKey: "science", nameKey: "skillsFramework.domain.science", label: "Science" },
  // D — Geography & the Planet
  { domainKey: "geography", nameKey: "skillsFramework.domain.geography", label: "Geography" },
  // E — History & a Sense of Time
  { domainKey: "history", nameKey: "skillsFramework.domain.history", label: "History" },
  // F — Civics, Society & Ethics
  { domainKey: "civics-ethics", nameKey: "skillsFramework.domain.civics-ethics", label: "Civics & Ethics" },
  // G — Money & Financial Literacy
  { domainKey: "money-financial-literacy", nameKey: "skillsFramework.domain.money-financial-literacy", label: "Money" },
  // H — Digital Literacy & Technology
  { domainKey: "digital-literacy", nameKey: "skillsFramework.domain.digital-literacy", label: "Digital Literacy" },
  // I — Physical Skills, Sport & the Body
  { domainKey: "physical-skills-sport", nameKey: "skillsFramework.domain.physical-skills-sport", label: "Physical Skills" },
  // J — Health, Safety & First Aid
  { domainKey: "health-safety-first-aid", nameKey: "skillsFramework.domain.health-safety-first-aid", label: "Health & Safety" },
  // K — Music
  { domainKey: "music", nameKey: "skillsFramework.domain.music", label: "Music" },
  // L — Visual Arts & Making Things
  { domainKey: "visual-arts", nameKey: "skillsFramework.domain.visual-arts", label: "Visual Arts" },
  // M — Dance, Drama & Performance
  { domainKey: "dance-drama-performance", nameKey: "skillsFramework.domain.dance-drama-performance", label: "Dance & Drama" },
  // N — Practical Life & Household Skills
  { domainKey: "practical-life", nameKey: "skillsFramework.domain.practical-life", label: "Practical Life" },
  // O — Outdoors, Nature & Orientation
  { domainKey: "outdoors-nature", nameKey: "skillsFramework.domain.outdoors-nature", label: "Outdoors & Nature" },
  // P — Social & Emotional Skills
  { domainKey: "social-emotional", nameKey: "skillsFramework.domain.social-emotional", label: "Social & Emotional" },
  // Q — Learning How to Learn
  { domainKey: "learning-how-to-learn", nameKey: "skillsFramework.domain.learning-how-to-learn", label: "Learning Skills" },
  // R — A Second Language
  { domainKey: "second-language", nameKey: "skillsFramework.domain.second-language", label: "2nd Language" },
  // S — Games, Logic & Strategy
  { domainKey: "games-logic-strategy", nameKey: "skillsFramework.domain.games-logic-strategy", label: "Games & Logic" },
  // T — General Knowledge & Cultural Literacy
  { domainKey: "general-knowledge", nameKey: "skillsFramework.domain.general-knowledge", label: "General Knowledge" },
];
