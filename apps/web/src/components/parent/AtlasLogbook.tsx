import { Link } from "react-router-dom";

import { atlasWorld } from "../../domain/atlas/atlasContent.js";
import { continentOf } from "../../domain/atlas/atlasContinents.js";
import { useAtlas } from "../../hooks/useAtlas.js";
import { useTranslation } from "../../i18n/useTranslation.js";

const pct = (value: number | null): string => (value === null ? "–" : `${Math.round(value)}%`);

export interface AtlasLogbookProps {
  childId: string;
}

/**
 * 080 Explorer Atlas, grown-up side: the worlds the child sees on their map as a school-report
 * table (topic, explored / mastered, average), expandable per grade down to each activity. Built
 * from the same model as the map, so a star on the map is always a number here.
 */
export function AtlasLogbook({ childId }: AtlasLogbookProps) {
  const { t, lang } = useTranslation();
  const { atlas } = useAtlas(childId);
  if (atlas === null || atlas.worlds.length === 0) return null;

  return (
    <section className="atlas-logbook" aria-label={t("atlas.parent.heading")}>
      <h3>{t("atlas.parent.heading")}</h3>
      <p>{t("atlas.parent.intro")}</p>
      {atlas.explored === 0 ? (
        <p>{t("atlas.parent.noData")}</p>
      ) : (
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
          {atlas.worlds.map((w) => (
            <tbody key={w.id}>
              <tr>
                <th scope="row">{w.topicLabel}</th>
                <td>
                  <span aria-hidden="true">{atlasWorld(w.id)?.emblem}</span> {atlasWorld(w.id)?.name[lang]}
                </td>
                <td>{w.explored}/{w.countries}</td>
                <td>{w.mastered}/{w.countries}</td>
                <td>{pct(w.averagePercentage)}</td>
                <td>★ {w.stars}/{w.maxStars}</td>
              </tr>
              {w.continents
                .filter((c) => c.explored > 0)
                .map((c) => (
                  <tr key={c.tier} className="atlas-logbook-grade">
                    <td colSpan={2}>
                      <details>
                        <summary>
                          {t("atlas.parent.grade")} {c.tier} · {continentOf(w.id, c.tier).name[lang]}
                        </summary>
                        <ul>
                          {c.countries.map((country) => (
                            <li key={country.key}>
                              {country.activityLabel} — {country.percentage === null ? t("atlas.parent.notPlayed") : pct(country.percentage)} ({"★".repeat(country.stars) || "–"})
                            </li>
                          ))}
                        </ul>
                      </details>
                    </td>
                    <td>{c.explored}/{c.countries.length}</td>
                    <td>{c.mastered}/{c.countries.length}</td>
                    <td>{pct(c.averagePercentage)}</td>
                    <td>★ {c.stars}/{c.maxStars}</td>
                  </tr>
                ))}
            </tbody>
          ))}
        </table>
      )}
      <p>
        <Link to={`/${lang}/atlas`}>{t("atlas.parent.openKidView")} →</Link>
      </p>
    </section>
  );
}
