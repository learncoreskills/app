import { Link } from "react-router-dom";

import { GRADE_NAME, tierFromSegment } from "../../domain/atlas/atlasContinents.js";
import { skillsFrameworkDomains } from "../../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../../domain/curriculum/subjectSyllabus.js";
import { openSea, seaWorld, useOpenSeas } from "../../domain/sea/seaWorlds.js";
import { useAtlases } from "../../hooks/useAtlas.js";
import { useQuest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";

const pct = (value: number | null): string => (value === null ? "–" : `${Math.round(value)}%`);

/**
 * The seas for grown-ups (080, 095): the islands the child sees as a table by topic, each grade opening down to
 * its activities, then the results of the mixed reviews by topic and the game settings. Built from the same model and
 * the same saved stars as the map, so both always agree.
 */
export function SeaReport({ childId }: { childId: string }) {
  const { t, lang } = useTranslation();
  const atlases = useAtlases(childId, useOpenSeas()).flatMap(({ atlas }) => atlas ?? []);
  const { quest, change } = useQuest(childId);
  const topicOf = (world: string) => atlases.flatMap((atlas) => atlas.worlds).find((w) => w.id === world)?.topicLabel ?? seaWorld(world)?.name[lang] ?? world;

  return (
    <>
      {atlases.filter((atlas) => atlas.worlds.length > 0).map((atlas) => (
        <section key={atlas.sea.id} className="card sea-report" aria-labelledby={`sea-report-${atlas.sea.id}`}>
          <h2 id={`sea-report-${atlas.sea.id}`}>{atlases.length === 1 ? t("atlas.parent.heading") : atlas.sea.name[lang]}</h2>
          <p>{t("atlas.parent.intro")}</p>
          <p>{t("sea.parent.starRule")}</p>
          {atlas.explored === 0 ? (
            <p>{t("atlas.parent.noData")}</p>
          ) : (
            <div className="sea-report-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("atlas.parent.topic")}</th>
                    <th scope="col">{t("atlas.parent.world")}</th>
                    <th scope="col">{t("atlas.parent.explored")}</th>
                    <th scope="col">{t("atlas.parent.mastered")}</th>
                    <th scope="col">{t("atlas.parent.average")}</th>
                    <th scope="col">{t("atlas.parent.stars")}</th>
                  </tr>
                </thead>
                {atlas.worlds
                  .filter((w) => w.explored > 0)
                  .map((w) => (
                    <tbody key={w.id}>
                      <tr>
                        <th scope="row">{w.topicLabel}</th>
                        <td>{seaWorld(w.id)?.name[lang]}</td>
                        <td>{w.explored}/{w.countries}</td>
                        <td>{w.mastered}/{w.countries}</td>
                        <td>{pct(w.averagePercentage)}</td>
                        <td>★ {w.stars}</td>
                      </tr>
                      {w.continents
                        .filter((c) => c.explored > 0)
                        .map((c) => (
                          <tr key={c.tier}>
                            <td colSpan={2}>
                              <details>
                                <summary>{GRADE_NAME[c.tier][lang]}</summary>
                                <ul>
                                  {c.countries
                                    .filter((stop) => stop.stars > 0 || stop.percentage !== null)
                                    .map((stop) => (
                                      <li key={stop.key}>
                                        {stop.activityLabel} — {pct(stop.percentage)} ({"★".repeat(stop.stars) || "–"})
                                      </li>
                                    ))}
                                </ul>
                              </details>
                            </td>
                            <td>{c.explored}/{c.countries.length}</td>
                            <td>{c.mastered}/{c.countries.length}</td>
                            <td>{pct(c.averagePercentage)}</td>
                            <td>★ {c.stars}</td>
                          </tr>
                        ))}
                    </tbody>
                  ))}
              </table>
            </div>
          )}
          <p>
            <Link to={`/${lang}${atlas.sea.path}`}>{t("atlas.parent.openKidView")} →</Link>
          </p>
        </section>
      ))}
      <section className="card sea-report" aria-labelledby="sea-reviews-heading">
        <h2 id="sea-reviews-heading">{t("sea.parent.reviews")}</h2>
        <p>{t("sea.parent.reviewsIntro")}</p>
        {quest.reviews.length === 0 ? (
          <p>{t("sea.parent.noReviews")}</p>
        ) : (
          quest.reviews.map((review) => (
            <div key={review.at}>
              <h3>
                {t("sea.parent.reviewLine", { grade: GRADE_NAME[tierFromSegment(review.tier) ?? "K"][lang], date: new Date(review.at).toLocaleDateString(lang) })}
                {": "}
                {t(review.passed ? "sea.parent.reviewPassed" : "sea.parent.reviewAgain")}
              </h3>
              <ul>
                {Object.entries(review.byWorld).map(([world, { correct, total }]) => (
                  <li key={world}>
                    {topicOf(world)}: {correct}/{total}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
      <section className="card sea-report" aria-labelledby="sea-settings-heading">
        <h2 id="sea-settings-heading">{t("sea.parent.settings")}</h2>
        <label>
          <input type="checkbox" checked={quest.timer} onChange={(e) => change((q) => ({ ...q, timer: e.target.checked }))} />
          {t("sea.parent.timer")}
        </label>
        <p>{t("sea.parent.timerHint")}</p>
      </section>
      <section className="card">
        <details>
          <summary>{t("sea.parent.syllabus")}</summary>
          <ul>
            {skillsFrameworkDomains.map(({ domainKey }) => (
              <li key={domainKey}>
                <Link to={`/${lang}/${domainKey}${openSea(domainKey) === undefined ? "" : "/k"}`}>{subjectLabelFor(domainKey, lang)}</Link>
              </li>
            ))}
          </ul>
        </details>
      </section>
    </>
  );
}
