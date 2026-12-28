import { exercises } from "../session/exerciseRegistry.js";
import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { skillUrlSlug, subjectActivityPath, subjectSectionPath, subjectSkillPath } from "./subjectPaths.js";
import { activityUrlSlug, tierFromUrlSegment } from "./subjectSyllabus.js";
import { syllabusSkillsForTier } from "./syllabusSkills.js";
import { isMathTopicId, mathTopicIdsForTier } from "./topics.js";

/**
 * 060 fluid navigation: every "where can I go from here" answer (up, level, topic, next step after
 * an activity) as pure functions of the URL position, so the breadcrumb, the phone ↑ button, the
 * context bar and the end screen cannot disagree. Paths carry no language prefix. Mathematics only.
 */
const SUBJECT = "mathematics";
const TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

export type PageView = "grade" | "topic" | "skill" | "activities" | "activity";

export interface PagePosition {
  grade: SkillsFrameworkTier;
  topic: string | null;
  skill: string | null;
  activity: string | null;
  view: PageView;
}

/** The slice of the curriculum navigation reads; injectable so tests need no loaded subject. */
export interface NavCurriculum {
  /** Topic ids that have at least one skill at `tier`, in syllabus order. */
  topicIdsForTier(tier: SkillsFrameworkTier): string[];
  /** Skills of `tier` in syllabus order, each with its URL slug, topic and built activity slugs. */
  skillsForTier(tier: SkillsFrameworkTier): { slug: string; topic: string; activitySlugs: string[] }[];
}

export const liveCurriculum: NavCurriculum = {
  topicIdsForTier: mathTopicIdsForTier,
  skillsForTier: (tier) =>
    syllabusSkillsForTier(tier).map((skill) => ({
      slug: skillUrlSlug(skill),
      topic: skill.topic,
      activitySlugs: skill.builtExerciseKeys
        .filter((key) => exercises.some((exercise) => exercise.key === key))
        .map(activityUrlSlug),
    })),
};

export interface ParentTarget {
  /** Path without language prefix; `"/"` is Home. */
  path: string;
  view: PageView | "home";
}

export type LevelTarget =
  | { disabled: false; grade: SkillsFrameworkTier; to: string }
  | { disabled: true; reason: "first-level" | "last-level" | "topic-missing" };

export interface NavContext {
  parent: ParentTarget;
  easierLevel: LevelTarget;
  harderLevel: LevelTarget;
  topicsAtLevel: { id: string; to: string; current: boolean }[];
  siblingSkills: { slug: string; to: string }[];
}

export type EndScreenActionKind =
  | "nextActivity"
  | "nextSkill"
  | "harderLevel"
  | "anotherTopic"
  | "playAgain"
  | "backToList";

export interface EndScreenAction {
  kind: EndScreenActionKind;
  to: string;
  icon: string;
  labelKey:
    | "endScreen.nextActivity"
    | "endScreen.nextSkill"
    | "endScreen.harderLevel"
    | "endScreen.anotherTopic"
    | "endScreen.playAgain"
    | "endScreen.backToList"
    | "sea.end.next"
    | "sea.end.again";
}

/** Reads a language-less Mathematics path (`/mathematics/g1/ns/zero/activities/x`) into a position.
 *  Undefined when it is not a Mathematics grade-or-deeper page. Unknown topic ids stop the walk at
 *  the grade page (the same rule the breadcrumb uses). */
export function positionFromPath(path: string, isTopic: (id: string) => boolean = isMathTopicId): PagePosition | undefined {
  const [subject, gradeSegment, topicSegment, ...rest] = path.split("/").filter((segment) => segment !== "");
  if (subject !== SUBJECT || gradeSegment === undefined) return undefined;
  const grade = tierFromUrlSegment(gradeSegment);
  if (!TIERS.includes(grade)) return undefined;
  const base = { grade, topic: null, skill: null, activity: null };
  if (topicSegment === undefined || !isTopic(topicSegment)) return { ...base, view: "grade" };
  if (rest[0] === undefined) return { ...base, topic: topicSegment, view: "topic" };
  if (rest[0] === "activities") return { ...base, topic: topicSegment, view: "activities" };
  if (rest[1] !== "activities") return { ...base, topic: topicSegment, skill: rest[0], view: "skill" };
  if (rest[2] === undefined) return { ...base, topic: topicSegment, skill: rest[0], view: "activities" };
  return { ...base, topic: topicSegment, skill: rest[0], activity: rest[2], view: "activity" };
}

function topicPath(grade: SkillsFrameworkTier, topic: string): string {
  return subjectSectionPath(SUBJECT, grade, topic, "syllabus");
}

