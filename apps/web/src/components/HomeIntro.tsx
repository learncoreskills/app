import { Link } from "react-router-dom";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { resolveContent } from "../i18n/contentStrings.js";
import { useTranslation } from "../i18n/useTranslation.js";

/** 040-homepage-firstvisit-content: the curated syllabus-teaser shortlist (data-model.md), spanning
 *  the P and G1 tiers — hand-picked for recognizability to a first-time visitor, not the full
 *  curriculum. References only existing competency ids; each MUST already have a
 *  `competency.<id>.name` entry in contentStrings.ts (both en and fr). */
const TEASER_COMPETENCY_IDS = [
  "math.number-sense.baseline-counting",
  "math.number-sense.baseline-subitizing",
  "math.addition.baseline-concrete",
  "math.geometry.baseline-shapes",
  "math.addition.mental",
  "math.subtraction.mental",
  "math.number-sense.skip-counting",
] as const;

function gradeLabelKey(targetGrade: "P" | "K" | 1 | 2 | 3 | 4 | 5 | 6): string {
  return `skillsFramework.tier.${targetGrade === "P" || targetGrade === "K" ? "K" : `G${targetGrade}`}`;
}

const iconProps = {
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

function CheckIcon() {
  return (
    <svg
      className="home-intro-check"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M7.5 12.5l3 3 6-7" />
    </svg>
  );
}

function ChildIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="24" cy="16" r="8" />
      <path d="M8 42c0-9 7-15 16-15s16 6 16 15" />
    </svg>
  );
}

function CapIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 18l20-10 20 10-20 10z" />
      <path d="M12 23v10c0 3 6 6 12 6s12-3 12-6V23" />
      <path d="M44 18v12" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg {...iconProps}>
      <path d="M6 42h36" />
      <rect x="9" y="26" width="7" height="16" rx="2" />
      <rect x="20.5" y="16" width="7" height="26" rx="2" />
      <rect x="32" y="6" width="7" height="36" rx="2" />
    </svg>
  );
}

/** Decorative hero art: the game itself, seen from far away. */
function HeroIllustration() {
  const islands = [
    { x: 70, y: 66, land: "#b0c8ea", mark: <path d="M-24 0V-16Q0-44 24-16V0H10Q0-18-10 0Z" fill="#4a8ae8" /> },
    { x: 238, y: 74, land: "#f7c295", mark: <path d="M-24 0L-6-40 12 0ZM10 0a14 14 0 0 1 24-12V0Z" fill="#e8763a" /> },
    { x: 92, y: 200, land: "#e8b898", mark: <path d="M-22-30Q0-42 22-30L0 4Z" fill="#fffaf0" stroke="#c96a3e" strokeWidth={5} /> },
    { x: 244, y: 204, land: "#c5c3ea", mark: <path d="M-13 2V-30L0-46 13-30V2Z" fill="#6a74d8" /> },
  ];
  return (
    <svg className="home-intro-illustration" viewBox="0 0 320 260" aria-hidden="true" focusable="false">
      <rect width="320" height="260" rx="28" fill="#1187a0" />
      <path d="M70 66Q160 20 238 74T92 200Q170 250 244 204" fill="none" stroke="#fffaf0" strokeWidth={5} strokeDasharray="1 14" strokeLinecap="round" />
      {islands.map(({ x, y, land, mark }) => (
        <g key={x + "-" + y} transform={`translate(${x} ${y})`}>
          <ellipse cy="14" rx="54" ry="28" fill="#0b5f78" />
          <ellipse cy="4" rx="54" ry="28" fill="#ffefc9" />
          <ellipse rx="45" ry="21" fill={land} />
          <g transform="translate(0 4)">{mark}</g>
        </g>
      ))}
      <g transform="translate(166 140)">
        <path d="M-30 4H30L20 20H-20Z" fill="#fffaf0" stroke="#12304a" strokeWidth={3} strokeLinejoin="round" />
        <path d="M0 2V-44L28-8Z" fill="#ffc83a" stroke="#12304a" strokeWidth={3} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 040-homepage-firstvisit-content: replaces the blank no-active-kid homepage state with visible
 *  explanatory + "it's free" + how-it-works/FAQ + syllabus-teaser text (FR-001 through FR-004).
 *  Stateless and purely presentational — reads existing curriculum/content data, no new storage. */
export function HomeIntro() {
  const { t, lang } = useTranslation();

  // allCompetencies is a live view synced from the (background-loading) subject module —
  // may be empty on a very early render before the mathematics subject finishes loading, same as
  // every other existing consumer of this array (e.g. MathematicsRadar).
  const teaserTopics = TEASER_COMPETENCY_IDS.map((id) =>
    allCompetencies.find((competency) => competency.id === id),
  ).filter((competency): competency is NonNullable<typeof competency> => competency !== undefined);

  return (
    <section className="home-intro">
      <div className="home-intro-hero">
        <div className="home-intro-hero-text">
          <h1 className="home-intro-headline">{t("homeIntro.headline")}</h1>
          <p className="home-intro-subheadline">{t("homeIntro.subheadline")}</p>
          <p className="home-intro-free-statement">
            <CheckIcon />
            {t("homeIntro.freeStatement")}
          </p>
          <Link to={`/${lang}/mathematics`} className="btn btn-lg home-intro-cta">
            {t("homeIntro.cta")} <span aria-hidden="true">→</span>
          </Link>
          <p className="home-intro-sync-note">{t("homeIntro.syncNote")}</p>
        </div>
        <HeroIllustration />
      </div>

      <div className="card home-intro-card">
        <h2 className="card-title">{t("homeIntro.howItWorksHeading")}</h2>
        <ol className="home-intro-steps">
          <li className="home-intro-step home-intro-step-1">
            <span className="home-intro-step-icon">
              <ChildIcon />
            </span>
            {t("homeIntro.step1Title")}
          </li>
          <li className="home-intro-step home-intro-step-2">
            <span className="home-intro-step-icon">
              <CapIcon />
            </span>
            {t("homeIntro.step2Title")}
          </li>
          <li className="home-intro-step home-intro-step-3">
            <span className="home-intro-step-icon">
              <ChartIcon />
            </span>
            {t("homeIntro.step3Title")}
          </li>
        </ol>
        <p className="home-intro-body">{t("homeIntro.howItWorksBody")}</p>
      </div>

      {teaserTopics.length > 0 && (
        <div className="card home-intro-card home-intro-topics-card">
          <h2 className="card-title">{t("homeIntro.teaserHeading")}</h2>
          <ul className="home-intro-teaser-list">
            {teaserTopics.map((competency) => (
              <li key={competency.id}>
                <span className="home-intro-teaser-grade">
                  {resolveContent(
                    gradeLabelKey(competency.targetGrade),
                    lang,
                    String(competency.targetGrade),
                  )}
                </span>
                {" · "}
                {resolveContent(competency.nameKey, lang, competency.id)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
