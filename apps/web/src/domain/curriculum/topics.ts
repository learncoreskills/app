import type { Language } from "@learncoreskills/preferences";

import { FIRST_SUBJECT_ID } from "../session/subjectDirectory.js";
import { getLoadedSubjectModule } from "../session/subjectLoader.js";
import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";

/**
 * A subject's topics (mathematics unless a subject is named): the grade-independent groupings of the detailed
 * syllabus (057), 16 in mathematics, read from the loaded subject module's `syllabus.topics`. The topic id is the lower-cased topic code
 * (`"op"`, `"fr"`...), used as the URL slug (`/:lang/mathematics/:grade/:topic[/activity]`) and as
 * the Syllabus/Activity tab filter. Empty until the subject's module has loaded (or, at build
 * time, until the prerender script hands the dataset over).
 */
export interface MathTopic {
  id: string;
  /** The syllabus topic code (`"OP"`). */
  code: string;
  group: string;
  label: Record<Language, string>;
  /** One kid-friendly sentence shown on the topic card and the topic page. */
  description: Record<Language, string>;
}

type Localized = Record<Language, string>;

/** The slice of the subject module's `syllabus` this file reads (contracts/syllabus-dataset.md). */
export interface SyllabusData {
  topics: { code: string; group: string; name: Localized; description: Localized }[];
  skills: { id: string; level: string; topic: string; referenceRows: string[] }[];
}

/** Build-time override: the prerender script has no browser subject loader, so it hands over the
 *  deployed module's syllabus here (content/prerenderMathExercises.ts). Unused at runtime. */
let prerenderSyllabus: SyllabusData | undefined;

export function setPrerenderSyllabus(syllabus: SyllabusData | undefined): void {
  prerenderSyllabus = syllabus;
}

export function loadedSyllabus(subjectId = FIRST_SUBJECT_ID): SyllabusData | undefined {
  if (prerenderSyllabus !== undefined && subjectId === FIRST_SUBJECT_ID) return prerenderSyllabus;
  return getLoadedSubjectModule(subjectId)?.syllabus as SyllabusData | undefined;
}

interface TopicIndex {
  topics: MathTopic[];
  topicBySkillId: Map<string, string>;
  topicByReferenceRow: Map<string, string>;
  topicIdsByLevel: Map<string, string[]>;
}

const EMPTY_INDEX: TopicIndex = { topics: [], topicBySkillId: new Map(), topicByReferenceRow: new Map(), topicIdsByLevel: new Map() };

const cache = new WeakMap<SyllabusData, TopicIndex>();

function topicIndex(subjectId?: string): TopicIndex {
  const source = loadedSyllabus(subjectId);
  if (source === undefined) return EMPTY_INDEX;
  const seen = cache.get(source);
  if (seen !== undefined) return seen;
  const topics: MathTopic[] = source.topics.map((topic) => ({
    id: topic.code.toLowerCase(),
    code: topic.code,
    group: topic.group,
    label: topic.name,
    description: topic.description,
  }));
  const topicBySkillId = new Map<string, string>();
  const topicByReferenceRow = new Map<string, string>();
  const present = new Map<string, Set<string>>();
  for (const skill of source.skills) {
    const topicId = skill.topic.toLowerCase();
    topicBySkillId.set(skill.id, topicId);
    for (const row of skill.referenceRows) if (!topicByReferenceRow.has(row)) topicByReferenceRow.set(row, topicId);
    const set = present.get(skill.level) ?? new Set<string>();
    set.add(topicId);
    present.set(skill.level, set);
  }
  const topicIdsByLevel = new Map<string, string[]>();
  for (const [level, set] of present) topicIdsByLevel.set(level, topics.filter((t) => set.has(t.id)).map((t) => t.id));
  const index = { topics, topicBySkillId, topicByReferenceRow, topicIdsByLevel };
  cache.set(source, index);
  return index;
}

/** The topics of the loaded syllabus, in dataset order; empty before the module has loaded. */
export function mathTopics(subjectId?: string): MathTopic[] {
  return topicIndex(subjectId).topics;
}

export function isMathTopicId(id: string | undefined): id is string {
  return id !== undefined && topicIndex().topics.some((topic) => topic.id === id);
}

export function mathTopicLabel(id: string, lang: Language, subjectId?: string): string {
  return topicIndex(subjectId).topics.find((topic) => topic.id === id)?.label[lang] ?? id;
}

export function mathTopicDescription(id: string, lang: Language): string {
  return topicIndex().topics.find((topic) => topic.id === id)?.description[lang] ?? "";
}

/** `"G3-OP-1"` -> `"op"`; undefined for an unknown skill id. */
export function mathTopicIdForSkill(skillId: string): string | undefined {
  return topicIndex().topicBySkillId.get(skillId);
}


type ReferenceIdsByTier = Partial<Record<SkillsFrameworkTier, string[]>>;

/** Build-time override for the legacy per-bullet reference ids (index-aligned with
 *  `skillsFrameworkSkillsByDomain.mathematics[tier]`); see `setPrerenderSyllabus`. Unused at runtime. */
let prerenderReferenceIds: ReferenceIdsByTier = {};

export function setPrerenderSkillReferenceIds(ids: ReferenceIdsByTier): void {
  prerenderReferenceIds = ids;
}

/** The reference-row id of each Mathematics syllabus bullet at `tier`, index-aligned with
 *  `skillsFrameworkSkillsByDomain.mathematics[tier]`. Empty until the mathematics module has
 *  loaded (or when the loaded module predates `skillReferenceIds`). */
export function mathReferenceIds(tier: SkillsFrameworkTier): string[] {
  return prerenderReferenceIds[tier] ?? getLoadedSubjectModule(FIRST_SUBJECT_ID)?.skillReferenceIds?.[tier] ?? [];
}

/** The topic of the bullet at `index` in `tier`'s Mathematics list (legacy bullet adapter: the
 *  bullet's reference row is resolved to the syllabus skill that covers it). */
export function mathTopicIdForBullet(tier: SkillsFrameworkTier, index: number): string | undefined {
  const referenceId = mathReferenceIds(tier)[index];
  return referenceId === undefined ? undefined : topicIndex().topicByReferenceRow.get(referenceId);
}

/** Topics that have at least one skill at `tier`, in syllabus topic order (empty topics omitted). */
export function mathTopicIdsForTier(tier: SkillsFrameworkTier): string[] {
  return topicIndex().topicIdsByLevel.get(tier) ?? [];
}
