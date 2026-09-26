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

function gradeLabelKey(targetGrade: "P" | 1 | 2 | 3 | 4 | 5): string {
  return `skillsFramework.tier.${targetGrade === "P" ? "P" : `G${targetGrade}`}`;
}

/** 040-homepage-firstvisit-content: replaces the blank no-active-kid homepage state with visible
 *  explanatory + "it's free" + how-it-works/FAQ + syllabus-teaser text (FR-001 through FR-004).
 *  Stateless and purely presentational — reads existing curriculum/content data, no new storage. */
export function HomeIntro() {
  const { t, lang } = useTranslation();

  // allCompetencies is a live view synced from the (background-loading) subject module —
  // may be empty on a very early render before the mathematics subject finishes loading, same as
  // every other existing consumer of this array (e.g. CompetencyReference, MathematicsRadar).
  const teaserTopics = TEASER_COMPETENCY_IDS.map((id) =>
    allCompetencies.find((competency) => competency.id === id),
  ).filter((competency): competency is NonNullable<typeof competency> => competency !== undefined);

  return (
    <section className="home-intro">
      <h1>{t("homeIntro.headline")}</h1>
      <p>{t("homeIntro.subheadline")}</p>
      <p className="home-intro-free-statement">{t("homeIntro.freeStatement")}</p>

      <h2>{t("homeIntro.howItWorksHeading")}</h2>
      <p>{t("homeIntro.howItWorksBody")}</p>

      {teaserTopics.length > 0 && (
        <>
          <h2>{t("homeIntro.teaserHeading")}</h2>
          <ul className="home-intro-teaser-list">
            {teaserTopics.map((competency) => (
              <li key={competency.id}>
                {resolveContent(
                  gradeLabelKey(competency.targetGrade),
                  lang,
                  String(competency.targetGrade),
                )}
                {" · "}
                {resolveContent(competency.nameKey, lang, competency.id)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
