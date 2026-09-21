import { Link } from "react-router-dom";

import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import { useSubjectsIndex } from "../hooks/useSubjectsIndex.js";
import { useTranslation } from "../i18n/useTranslation.js";

/** 022-home-subjects-navigation: home page's subject picker — data-driven so a future subject needs no structural change here, only a new curriculum.ts entry.
 *  025-subject-syllabus-pages: lists every skills-framework domain (not only Mathematics), since
 *  every domain now has its own reachable subject page.
 *  027-seo-optimization: links now carry the current `:lang` segment.
 *  029-independent-deployment (T023): also consults the runtime `SubjectsIndex` — zero
 *  independently-deployed subjects is valid, not an error (User Story 1), and is communicated
 *  here rather than silently showing an empty "Subjects" card. Mathematics's own link continues
 *  to come from `skillsFrameworkDomains`/`subjectLabelFor` (its illustrative-framework entry),
 *  unaffected when the index is loading/unavailable, since FR-010 requires no visible behavior
 *  change to today's mathematics experience.
 *  someimprovements.md (#6): "coming soon" domains stay visually grayed out but are now real
 *  links to their subject page, which already renders its own "coming soon" state
 *  (SubjectPracticePage) — so they're clickable instead of inert text. */
export function SubjectsList() {
  const { t, lang } = useTranslation();
  const subjectsIndexState = useSubjectsIndex();

  const mathDomain = skillsFrameworkDomains.find((d) => d.domainKey === "mathematics");
  const otherDomains = skillsFrameworkDomains.filter((d) => d.domainKey !== "mathematics");

  const noSubjectsAvailable =
    subjectsIndexState.status === "loaded" && subjectsIndexState.index.subjects.length === 0;

  return (
    <div className="subjects-container">
      {mathDomain && (
        <div className="card">
          <h2 className="card-title">
            <span aria-hidden="true">📚</span>
            {t("subjectsList.heading")}
          </h2>
          {noSubjectsAvailable ? (
            <p className="no-subjects-available">{t("subjectsList.noSubjectsAvailable")}</p>
          ) : (
            <ul className="subject-list">
              <li key={mathDomain.domainKey}>
                <Link to={`/${lang}/subjects/${mathDomain.domainKey}`} className="btn subject-link">
                  {subjectLabelFor(mathDomain.domainKey, lang)}
                </Link>
              </li>
            </ul>
          )}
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
            <li key={domain.domainKey}>
              <Link
                to={`/${lang}/subjects/${domain.domainKey}`}
                className="btn subject-link disabled-subject"
              >
                {subjectLabelFor(domain.domainKey, lang)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
