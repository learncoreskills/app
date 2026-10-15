import type { Language } from "@learncoreskills/preferences";
import type { Competency, Subject } from "@learncoreskills/competency-model";
import { computeActivityScore, type ActivityScore } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { allSubjects, subjectLabels } from "./curriculum.js";
import { activityWeight, exercises, type ExerciseDefinition } from "../session/exerciseRegistry.js";
import { activityDescription, resolveContent } from "../../i18n/contentStrings.js";
import { skillsFrameworkDomains, type SkillsFrameworkDomain } from "./skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { skillsFrameworkSkillsByDomainFr } from "./skillsFrameworkSkills.fr.js";

/**
 * What `/subjects/:id` resolves `subjectId` to (025-subject-syllabus-pages FR-001): a real,
 * mastery-tracked `Subject` (today, only Mathematics) takes precedence over a reference-only
 * `skillsFrameworkDomains` entry, keeping the two data sources — and the constitution's
 * illustrative-only exception for non-Mathematics domains — distinct in code rather than blurred
 * together (research.md §2).
 */
export type SubjectPageSource =
  | { kind: "tracked"; subject: Subject }
  | { kind: "reference"; domain: SkillsFrameworkDomain }
  | { kind: "not-found" };

export function resolveSubjectPage(subjectId: string): SubjectPageSource {
  const subject = allSubjects.find((s) => s.id === subjectId);
  if (subject !== undefined) return { kind: "tracked", subject };

  const domain = skillsFrameworkDomains.find((d) => d.domainKey === subjectId);
  if (domain !== undefined) return { kind: "reference", domain };

  return { kind: "not-found" };
}

/**
 * Single label source for both `SubjectsList.tsx` and `AppNav.tsx`'s `useCurrentPage()`
 * (research.md §1): the real `subjectLabels` map first, falling back to
 * `skillsFrameworkDomains` for the 19 non-Mathematics domains it doesn't cover.
 * someimprovements.md #13: resolves through `resolveContent()` against
 * `subject.<id>.name`/`skillsFramework.domain.<id>` so the label is actually translated instead
 * of always being the hardcoded English `subjectLabels`/`domain.label` fallback — `lang` decides
 * which language comes back (defaults to "en" so every existing English-only call site, and
 * every non-UI caller like tests, keeps working unchanged).
 */
export function subjectLabelFor(subjectId: string, lang: Language = "en"): string {
  const englishLabel =
    subjectLabels[subjectId] ??
    skillsFrameworkDomains.find((d) => d.domainKey === subjectId)?.label ??
    subjectId;
  const key =
    subjectId === "mathematics"
      ? "subject.mathematics.name"
      : `skillsFramework.domain.${subjectId}`;
  return resolveContent(key, lang, englishLabel);
}

/**
 * someimprovements.md #13: translates one framework bullet's English text (a `SyllabusRow.label`
 * value, always sourced from `skillsFrameworkSkillsByDomain`) to French, by finding it in the
 * English array for `domainKey` and reading the same index from the parallel
 * `skillsFrameworkSkillsByDomainFr` array — the two are the same shape/order by construction
 * (skillsFrameworkSkills.fr.ts is a hand-translated 1:1 copy of skillsFrameworkSkills.ts).
 * Returns the English text unchanged for `lang === "en"`, or when no French entry is found yet
 * (graceful fallback, same contract as `resolveContent`). Exported for `SyllabusView.tsx`/
 * `SubjectPracticePage.tsx`, which have `lang` in scope but only ever see the already-built
 * `SyllabusRow[]`/`SyllabusRowActivity[]`, not the domainKey+tier `buildMathematicsSyllabusGrade`/
 * `buildReferenceSyllabusGrade` computed them from.
 */
export function translateFrameworkBullet(
  englishLabel: string,
  domainKey: string,
  tier: SkillsFrameworkTier,
  lang: Language,
): string {
  if (lang !== "fr") return englishLabel;
  const index = skillsFrameworkSkillsByDomain[domainKey]?.[tier]?.indexOf(englishLabel) ?? -1;
  if (index === -1) return englishLabel;
  return skillsFrameworkSkillsByDomainFr[domainKey]?.[tier]?.[index] ?? englishLabel;
}