function parentOf(position: PagePosition): ParentTarget {
  const { grade, topic, skill, view } = position;
  const gradePage: ParentTarget = { path: subjectSectionPath(SUBJECT, grade, undefined, "syllabus"), view: "grade" };
  if (view === "grade" || topic === null) return { path: "/", view: "home" };
  if (view === "topic") return gradePage;
  if (view === "skill") return { path: topicPath(grade, topic), view: "topic" };
  if (view === "activities") {
    return skill === null
      ? { path: topicPath(grade, topic), view: "topic" }
      : { path: subjectSkillPath(SUBJECT, grade, topic, skill), view: "skill" };
  }
  // activity: the skill's activity list
  return { path: subjectSectionPath(SUBJECT, grade, topic, "activity", skill ?? undefined), view: "activities" };
}

function levelTarget(
  position: PagePosition,
  direction: -1 | 1,
  curriculum: NavCurriculum,
): LevelTarget {
  const index = TIERS.indexOf(position.grade) + direction;
  const grade = TIERS[index];
  if (grade === undefined) return { disabled: true, reason: direction < 0 ? "first-level" : "last-level" };
  if (position.topic === null) return { disabled: false, grade, to: subjectSectionPath(SUBJECT, grade, undefined, "syllabus") };
  if (!curriculum.topicIdsForTier(grade).includes(position.topic)) return { disabled: true, reason: "topic-missing" };
  return { disabled: false, grade, to: topicPath(grade, position.topic) };
}

/** Skills of the position's topic at its grade, in syllabus order. */
function topicSkills(position: PagePosition, curriculum: NavCurriculum) {
  return curriculum.skillsForTier(position.grade).filter((skill) => skill.topic === position.topic);
}

export function navContext(position: PagePosition, curriculum: NavCurriculum = liveCurriculum): NavContext {
  const { grade, topic, skill } = position;
  return {
    parent: parentOf(position),
    easierLevel: levelTarget(position, -1, curriculum),
    harderLevel: levelTarget(position, 1, curriculum),
    topicsAtLevel: curriculum.topicIdsForTier(grade).map((id) => ({ id, to: topicPath(grade, id), current: id === topic })),
    siblingSkills:
      topic === null
        ? []
        : topicSkills(position, curriculum)
            .filter((candidate) => candidate.slug !== skill)
            .map((candidate) => ({ slug: candidate.slug, to: subjectSkillPath(SUBJECT, grade, topic, candidate.slug) })),
  };
}

/** What to offer when an activity ends (060 FR-003/FR-004). The primary action is the first entry
 *  of nextActivity / nextSkill / anotherTopic, else playAgain; list order is display order. */
export function endScreenActions(position: PagePosition, curriculum: NavCurriculum = liveCurriculum): EndScreenAction[] {
  const { grade, topic, skill, activity } = position;
  const actions: EndScreenAction[] = [];
  if (topic === null || skill === null) {
    return [{ kind: "backToList", to: parentOf(position).path, icon: "📋", labelKey: "endScreen.backToList" }];
  }
  const skills = topicSkills(position, curriculum);
  const skillIndex = skills.findIndex((candidate) => candidate.slug === skill);
  const activitySlugs = skillIndex < 0 ? [] : skills[skillIndex]!.activitySlugs;
  const activityIndex = activity === null ? -1 : activitySlugs.indexOf(activity);
  const nextActivity = activityIndex < 0 ? undefined : activitySlugs[activityIndex + 1];
  if (nextActivity !== undefined) {
    actions.push({ kind: "nextActivity", to: subjectActivityPath(SUBJECT, grade, topic, skill, nextActivity), icon: "➡️", labelKey: "endScreen.nextActivity" });
  }
  const nextSkill = skillIndex < 0 ? undefined : skills[skillIndex + 1];
  if (nextSkill !== undefined) {
    actions.push({ kind: "nextSkill", to: subjectSkillPath(SUBJECT, grade, topic, nextSkill.slug), icon: "⏭️", labelKey: "endScreen.nextSkill" });
  }
  const harder = levelTarget(position, 1, curriculum);
  if (!harder.disabled) {
    actions.push({ kind: "harderLevel", to: harder.to, icon: "⬆️", labelKey: "endScreen.harderLevel" });
  }
  const topics = curriculum.topicIdsForTier(grade);
  const nextTopic = topics[topics.indexOf(topic) + 1];
  if (topics.includes(topic) && nextTopic !== undefined) {
    actions.push({ kind: "anotherTopic", to: topicPath(grade, nextTopic), icon: "🧭", labelKey: "endScreen.anotherTopic" });
  }
  // Play again restarts the same activity in place; its path is the activity's own URL.
  actions.push({ kind: "playAgain", to: activity === null ? parentOf(position).path : subjectActivityPath(SUBJECT, grade, topic, skill, activity), icon: "🔁", labelKey: "endScreen.playAgain" });
  actions.push({ kind: "backToList", to: parentOf(position).path, icon: "📋", labelKey: "endScreen.backToList" });
  return actions;
}

/** The primary action: first present of nextActivity, nextSkill, anotherTopic, else playAgain. */
export function primaryAction(actions: EndScreenAction[]): EndScreenAction | undefined {
  for (const kind of ["nextActivity", "nextSkill", "anotherTopic", "playAgain"] as const) {
    const found = actions.find((action) => action.kind === kind);
    if (found !== undefined) return found;
  }
  return undefined;
}

