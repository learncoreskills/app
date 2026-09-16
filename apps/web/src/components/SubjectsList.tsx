import { Link } from "react-router-dom";

import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import { useTranslation } from "../i18n/useTranslation.js";

/** 022-home-subjects-navigation: home page's subject picker — data-driven so a future subject needs no structural change here, only a new curriculum.ts entry.
 *  025-subject-syllabus-pages: lists every skills-framework domain (not only Mathematics), since
 *  every domain now has its own reachable subject page.
 *  027-seo-optimization: links now carry the current `:lang` segment. */
export function SubjectsList() {
  const { lang } = useTranslation();

  return (
    <div className="card">
      <h2 className="card-title">
        <span aria-hidden="true">📚</span>Subjects
      </h2>
      <ul className="subject-list">
        {skillsFrameworkDomains.map((domain) => (
          <li key={domain.domainKey}>
            <Link to={`/${lang}/subjects/${domain.domainKey}`} className="btn subject-link">
              {subjectLabelFor(domain.domainKey)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
