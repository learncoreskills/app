import { LEGACY_SKILL_REDIRECTS, LEGACY_TOPIC_REDIRECTS } from "./legacyRedirects.js";
import { slugify, tierUrlSegment } from "./subjectSyllabus.js";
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

const SKILL_SLUG_SUFFIX_MAX = 48;

/** URL slug of a syllabus skill: the readable slug of its English title alone — `G3-OP-1` "Add within
 *  1000" -> `add-within-1000`. The level and topic are already in the path, so the id is not repeated;
 *  titles are unique within a (level, topic). Falls back to the lower-cased id for an empty title. */
export function skillUrlSlug(skill: { id: string; title: { en: string } }): string {
  let suffix = slugify(skill.title.en);
  if (suffix.length > SKILL_SLUG_SUFFIX_MAX) {
    const cut = suffix.slice(0, SKILL_SLUG_SUFFIX_MAX);
    const lastHyphen = cut.lastIndexOf("-");
    suffix = lastHyphen > 0 ? cut.slice(0, lastHyphen) : cut;
  }
  return suffix === "" ? skill.id.toLowerCase() : suffix;
}

/** Skill URLs used to start with the id (`k-ns-5-zero-means-none`); drops that prefix. */
function withoutIdPrefix(slug: string): string {
  return slug.replace(/^(?:k|g[1-6])-[a-z]+-\d+-/, "");
}

/**
 * 057 T023: where an old Mathematics URL now lives. `rest` is the path after `/<lang>/mathematics/`
 * (`"p/numbers/count-in-order/activities"`); the result is in the same form (`"k/ns/count-to-30/activities"`),
 * with any trailing `/activities[/<slug>]` kept. Undefined when `rest` is not a legacy URL (an
 * already-new URL, or nothing recognisable). Old tier `p` becomes `k`; a row or topic the table does
 * not know falls back to the nearest page above it.
 */
export function legacyMathematicsRedirect(rest: string): string | undefined {
  const [grade, topic, skill, ...tail] = rest.split("/").filter((segment) => segment !== "");
  if (grade === undefined) return undefined;
  const oldGrade = grade.toLowerCase();
  if (topic !== undefined && skill !== undefined && /^(?:k|g[1-6])$/.test(oldGrade) && withoutIdPrefix(skill) !== skill) {
    return [oldGrade, topic, withoutIdPrefix(skill), ...tail].join("/");
  }
  const isOldGrade = oldGrade === "p" || /^g[1-5]$/.test(oldGrade);
  if (!isOldGrade) return undefined;
  const newGrade = oldGrade === "p" ? "k" : oldGrade;
  if (topic === undefined) return oldGrade === "p" ? "k" : undefined;
  const suffix = tail.length > 0 ? `/${tail.join("/")}` : "";
  if (skill !== undefined && skill !== "activities") {
    const target = LEGACY_SKILL_REDIRECTS[`${oldGrade}/${topic}/${skill}`];
    if (target !== undefined) return `${target}${suffix}`;
  }
  const topicTarget = LEGACY_TOPIC_REDIRECTS[`${oldGrade}/${topic}`];
  if (topicTarget !== undefined) {
    const wantsActivities = skill === "activities" || tail.includes("activities");
    return `${topicTarget}${wantsActivities ? "/activities" : ""}`;
  }
  return oldGrade === "p" ? newGrade : undefined;
}
