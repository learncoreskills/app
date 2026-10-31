import type { CSSProperties } from "react";
import { Link, Navigate } from "react-router-dom";

import { atlasWorld, atlasWorldBySlug, type AtlasWorld } from "../../domain/atlas/atlasContent.js";
import { ATLAS_TIERS, GRADE_NAME, tierFromSegment, type AtlasTier } from "../../domain/atlas/atlasContinents.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { GRADE_TIER } from "../../domain/curriculum/subjectSyllabus.js";
import { activityUrlSlug } from "../../domain/curriculum/subjectSyllabus.js";
import { useAtlas } from "../../hooks/useAtlas.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import {
  nextAdventure,
  type Atlas,
  type AtlasContinent,
  type AtlasCountry,
  type AtlasWorldProgress,
} from "../../report/atlasModel.js";
import { avatarFor } from "../avatar.js";
import { AtlasActivityPage } from "./AtlasActivityPage.js";
import { Ring, Scenery, StarRow, themeVars } from "./WorldStage.js";
import { WorldMap } from "./WorldMap.js";
import { GalaxyMap } from "./GalaxyMap.js";
import "./AtlasPage.css";

export interface AtlasPageProps {
  /** First path segment after `/mathematics`: a world's slug (`"fractions"`); absent on the map itself. */
  world?: string | undefined;
  /** Second segment: a grade (`"g1"`, `"k"`), i.e. a continent. */
  grade?: string | undefined;
  /** Third segment: an activity's slug, i.e. a country. */
  activity?: string | undefined;
}

const tierIndex = (tier: string): number => Math.max(0, ATLAS_TIERS.indexOf(tier as AtlasTier));

/**
 * The whole Mathematics navigation: `/:lang/mathematics` (the worlds), `/mathematics/fractions` (a
 * world's continents), `/mathematics/fractions/g1` (a continent's countries) and
 * `/mathematics/fractions/g1/<activity>` (one country, played).
 */
export function AtlasPage({ world: worldParam, grade: gradeParam, activity: activityParam }: AtlasPageProps) {
  const { t, lang } = useTranslation();
  const { children, activeChildId } = useProfiles();
  const child = children.find((c) => c.id === activeChildId);
  const { atlas, ready } = useAtlas(activeChildId);
  const { currentGrade } = useChildGrade(activeChildId);

  if (child === undefined || activeChildId === null) {
    return (
      <main className="atlas atlas--map">
        <h1>{t("atlas.title")}</h1>
        <p>{t("atlas.noChild")}</p>
        <Link className="atlas-cta" to={`/${lang}/#switch-kid`}>
          {t("atlas.chooseChild")}
        </Link>
      </main>
    );
  }
  if (atlas === null || !ready || atlas.worlds.length === 0) {
    return (
      <main className="atlas atlas--map" aria-busy="true">
        <div className="atlas-space" aria-hidden="true" />
        <p className="atlas-intro">{t("atlas.loading")}</p>
      </main>
    );
  }

  const tier = currentGrade === null ? null : GRADE_TIER[currentGrade];
  if (worldParam === undefined) {
    return <MapView atlas={atlas} childName={child.alias} avatar={avatarFor(child)} tier={tier} />;
  }

  const style = atlasWorldBySlug(worldParam);
  const progress = style === undefined ? undefined : atlas.worlds.find((w) => w.id === style.id);
  if (style === undefined || progress === undefined) {
    return (
      <main className="atlas atlas--map">
        <p>{t("atlas.worldNotFound")}</p>
        <Link className="atlas-back" to={`/${lang}/mathematics`}>
          {t("atlas.backToAtlas")}
        </Link>
      </main>
    );
  }
  // A topic-id address (`/mathematics/fr`) moves to the readable one (`/mathematics/fractions`).
  if (worldParam !== style.slug) {
    const rest = [gradeParam, activityParam].filter((s): s is string => s !== undefined).join("/");
    return <Navigate replace to={`/${lang}/mathematics/${style.slug}${rest === "" ? "" : `/${rest}`}`} />;
  }
  if (gradeParam === undefined) return <WorldView style={style} progress={progress} here={tier} />;

  const gradeTier = tierFromSegment(gradeParam);
  const continent = progress.continents.find((c) => c.tier === gradeTier);
  if (continent === undefined) {
    return (
      <main className="atlas atlas--map">
        <p>{t("atlas.landNotFound")}</p>
        <Link className="atlas-back" to={`/${lang}/mathematics/${style.slug}`}>
          ← {style.name[lang]}
        </Link>
      </main>
    );
  }
  if (activityParam === undefined) return <ContinentView style={style} progress={progress} continent={continent} here={tier} />;

  const country = continent.countries.find((c) => activityUrlSlug(c.key) === activityParam || c.key === activityParam);
  if (country === undefined) {
    return (
      <main className="atlas atlas--map">
        <p>{t("atlas.countryNotFound")}</p>
        <Link className="atlas-back" to={`/${lang}/mathematics/${style.slug}/${continent.tier.toLowerCase()}`}>
          ← {continent.name[lang]}
        </Link>
      </main>
    );
  }
  return <AtlasActivityPage key={country.key} style={style} progress={progress} continent={continent} country={country} childId={activeChildId} />;
}

