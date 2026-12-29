import { enrichmentMarkdown, skillIdFromSlug } from "../domain/curriculum/skillEnrichment.js";
import { syllabusSkillById } from "../domain/curriculum/syllabusSkills.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { MarkdownContent } from "./docs/MarkdownContent.js";

/** 058-adsense-compliance (FR-027): the original per-skill text (meaning, things to try, common
 *  mistakes) on a skill's own page, when the mathematics subject provides it in this language. */
export function SkillEnrichmentCard({ skillSlug }: { skillSlug: string }) {
  const { lang } = useTranslation();
  const id = skillIdFromSlug(skillSlug);
  const enrichment = id !== undefined ? syllabusSkillById(id)?.enrichment?.[lang] : undefined;
  if (enrichment === undefined) return null;
  return (
    <section className="card skill-enrichment">
      <MarkdownContent content={enrichmentMarkdown(enrichment, lang)} />
    </section>
  );
}
