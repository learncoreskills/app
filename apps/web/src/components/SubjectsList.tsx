import { Link } from "react-router-dom";

import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import { useSubjectsIndex } from "../hooks/useSubjectsIndex.js";
import type { PlainStringKey } from "../i18n/strings.js";
import { useTranslation } from "../i18n/useTranslation.js";
import type { ProgressCounts } from "../domain/curriculum/progress.js";
import { ProgressStats } from "./ProgressStats.js";

/** Presentational emoji per framework domain (decorative, aria-hidden). */
export const DOMAIN_ICONS: Record<string, string> = {
  "language-literacy": "📖",
  science: "🔬",
  geography: "🌍",
  history: "🏛️",
  "civics-ethics": "🤝",
  "money-financial-literacy": "💰",
  "digital-literacy": "💻",
  "physical-skills-sport": "⚽",
  "health-safety-first-aid": "🩹",
  music: "🎵",
  "visual-arts": "🎨",
  "dance-drama-performance": "🎭",
  "practical-life": "🧺",
  "outdoors-nature": "🌲",
  "social-emotional": "💛",
  "learning-how-to-learn": "🧠",
  "second-language": "🗣️",
  "games-logic-strategy": "♟️",
  "general-knowledge": "💡",
};

/** Decorative banner art for the Mathematics card, same flat style as HomeIntro's hero:
 *  a worksheet with a small equation, number blocks and shapes. */
function MathIllustration() {
  return (
    <svg
      className="subject-card-illustration"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="320" height="180" fill="#7c4dff" />
      <circle className="art-drift" cx="285" cy="20" r="70" fill="#5e35d8" />
      <circle className="art-drift art-drift-alt" cx="20" cy="175" r="60" fill="#8e66ff" />
      <rect x="86" y="22" width="148" height="136" rx="18" fill="#fff" />
      <rect x="86" y="22" width="148" height="34" rx="18" fill="#ffc93c" />
      <rect x="86" y="40" width="148" height="16" fill="#ffc93c" />
      <circle cx="106" cy="39" r="5" fill="#fff" opacity="0.8" />
      <circle cx="122" cy="39" r="5" fill="#fff" opacity="0.8" />
      <g className="art-bob">
        <rect x="102" y="70" width="34" height="34" rx="8" fill="#3fa9f5" />
        <rect x="143" y="70" width="34" height="34" rx="8" fill="#3ecf6e" />
        <rect x="184" y="70" width="34" height="34" rx="8" fill="#ff6f9c" />
        <g
          fill="#fff"
          fontFamily="Baloo 2, Nunito, system-ui, sans-serif"
          fontWeight="800"
          fontSize="22"
          textAnchor="middle"
        >
          <text x="119" y="94">3</text>
          <text x="160" y="94">+</text>
          <text x="201" y="94">4</text>
        </g>
      </g>
      <g className="art-hop">
        <circle cx="120" cy="132" r="16" fill="#ff8a3d" />
      </g>
      <g className="art-hop art-hop-alt">
        <path d="M150 148l20-34 20 34z" fill="#7c4dff" />
      </g>
      <g className="art-hop">
        <rect x="200" y="118" width="22" height="22" rx="5" fill="#00c2a8" />
      </g>
      <g
        fill="#fff"
        fontFamily="Baloo 2, Nunito, system-ui, sans-serif"
        fontWeight="800"
        textAnchor="middle"
      >
        <g transform="rotate(-10 44 72)">
          <g className="art-wiggle">
            <rect x="24" y="52" width="40" height="40" rx="10" fill="#ff5d6c" />
            <text x="44" y="82" fontSize="26">7</text>
          </g>
        </g>
        <g transform="rotate(9 276 116)">
          <g className="art-wiggle art-wiggle-alt">
            <rect x="256" y="96" width="40" height="40" rx="10" fill="#3ecf6e" />
            <text x="276" y="126" fontSize="26">9</text>
          </g>
        </g>
      </g>
      <path
        className="art-twinkle"
        d="M262 30l6 13 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2z"
        fill="#ffc93c"
      />
    </svg>
  );
}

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
export function SubjectsList({ mathProgress }: { mathProgress?: ProgressCounts }) {
  const { t, lang } = useTranslation();
  const subjectsIndexState = useSubjectsIndex();

  const mathDomain = skillsFrameworkDomains.find((d) => d.domainKey === "mathematics");
  const otherDomains = skillsFrameworkDomains.filter((d) => d.domainKey !== "mathematics");

  const noSubjectsAvailable =
    subjectsIndexState.status === "loaded" && subjectsIndexState.index.subjects.length === 0;

  return (
    <div className="subjects-container">
      <div className="card">
        <h2 className="card-title">
          <span aria-hidden="true">📚</span>
          {t("subjectsList.heading")}
        </h2>
        <p className="subjects-intro">{t("subjectsList.intro")}</p>
      </div>
      {mathDomain && (
        <div className="card">
          {noSubjectsAvailable ? (
            <p className="no-subjects-available">{t("subjectsList.noSubjectsAvailable")}</p>
          ) : (
            <ul className="subject-cards">
              <li key={mathDomain.domainKey} className="subject-card">
                <MathIllustration />
                <div className="subject-card-body">
                  <h3 className="subject-card-title">
                    <Link to={`/${lang}/${mathDomain.domainKey}`} className="subject-card-link">
                      {subjectLabelFor(mathDomain.domainKey, lang)}
                    </Link>
                  </h3>
                  <p className="subject-card-description">
                    {t("subjectsList.mathematics.description")}
                  </p>
                  <p className="subject-card-topics">{t("subjectsList.mathematics.topics")}</p>
                  {mathProgress !== undefined && <ProgressStats counts={mathProgress} />}
                  <span className="subject-card-cta" aria-hidden="true">
                    {t("subjectsList.open")} →
                  </span>
                </div>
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
        <ul className="subject-tiles">
          {otherDomains.map((domain) => (
            <li key={domain.domainKey} className="subject-tile">
              <span className="subject-tile-icon" aria-hidden="true">
                {DOMAIN_ICONS[domain.domainKey] ?? "📖"}
              </span>
              <Link
                to={`/${lang}/${domain.domainKey}`}
                className="subject-tile-link disabled-subject"
              >
                {subjectLabelFor(domain.domainKey, lang)}
              </Link>
              <span className="subject-tile-status">
                {t(`subjectsList.desc.${domain.domainKey}` as PlainStringKey)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
