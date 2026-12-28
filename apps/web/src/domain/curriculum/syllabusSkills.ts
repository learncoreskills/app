import type { Language } from "@learncoreskills/preferences";

import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import type { SkillEnrichment } from "./skillEnrichment.js";
import { loadedSyllabus } from "./topics.js";

/**
 * The detailed syllabus (057): levels -> topics -> skills, read from the loaded
 * subject module's `syllabus` (contracts/syllabus-dataset.md). Only what the app renders today:
 * title, description and the non-gating label. Activity links are Phase 4 (T026+).
 */
type Localized = Record<Language, string>;

export type SkillLabel = "introduce-only" | "bridge" | "explore";

export interface SyllabusSkillView {
  /** `"G3-OP-1"`. */
  id: string;
  level: SkillsFrameworkTier;
  /** Lower-cased topic code (`"op"`), the topic URL slug. */
  topic: string;
  title: Localized;
  description: Localized;
  label?: SkillLabel;
  /** 058-adsense-compliance (FR-027): original parent-facing text, per language it exists in. */
  enrichment?: Partial<Record<Language, SkillEnrichment>>;
  /** Exercise keys of the skill's built activities (prerender routes only; the activity list itself is Phase 4). */
  builtExerciseKeys: string[];
  /** Every activity link, built and planned, in dataset order. */
  activities: SkillActivityLink[];
}

/** One activity link of a skill (057 Phase 4): built (playable) or planned (idea only). */
export interface SkillActivityLink {
  slug: string;
  role: "primary" | "reuse";
  status: "built" | "planned";
  exerciseKey?: string;
  decision?: "KEEP" | "TWEAK" | "REDESIGN";
  /** 057 T038: the activity's original app grade (`g1`…`g6`), metadata only — placement follows the skill's level. */
  regrade?: string;
  idea?: Localized;
}

export interface SyllabusLevelView {
  id: SkillsFrameworkTier;
  intro: Localized;
}

interface FullSyllabus {
  levels?: { id: string; intro: Localized }[];
  skills: {
    id: string;
    level: string;
    topic: string;
    title: Localized;
    description: Localized;
    label?: SkillLabel;
    enrichment?: Partial<Record<Language, SkillEnrichment>>;
    activities?: SkillActivityLink[];
  }[];
}

interface SkillIndex {
  byLevel: Map<string, SyllabusSkillView[]>;
  bySlugId: Map<string, SyllabusSkillView>;
  primaryBySlug: Map<string, SyllabusSkillView>;
}

const cache = new WeakMap<object, SkillIndex>();

/** Every function here is about mathematics unless a subject is named. */
function index(subjectId?: string): SkillIndex | undefined {
  const source = loadedSyllabus(subjectId);
  if (source === undefined) return undefined;
  const seen = cache.get(source);
  if (seen !== undefined) return seen;
  const byLevel = new Map<string, SyllabusSkillView[]>();
  const bySlugId = new Map<string, SyllabusSkillView>();
  const primaryBySlug = new Map<string, SyllabusSkillView>();
  for (const skill of (source as unknown as FullSyllabus).skills) {
    const view: SyllabusSkillView = {
      id: skill.id,
      level: skill.level as SkillsFrameworkTier,
      topic: skill.topic.toLowerCase(),
      title: skill.title,
      description: skill.description,
      ...(skill.label !== undefined ? { label: skill.label } : {}),
      ...(skill.enrichment !== undefined ? { enrichment: skill.enrichment } : {}),
      activities: skill.activities ?? [],
      builtExerciseKeys: (skill.activities ?? []).flatMap((a) => (a.status === "built" && a.exerciseKey !== undefined ? [a.exerciseKey] : [])),
    };
    const list = byLevel.get(skill.level) ?? [];
    list.push(view);
    byLevel.set(skill.level, list);
    bySlugId.set(skill.id.toLowerCase(), view);
    for (const link of view.activities) if (link.role === "primary") primaryBySlug.set(link.slug, view);
  }
  const built = { byLevel, bySlugId, primaryBySlug };
  cache.set(source, built);
  return built;
}

/** True once the loaded subject carries the detailed syllabus (older published subjects do not). */
export function hasDetailedSyllabus(subjectId?: string): boolean {
  return index(subjectId) !== undefined;
}

/** The skills of one level in dataset order (topic, then order); empty when not loaded. */
export function syllabusSkillsForTier(tier: SkillsFrameworkTier, subjectId?: string): SyllabusSkillView[] {
  return index(subjectId)?.byLevel.get(tier) ?? [];
}

/** Every skill that lists `exerciseKey` as a built activity, in dataset order. */
export function skillsBackedBy(exerciseKey: string): SyllabusSkillView[] {
  const found = index();
  if (found === undefined) return [];
  return [...found.bySlugId.values()].filter((skill) => skill.builtExerciseKeys.includes(exerciseKey));
}

export function syllabusSkillById(skillId: string): SyllabusSkillView | undefined {
  return index()?.bySlugId.get(skillId.toLowerCase());
}

/** The level's one-sentence introduction, in `lang`; undefined when not loaded. */
export function syllabusLevelIntro(tier: SkillsFrameworkTier, lang: Language): string | undefined {
  const levels = (loadedSyllabus() as unknown as FullSyllabus | undefined)?.levels;
  return levels?.find((level) => level.id === tier)?.intro[lang];
}

/** The skill that is the primary home of an activity slug (057 FR-006); undefined when none. */
export function primarySkillForActivity(slug: string, subjectId?: string): SyllabusSkillView | undefined {
  return index(subjectId)?.primaryBySlug.get(slug);
}