/**
 * someimprovements.md (#8): a URL-safe, human-readable slug for one syllabus row's label — used as
 * both the row's `id` (for reference rows, which otherwise have no id at all beyond a synthetic
 * numeric index) and the last path segment of that row's crawlable URL
 * (`/subjects/:id/:slug.html`, seo/routes.ts). Lowercased, accents stripped (French labels),
 * non-alphanumeric runs collapsed to a single hyphen, no leading/trailing hyphen. Not guaranteed
 * globally unique on its own — callers combining several rows into one path space (routes.ts)
 * dedupe by appending a counter to a repeat.
 */
export function slugify(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Slugifies `label`, then disambiguates against every slug already taken in this grade
 * (`takenSlugs`, mutated as each row is assigned one) by appending `-2`, `-3`, etc. — two
 * framework bullets in the same subject/grade rendering the same label is possible in principle
 * (e.g. a domain repeating a phrase across tiers is fine since tiers are separate spaces, but two
 * rows in the *same* tier are not), and every row must resolve to its own URL.
 */
export function uniqueSlugFor(label: string, takenSlugs: Set<string>): string {
  const base = slugify(label) || "item";
  let candidate = base;
  let suffix = 2;
  while (takenSlugs.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  takenSlugs.add(candidate);
  return candidate;
}

export interface SyllabusRowActivity {
  key: string;
  icon: string;
  label: string;
  onSelect: () => void;
  /** The backing row's own status+score (048-syllabus-progress-score, US2) — set by
   *  `activitiesForRow`'s `rowStatus` argument so the Activities tab can render the identical
   *  status/score the Syllabus tab shows for the same competency, without recomputing anything.
   *  Undefined for a "Reference" row's activities (kept unset, matching `SyllabusRow.score`'s own
   *  tracked-vs-reference split). */
  statusLabel?: SyllabusRow["statusLabel"];
  statusIcon?: SyllabusRow["statusIcon"];
  score?: { correct: number; total: number; percentage?: number };
  /** Relative weight among the row's activities in the skill score (054); default 1. */
  weight?: number;
  /** One-sentence description shown under the name on the Activities tab, when written. */
  description?: string;
  /** Detailed syllabus (057): set when the skill only reuses this activity; the primary skill's title. */
  alsoIn?: string;
  /** Detailed syllabus (057): sweep decision, shown as a tag only for TWEAK / REDESIGN. */
  decision?: "TWEAK" | "REDESIGN";
}

/** A planned activity of a detailed-syllabus skill: greyed, inert, with its idea in the current language. */
export interface SyllabusPlannedActivity {
  slug: string;
  idea: string;
}

export interface SyllabusRow {
  id: string;
  /** Short heading (Mathematics only); when set, `label` is the description shown under it. */
  title?: string;
  /** Mathematics topic id (topics.ts) this row belongs to; absent for other subjects, or before
   *  the mathematics module has loaded. */
  topic?: string;
  label: string;
  /** Detailed-syllabus skill id (`"G3-OP-1"`, 057); absent on legacy and reference rows. The row's
   *  `id` is then the skill's URL slug. */
  skillId?: string;
  /** Non-gating label of a syllabus skill: shown as a small marker, never part of any gate. */
  skillLabel?: "introduce-only" | "bridge" | "explore";
  statusLabel: "Passed" | "Not yet" | "Reference";
  statusIcon: "✓" | "○" | null;
  /** The score fraction shown next to `statusLabel` (048-syllabus-progress-score). Present only
   *  for a tracked row with a `MasteryFraction` — `undefined` for a "Reference" row or a tracked
   *  row with no attempts considered yet, matching `statusLabel`/`statusIcon`'s existing
   *  tracked-vs-reference split. */
  score?: { correct: number; total: number; percentage?: number };
  activities: SyllabusRowActivity[];
  /** Planned (not yet playable) activities of a detailed-syllabus skill; absent on other rows. */
  plannedActivities?: SyllabusPlannedActivity[];
  /** 057 FR-011: a detailed-syllabus skill with no built activity ("no activities yet"). It never blocks
   *  anything, is never counted as failed, and is left out of the progress percentage's denominator. */
  noActivitiesYet?: true;
  allowRandom: boolean;
}

/**
 * someimprovements.md (#8): the URL segment for one row's syllabus page
 * (`/subjects/:id/:slug.html`). A reference row's `id` is already a bare slug
 * (`buildReferenceSyllabusGrade`/`buildMathematicsSyllabusGrade`'s unbacked branch). A tracked
 * Mathematics competency's `id` is a dotted path (`math.number-sense.skip-counting`) — its last
 * segment is already human-readable and unique within its own dotted namespace, so it's reused
 * as-is rather than re-slugifying the whole id (which would turn the dots into hyphens and lose
 * nothing, but the last segment alone is shorter and matches the id's own "what this skill is
 * called" convention).
 */
export function urlSlugForRow(row: Pick<SyllabusRow, "id">): string {
  return withoutPreschoolPrefix(row.id.includes(".") ? (row.id.split(".").pop() as string) : row.id);
}

/** The `/p/` grade segment already says "pre-school", so URL slugs drop the `preschool-` that the
 *  pre-school competency/exercise ids carry. Internal ids/keys (and stored progress) are untouched. */
function withoutPreschoolPrefix(slug: string): string {
  return slug.replace(/^preschool-/, "");
}

/** URL slug for an activity page (`/:grade/activity/:slug.html`): its exercise key minus the
 *  redundant `preschool-` prefix. */
export function activityUrlSlug(key: string): string {
  return withoutPreschoolPrefix(key);
}

/** The exercise key a URL slug refers to — accepts both the short slug and an older full-key URL.
 *  Falls back to the slug itself while the exercise registry hasn't loaded. */
export function activityKeyFromUrlSlug(slug: string): string {
  return exercises.find((e) => e.key === slug || activityUrlSlug(e.key) === slug)?.key ?? slug;
}

/** Grade tier <-> internal `Grade` mapping shared by `SubjectPracticePage.tsx` and `SyllabusView.tsx`. */
export const GRADE_TIER: Record<"P" | 1 | 2 | 3 | 4 | 5 | 6, SkillsFrameworkTier> = {
  P: "K",
  1: "G1",
  2: "G2",
  3: "G3",
  4: "G4",
  5: "G5",
  6: "G6",
};

/** Reverse of `GRADE_TIER` — 041-syllabus-grade-url-structure (T019): a grade-scoped deep-link
 *  URL's `:grade` param is a `SkillsFrameworkTier` string (the same vocabulary `routes.ts` emits,
 *  research.md Decision 2); `SubjectPracticePage` needs the internal `Grade` value back from it
 *  to read `grade` from the URL directly instead of inferring it via `findGradeForItemSlug`. */
export const GRADE_FROM_TIER: Record<SkillsFrameworkTier, "P" | 1 | 2 | 3 | 4 | 5 | 6> = {
  K: "P",
  G1: 1,
  G2: 2,
  G3: 3,
  G4: 4,
  G5: 5,
  G6: 6,
};

/** URL-facing casing for a grade tier segment: lowercase, for consistency with every other path
 *  segment (subjectId, "syllabus"/"activity", slugs — none of which are ever uppercase). The
 *  internal `SkillsFrameworkTier` vocabulary itself stays uppercase everywhere else
 *  (skillsFrameworkSkillsByDomain keys, tier labels, `GRADE_TIER`/`GRADE_FROM_TIER` above) — only
 *  routes.ts (building a path) and the client's own Link/navigate targets go through this. */
export function tierUrlSegment(tier: SkillsFrameworkTier): string {
  return tier.toLowerCase();
}

/** Reverse of `tierUrlSegment` — recovers the internal uppercase tier from a URL's `:grade`
 *  segment, case-insensitively (so an already-indexed uppercase URL, if one was ever crawled,
 *  still resolves instead of silently falling through to the default grade). */
export function tierFromUrlSegment(segment: string): SkillsFrameworkTier {
  return segment.toUpperCase() as SkillsFrameworkTier;
}

/**
 * Every activity already configured to match `rowId` (same `exercises.some(e =>
 * e.competencies…)`-style lookup Mathematics's syllabus already uses) — reused verbatim for
 * reference rows so a future activity referencing a reference-item id is picked up automatically,
 * rather than being hardcoded to always return `[]` (spec Edge Cases).
 */
export function activitiesForRow(
  rowId: string,
  onSelect: (exercise: ExerciseDefinition) => void,
  lang: Language = "en",
  rowStatus?: Pick<SyllabusRow, "statusLabel" | "statusIcon" | "score">,
  scoring?: { signals: MasterySignal[]; competency: Competency },
): SyllabusRowActivity[] {
  const rowExercises = exercises.filter((exercise) => exercise.competencies.some((c) => c.id === rowId));
  // Answers recorded before 054 carry no activityKey: they belong to the first registered activity.
  const defaultKey = rowExercises[0]?.key;
  return rowExercises
    .map((exercise) => {
      const englishLabel = exercise.competencyLabels?.[rowId] ?? exercise.label;
      const key =
        exercise.competencyLabels?.[rowId] !== undefined
          ? `exercise.${exercise.key}.competency.${rowId}`
          : `exercise.${exercise.key}.label`;
      return {
        key: exercise.key,
        icon: exercise.icon,
        label: resolveContent(key, lang, englishLabel),
        onSelect: () => onSelect(exercise),
        weight: activityWeight(exercise),
        ...optionalDescription(activityDescription(exercise.key, lang)),
        ...ownStatus(exercise.key, rowStatus, scoring, exercise.key === defaultKey),
      };
    });
}

/** The tracked competency an exercise's answers are scored against, plus whether the exercise is
 *  that competency's default activity (answers recorded before 054 carry no activityKey). */
function scoringTarget(
  exercise: ExerciseDefinition,
  competencies: Competency[],
): { competency: Competency; isDefaultActivity: boolean } | undefined {
  for (const ref of exercise.competencies) {
    const competency = competencies.find((c) => c.id === ref.id);
    if (competency === undefined) continue;
    const first = exercises.find((e) => e.competencies.some((c) => c.id === competency.id));
    return { competency, isDefaultActivity: first?.key === exercise.key };
  }
  return undefined;
}

/** Each built activity of a detailed-syllabus skill (057) with its own score and weight, for the skill score. */
export function activityScoresForSkill(
  exerciseKeys: string[],
  signals: MasterySignal[],
  competencies: Competency[],
): { score: ActivityScore | undefined; weight: number }[] {
  return exerciseKeys.flatMap((exerciseKey) => {
    const exercise = exercises.find((candidate) => candidate.key === exerciseKey);
    if (exercise === undefined) return [];
    const target = scoringTarget(exercise, competencies);
    const score = target === undefined
      ? undefined
      : computeActivityScore(signals, target.competency, exercise.key, { isDefaultActivity: target.isDefaultActivity });
    return [{ score, weight: activityWeight(exercise) }];
  });
}

/** Activities of a detailed-syllabus skill (057): the registered exercises behind its built links,
 *  in link order, each with its own status and score when scoring data is supplied. */
export function activitiesForSkill(
  exerciseKeys: string[],
  onSelect: (exercise: ExerciseDefinition) => void,
  lang: Language = "en",
  scoring?: { signals: MasterySignal[]; competencies: Competency[] },
): SyllabusRowActivity[] {
  return exerciseKeys.flatMap((exerciseKey) => {
    const exercise = exercises.find((candidate) => candidate.key === exerciseKey);
    if (exercise === undefined) return [];
    const target = scoring === undefined ? undefined : scoringTarget(exercise, scoring.competencies);
    const status = scoring !== undefined && target !== undefined
      ? ownStatus(exercise.key, undefined, { signals: scoring.signals, competency: target.competency }, target.isDefaultActivity)
      : {};
    return [{
      key: exercise.key,
      icon: exercise.icon,
      label: resolveContent(`exercise.${exercise.key}.label`, lang, exercise.label),
      onSelect: () => onSelect(exercise),
      weight: activityWeight(exercise),
      ...optionalDescription(activityDescription(exercise.key, lang)),
      ...status,
    }];
  });
}

function optionalDescription(description: string | undefined): { description?: string } {
  return description !== undefined ? { description } : {};
}

/** Each activity of a tracked row with its own score and weight, for the weighted skill score (054). */
export function activityScoresForRow(
  rowId: string,
  signals: MasterySignal[],
  competency: Competency,
): { score: ActivityScore | undefined; weight: number }[] {
  const rowExercises = exercises.filter((exercise) => exercise.competencies.some((c) => c.id === rowId));
  return rowExercises.map((exercise, index) => ({
    score: computeActivityScore(signals, competency, exercise.key, { isDefaultActivity: index === 0 }),
    weight: activityWeight(exercise),
  }));
}

/** An activity's own status+score (054-per-activity-scores) when scoring data is supplied; otherwise
 *  the row's, as before. An unplayed activity shows "Not yet" with no score (never "0/0"). */
function ownStatus(
  activityKey: string,
  rowStatus: Pick<SyllabusRow, "statusLabel" | "statusIcon" | "score"> | undefined,
  scoring: { signals: MasterySignal[]; competency: Competency } | undefined,
  isDefaultActivity: boolean,
): Pick<SyllabusRowActivity, "statusLabel" | "statusIcon" | "score"> {
  if (scoring !== undefined) {
    const own = computeActivityScore(scoring.signals, scoring.competency, activityKey, { isDefaultActivity });
    const passed = own?.status === "passed";
    return {
      statusLabel: passed ? "Passed" : "Not yet",
      statusIcon: passed ? "✓" : "○",
      ...(own !== undefined ? { score: { correct: own.correct, total: own.total, percentage: own.percentage } } : {}),
    };
  }
  if (rowStatus === undefined) return {};
  return {
    statusLabel: rowStatus.statusLabel,
    statusIcon: rowStatus.statusIcon,
    ...(rowStatus.score !== undefined ? { score: rowStatus.score } : {}),
  };
}

/**
 * Builds the static, always-"Coming soon"-today syllabus rows for one non-Mathematics
 * domain/tier, sourced verbatim from `skillsFrameworkSkillsByDomain` (FR-003, FR-004, FR-014) —
 * the same array the parent page's reference used to render, so counts and wording match by
 * construction. No exercise references a non-Mathematics id today, so `activities` is always `[]`,
 * but the lookup itself isn't hardcoded to assume that (spec Edge Cases).
 */
export function buildReferenceSyllabusGrade(
  domainKey: string,
  tier: SkillsFrameworkTier,
  lang: Language = "en",
): SyllabusRow[] {
  const skills = skillsFrameworkSkillsByDomain[domainKey]?.[tier] ?? [];
  const takenSlugs = new Set<string>();
  return skills.map((label) => {
    // someimprovements.md (#8): id is now a human-readable slug (e.g. "count-to-1000"), not a
    // numeric index — never persisted anywhere, so safe to change; also doubles as this row's URL.
    // Slugged from the English label even when `lang` is "fr" — the URL itself stays
    // language-invariant (someimprovements.md #13/contracts/language-routing.contract.md §2), only
    // the *displayed* `label` below is translated.
    const id = uniqueSlugFor(label, takenSlugs);
    const activities = activitiesForRow(id, () => {}, lang);
    return {
      id,
      label: translateFrameworkBullet(label, domainKey, tier, lang),
      statusLabel: "Reference",
      statusIcon: null,
      activities,
      allowRandom: activities.length > 1,
    };
  });
}
