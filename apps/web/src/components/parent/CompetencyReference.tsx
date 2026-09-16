import { Link } from "react-router-dom";

import { skillsFrameworkDomains } from "../../domain/curriculum/skillsFramework.js";
import { useTranslation } from "../../i18n/useTranslation.js";

/**
 * Parent-facing "what your child will learn" intro (013-competency-reference). The
 * subject-by-subject, grade-by-grade skill breakdown formerly expandable here now lives on each
 * subject's own page (025-subject-syllabus-pages FR-010/FR-011) — this section keeps the heading
 * and intro paragraph, followed by a plain list of links to every subject's page.
 */
export function CompetencyReference() {
  const { lang } = useTranslation();

  return (
    <section className="competency-reference" aria-label="What your child will learn">
      <h2>What your child will learn</h2>
      <p className="competency-reference-intro">
        A subject-by-subject, grade-by-grade reference of the skills a child is typically expected
        to master by the end of primary school. Expand a subject to see its grade breakdown.
        Mathematics is the only subject this app currently tracks real progress for — every other
        subject below is general reference material, not this child&rsquo;s measured progress.
      </p>
      <ul className="competency-subject-links">
        {skillsFrameworkDomains.map((domain) => (
          <li key={domain.domainKey}>
            <Link to={`/${lang}/subjects/${domain.domainKey}`}>{domain.label}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
