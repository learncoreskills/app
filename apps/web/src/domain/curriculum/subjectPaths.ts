import { tierUrlSegment } from "./subjectSyllabus.js";
import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";

/** A subject page is either its Syllabus (the skills list) or its Activity (the practice list). */
export type SubjectSection = "syllabus" | "activity";

/** Mathematics nests everything under grade, then topic, then skill, with no `syllabus` word:
 *
 *    /mathematics/g1                                          topic list
 *    /mathematics/g1/numbers                                  a topic's skills
 *    /mathematics/g1/numbers/activities                       a topic's activities
 *    /mathematics/g1/numbers/counting-range                   one skill
 *    /mathematics/g1/numbers/counting-range/activities        that skill's activities
 *    /mathematics/g1/numbers/counting-range/activities/<slug> one activity
 *
 *  Every prefix is a real page. Every other subject has no topics and keeps
 *  `/:subject/:grade[/activity]` plus `.html` item pages. */
export function usesTopicNestedUrls(subjectId: string | undefined): boolean {
  return subjectId === "mathematics";
}

/** Path (no language prefix) of a subject's grade, topic or skill page for one section. */
export function subjectSectionPath(
  subjectId: string,
  tier: SkillsFrameworkTier,
  topic: string | undefined,
  section: SubjectSection,
  skill?: string,
): string {
  if (usesTopicNestedUrls(subjectId)) {
    const topicPart = topic !== undefined ? `/${topic}` : "";
    const skillPart = topic !== undefined && skill !== undefined ? `/${skill}` : "";
    return `/${subjectId}/${tierUrlSegment(tier)}${topicPart}${skillPart}${section === "activity" ? "/activities" : ""}`;
  }
  return `/${subjectId}/${tierUrlSegment(tier)}${section === "activity" ? "/activity" : ""}`;
}

/** Path (no language prefix) of one syllabus row's own page. */
export function subjectSkillPath(
  subjectId: string,
  tier: SkillsFrameworkTier,
  topic: string | undefined,
  slug: string,
): string {
  if (usesTopicNestedUrls(subjectId)) return subjectSectionPath(subjectId, tier, topic, "syllabus", slug);
  return `/${subjectId}/${tierUrlSegment(tier)}/syllabus/${slug}.html`;
}

/** Path (no language prefix) of one activity's own page. For Mathematics it hangs under the skill
 *  it practises (`skill`); other subjects have no skill level. */
export function subjectActivityPath(
  subjectId: string,
  tier: SkillsFrameworkTier,
  topic: string | undefined,
  skill: string | undefined,
  slug: string,
): string {
  if (usesTopicNestedUrls(subjectId)) {
    return `${subjectSectionPath(subjectId, tier, topic, "activity", skill)}/${slug}`;
  }
  return `/${subjectId}/${tierUrlSegment(tier)}/activity/${slug}.html`;
}
