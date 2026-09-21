import { Link } from "react-router-dom";

import { skillsFrameworkDomains } from "../../domain/curriculum/skillsFramework.js";
import { resolveContent } from "../../i18n/contentStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";

/**
 * Parent-facing "what your child will learn" intro (013-competency-reference). The
 * subject-by-subject, grade-by-grade skill breakdown formerly expandable here now lives on each
 * subject's own page (025-subject-syllabus-pages FR-010/FR-011) — this section keeps the heading
 * and intro paragraph, followed by a plain list of links to every subject's page.
 */
export function CompetencyReference() {
  const { t, lang } = useTranslation();

  return (
    <section className="competency-reference" aria-label={t("competencyReference.ariaLabel")}>
      <h2>{t("competencyReference.heading")}</h2>
      <p className="competency-reference-intro">{t("competencyReference.intro")}</p>
      <ul className="competency-subject-links">
        {skillsFrameworkDomains.map((domain) => (
          <li key={domain.domainKey}>
            <Link to={`/${lang}/subjects/${domain.domainKey}`}>
              {resolveContent(domain.nameKey, lang, domain.label)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
