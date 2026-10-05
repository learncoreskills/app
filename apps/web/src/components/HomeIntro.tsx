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
  return `skillsFramework.tier.${targetGrade === "P" || targetGrade === "K" ? targetGrade : `G${targetGrade}`}`;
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

/** Decorative hero art: a worksheet with numbered blocks and shapes. */
function HeroIllustration() {
  return (
    <svg className="home-intro-illustration" viewBox="0 0 320 260" aria-hidden="true" focusable="false">
      <rect x="40" y="24" width="240" height="212" rx="22" fill="#fff" />
      <rect x="40" y="24" width="240" height="44" rx="22" fill="#ffc93c" />
      <rect x="40" y="46" width="240" height="22" fill="#ffc93c" />
      <circle cx="64" cy="46" r="6" fill="#fff" opacity="0.8" />
      <circle cx="84" cy="46" r="6" fill="#fff" opacity="0.8" />
      <rect x="64" y="90" width="44" height="44" rx="10" fill="#3fa9f5" />
      <rect x="116" y="90" width="44" height="44" rx="10" fill="#3ecf6e" />
      <rect x="168" y="90" width="44" height="44" rx="10" fill="#ff6f9c" />
      <g
        fill="#fff"
        fontFamily="Baloo 2, Nunito, system-ui, sans-serif"
        fontWeight="800"
        fontSize="28"
        textAnchor="middle"
      >
        <text x="86" y="122">1</text>
        <text x="138" y="122">2</text>
        <text x="190" y="122">3</text>
      </g>
      <circle cx="90" cy="184" r="24" fill="#ff8a3d" />
      <path d="M150 208l28-50 28 50z" fill="#7c4dff" />
      <rect x="226" y="160" width="34" height="34" rx="6" fill="#00c2a8" />
      <path
        d="M270 22l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"
        fill="#ff5d6c"
        transform="translate(-10 -8)"
      />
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
          <a href="#switch-kid-alias-input" className="btn btn-lg home-intro-cta">
            {t("homeIntro.cta")} <span aria-hidden="true">→</span>
          </a>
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