/** The galaxy of Mathematics: every topic a planet. */
function MapView({ atlas, childName, avatar, tier }: { atlas: Atlas; childName: string; avatar: string; tier: SkillsFrameworkTier | null }) {
  const { t, lang } = useTranslation();
  const next = nextAdventure(atlas, tier);
  const rank = atlas.rank;
  return (
    <main className="atlas atlas--map">
      <div className="atlas-space" aria-hidden="true" />
      <Link className="atlas-back" to={`/${lang}/`}>
        ← {t("atlas.galaxies")}
      </Link>
      <section className="atlas-hero">
        <div className="atlas-explorer">
          <span className="atlas-avatar" aria-hidden="true">{avatar}</span>
          <div>
            <h1>{t("atlas.title")}</h1>
            <p className="atlas-rank">
              <span aria-hidden="true">{rank.emblem}</span> {childName} · {rank.name[lang]}
            </p>
            <div
              className="atlas-xp"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(rank.share * 100)}
              aria-label={rank.starsToNext === null ? t("atlas.topRank") : `${rank.starsToNext} ${t("atlas.toNextRank")}`}
            >
              <span style={{ width: `${Math.round(rank.share * 100)}%` }} />
            </div>
            <p className="atlas-xp-note">
              ★ {atlas.stars} / {atlas.maxStars} {t("atlas.starsLabel")} ·{" "}
              {rank.starsToNext === null ? t("atlas.topRank") : `${rank.starsToNext} ${t("atlas.toNextRank")}`}
            </p>
          </div>
        </div>
        {next === null ? (
          <p className="atlas-allDone">{t("atlas.allDone")}</p>
        ) : (
          <Link className="atlas-cta" to={`/${lang}${next.country.path}`} style={themeVars(atlasWorld(next.world)!)}>
            <span aria-hidden="true">{atlasWorld(next.world)!.mascot}</span>
            <span>
              <strong>{t("atlas.nextAdventure")}</strong>
              <small>
                {next.country.name} · {atlasWorld(next.world)!.name[lang]}
              </small>
            </span>
          </Link>
        )}
      </section>
      <p className="atlas-intro">{t("atlas.intro")}</p>
      <GalaxyMap atlas={atlas} />
      <h2 className="atlas-pick">{t("atlas.galaxy.pick")}</h2>
      <ul className="atlas-worlds atlas-worlds--cards">
        {atlas.worlds.map((w, i) => {
          const style = atlasWorld(w.id)!;
          const share = w.maxStars === 0 ? 0 : w.stars / w.maxStars;
          return (
            <li key={w.id} style={{ "--i": i } as CSSProperties}>
              <Link to={`/${lang}/mathematics/${style.slug}`} className="world-card" data-pattern={style.pattern} style={themeVars(style)}>
                <span className="world-card-emblem" aria-hidden="true">{style.emblem}</span>
                <span className="world-card-name">{style.name[lang]}</span>
                <span className="world-card-topic">{w.topicLabel}</span>
                <span className="world-card-stats">
                  <Ring value={share}>
                    <span aria-hidden="true">★</span>
                  </Ring>
                  {w.stars}/{w.maxStars}
                  {w.flags > 0 && <span title={t("atlas.flagPlanted")}> 🚩{w.flags}</span>}
                </span>
                <span className="world-card-go">{t("atlas.galaxy.go")} →</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="atlas-grownups">
        <Link to={`/${lang}/parent`}>{t("atlas.forGrownUps")} →</Link>
      </p>
    </main>
  );
}

/** A world's landing page: only its continents, as islands rising from the sea. */
function WorldView({ style, progress, here }: { style: AtlasWorld; progress: AtlasWorldProgress; here: SkillsFrameworkTier | null }) {
  const { t, lang } = useTranslation();
  return (
    <main className="atlas atlas--land atlas--world" data-pattern={style.pattern} style={themeVars(style, 2)}>
      <Scenery items={style.scenery} />
      <Link className="atlas-back" to={`/${lang}/mathematics`}>
        {t("atlas.backToAtlas")}
      </Link>
      <header className="atlas-worldhead">
        <span className="atlas-mascot" aria-hidden="true">{style.mascot}</span>
        <div>
          <h1>
            <span aria-hidden="true">{style.emblem}</span> {style.name[lang]}
          </h1>
          <p>{style.tagline[lang]}</p>
          <p className="atlas-worldstats">
            {progress.topicLabel} · ★ {progress.stars}/{progress.maxStars} · {progress.explored}/{progress.countries} {t("atlas.exploredLabel")}
          </p>
        </div>
      </header>
      <WorldMap style={style} progress={progress} here={here} />
      <h2 className="atlas-pick">{t("atlas.pickLand")}</h2>
      <ol className="journey">
        {progress.continents.map((c, i) => {
          const g = tierIndex(c.tier);
          const youAreHere = here === c.tier;
          return (
            <li key={c.tier} style={{ "--i": i, "--g": g } as CSSProperties}>
              <Link to={`/${lang}/mathematics/${style.slug}/${c.tier.toLowerCase()}`} className={`isle${youAreHere ? " isle--here" : ""}${c.flag ? " isle--flag" : ""}`}>
                {youAreHere && (
                  <span className="isle-boat">
                    <span aria-hidden="true">⛵</span> {t("atlas.youAreHere")}
                  </span>
                )}
                <span className="isle-emblem" aria-hidden="true">{c.emblem}</span>
                <span className="isle-grade">{GRADE_NAME[c.tier as AtlasTier][lang]}</span>
                <strong className="isle-name">{c.name[lang]}</strong>
                <span className="isle-subjects">{c.subjects.join(" · ")}</span>
                <span className="isle-progress">
                  <Ring value={c.maxStars === 0 ? 0 : c.stars / c.maxStars}>
                    <span aria-hidden="true">{c.flag ? "🚩" : "★"}</span>
                  </Ring>
                  <span>
                    {c.explored}/{c.countries.length} {t("atlas.exploredLabel")}
                  </span>
                </span>
                <span className="isle-go">{t("atlas.explore")} →</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="sea" aria-hidden="true">
        <span />
        <span />
      </div>
    </main>
  );
}

/** One continent's page: its countries (activities) as tiles, with its real subject spelled out. */
function ContinentView({ style, progress, continent, here }: { style: AtlasWorld; progress: AtlasWorldProgress; continent: AtlasContinent; here: SkillsFrameworkTier | null }) {
  const { t, lang } = useTranslation();
  const g = tierIndex(continent.tier);
  const at = progress.continents.findIndex((c) => c.tier === continent.tier);
  const prev = progress.continents[at - 1];
  const next = progress.continents[at + 1];
  const landLink = (c: AtlasContinent) => `/${lang}/mathematics/${style.slug}/${c.tier.toLowerCase()}`;
  return (
    <main className="atlas atlas--land atlas--continent" data-pattern={style.pattern} style={themeVars(style, g)}>
      <Scenery items={[continent.emblem, ...style.scenery.slice(0, 3)]} />
      <Link className="atlas-back" to={`/${lang}/mathematics/${style.slug}`}>
        ← {style.name[lang]}
      </Link>
      <header className="atlas-landhead">
        <span className="atlas-landemblem" aria-hidden="true">{continent.emblem}</span>
        <div>
          <p className="atlas-landgrade">
            {GRADE_NAME[continent.tier as AtlasTier][lang]} · {progress.topicLabel}
            {here === continent.tier && <span className="atlas-herechip"> ⛵ {t("atlas.youAreHere")}</span>}
          </p>
          <h1>{continent.name[lang]}</h1>
          {continent.subjects.length > 0 && (
            <p className="atlas-landsubjects">
              <strong>{t("atlas.whatYouLearn")}:</strong> {continent.subjects.join(" · ")}
            </p>
          )}
          <p className="atlas-worldstats">
            ★ {continent.stars}/{continent.maxStars} · {continent.explored}/{continent.countries.length} {t("atlas.exploredLabel")}
            {continent.flag && <span className="atlas-flag atlas-flag--up"> 🚩 {t("atlas.flagPlanted")}</span>}
          </p>
        </div>
      </header>
      <h2 className="atlas-pick">{t("atlas.tapToPlay")}</h2>
      {skillGroups(continent.countries).map((group) => (
        <section key={group.title} className="atlas-skill" aria-label={group.title}>
          <h3 className="atlas-skill-title">{group.title}</h3>
          <ul className="atlas-countries">
            {group.countries.map(({ country, index }) => (
              <li key={country.key} style={{ "--i": index } as CSSProperties}>
                <CountryTile country={country} variant={index % 4} emblem={continent.emblem} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <nav className="atlas-landnav" aria-label={style.name[lang]}>
        {prev !== undefined ? (
          <Link to={landLink(prev)} className="atlas-hop">
            <span aria-hidden="true">←</span> {prev.emblem} {prev.name[lang]}
          </Link>
        ) : (
          <span />
        )}
        {next !== undefined && (
          <Link to={landLink(next)} className="atlas-hop atlas-hop--next">
            {next.name[lang]} {next.emblem} <span aria-hidden="true">→</span>
          </Link>
        )}
      </nav>
    </main>
  );
}

/** Countries grouped under the skill they practise, in syllabus order, each keeping its position on the page. */
function skillGroups(countries: AtlasCountry[]): { title: string; countries: { country: AtlasCountry; index: number }[] }[] {
  const groups: { title: string; countries: { country: AtlasCountry; index: number }[] }[] = [];
  countries.forEach((country, index) => {
    let group = groups.find((g) => g.title === country.skillTitle);
    if (group === undefined) {
      group = { title: country.skillTitle, countries: [] };
      groups.push(group);
    }
    group.countries.push({ country, index });
  });
  return groups;
}

function CountryTile({ country, variant, emblem }: { country: AtlasCountry; variant: number; emblem: string }) {
  const { t, lang } = useTranslation();
  const unexplored = country.stars === 0;
  return (
    <Link
      to={`/${lang}${country.path}`}
      className={`atlas-country atlas-country--s${variant}${unexplored ? " atlas-country--fog" : ""}`}
      data-stars={country.stars}
      aria-label={`${country.name}${unexplored ? ` (${t("atlas.unexplored")})` : ""}`}
    >
      <span className="atlas-country-art" aria-hidden="true">{emblem}</span>
      <span className="atlas-twist" aria-hidden="true">{country.twist}</span>
      <span className="atlas-country-name">{country.name}</span>
      <StarRow stars={country.stars} percentage={country.percentage} />
      <span className="atlas-visit">{unexplored ? t("atlas.visit") : t("atlas.visitAgain")}</span>
    </Link>
  );
}
