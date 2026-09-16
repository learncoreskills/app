import { Link } from "react-router-dom";

import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import { useTranslation } from "../i18n/useTranslation.js";

/** 022-home-subjects-navigation: home page's subject picker — data-driven so a future subject needs no structural change here, only a new curriculum.ts entry.
 *  025-subject-syllabus-pages: lists every skills-framework domain (not only Mathematics), since
 *  every domain now has its own reachable subject page.
 *  027-seo-optimization: links now carry the current `:lang` segment. */
export function SubjectsList() {
  const { t, lang } = useTranslation();

  const mathDomain = skillsFrameworkDomains.find((d) => d.domainKey === "mathematics");
  const otherDomains = skillsFrameworkDomains.filter((d) => d.domainKey !== "mathematics");

  return (
    <div className="subjects-container">
      {mathDomain && (
        <div className="card">
          <h2 className="card-title">
            <span aria-hidden="true">📚</span>
            {t("subjectsList.heading")}
          </h2>
          <ul className="subject-list">
            <li key={mathDomain.domainKey}>
              <Link to={`/${lang}/subjects/${mathDomain.domainKey}`} className="btn subject-link">
                {subjectLabelFor(mathDomain.domainKey)}
              </Link>
            </li>
          </ul>
        </div>
      )}
      <div className="card">
        <h2 className="card-title">
          <span aria-hidden="true">⏳</span>
          {t("subjectsList.comingSoonHeading")}
        </h2>
        <p className="coming-soon-message">{t("subjectsList.comingSoonMessage")}</p>
        <ul className="subject-list subjects-preview">
          {otherDomains.map((domain) => (
            <li key={domain.domainKey} className="disabled-subject">
              {subjectLabelFor(domain.domainKey)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
