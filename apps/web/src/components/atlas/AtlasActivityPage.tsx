import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import type { AtlasWorld } from "../../domain/atlas/atlasContent.js";
import { ATLAS_TIERS, type AtlasTier } from "../../domain/atlas/atlasContinents.js";
import type { EndScreenAction } from "../../domain/curriculum/navContext.js";
import { GRADE_FROM_TIER } from "../../domain/curriculum/subjectSyllabus.js";
import type { SessionSummary } from "../../hooks/usePracticeSession.js";
import { activityDescriptions } from "../../i18n/activityDescriptions.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { AtlasContinent, AtlasCountry, AtlasWorldProgress } from "../../report/atlasModel.js";
import { HouseBanner } from "../../ads/HouseBanner.js";
import { PracticeSession } from "../PracticeSession.js";
import { SessionEndScreen } from "../SessionEndScreen.js";
import { StarRow, WorldStage, themeVars } from "./WorldStage.js";
import "./AtlasPage.css";

export interface AtlasActivityPageProps {
  style: AtlasWorld;
  progress: AtlasWorldProgress;
  continent: AtlasContinent;
  country: AtlasCountry;
  childId: string;
}

/**
 * `/:lang/mathematics/:world/:grade/:activity` — one country: a short welcome (name, what it is, the
 * stars won so far), then the activity itself, then what to do next. All of it inside the world's
 * full-page stage, so the page never turns plain white in the middle of an adventure.
 */
export function AtlasActivityPage({ style, progress, continent, country, childId }: AtlasActivityPageProps) {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"welcome" | "play" | "done">("welcome");
  const [run, setRun] = useState(0);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const tier = continent.tier;
  const at = continent.countries.findIndex((c) => c.key === country.key);
  const nextCountry = continent.countries[at + 1];
  const landIndex = progress.continents.findIndex((c) => c.tier === tier);
  const nextLand = progress.continents[landIndex + 1];
  const landPath = `/mathematics/${style.slug}/${tier.toLowerCase()}`;

  const actions: EndScreenAction[] = [];
  if (nextCountry !== undefined) actions.push({ kind: "nextActivity", to: nextCountry.path, icon: "➡️", labelKey: "endScreen.nextActivity" });
  actions.push({ kind: "playAgain", to: country.path, icon: "🔁", labelKey: "endScreen.playAgain" });
  if (nextCountry === undefined && nextLand !== undefined) {
    actions.push({ kind: "harderLevel", to: `/mathematics/${style.slug}/${nextLand.tier.toLowerCase()}`, icon: "⛵", labelKey: "endScreen.harderLevel" });
  }
  actions.push({ kind: "backToList", to: landPath, icon: "🗺️", labelKey: "endScreen.backToList" });

  function onAction(action: EndScreenAction): void {
    if (action.kind === "playAgain") {
      setSummary(null);
      setRun((n) => n + 1);
      setPhase("play");
      return;
    }
    navigate(`/${lang}${action.to}`);
  }

  const description = activityDescriptions[country.key]?.[lang];
  const tierKnown = ATLAS_TIERS.includes(tier as AtlasTier);
  const grade = GRADE_FROM_TIER[tier];

  return (
    <main className="atlas-activity-page" data-pattern={style.pattern} style={themeVars(style, Math.max(0, ATLAS_TIERS.indexOf(tier as AtlasTier)))}>
      <WorldStage topic={style.id} tier={tier} bleed>
        <div className="atlas-play">
          {phase === "welcome" && (
            <section className="atlas-welcome" aria-labelledby="atlas-welcome-title">
              <span className="atlas-welcome-art" aria-hidden="true">
                {country.twist}
                <span>{continent.emblem}</span>
              </span>
              <p className="atlas-landgrade">
                {continent.name[lang]} · {progress.topicLabel}
              </p>
              <h1 id="atlas-welcome-title">{country.name}</h1>
              <p className="atlas-welcome-activity">{country.activityLabel}</p>
              {description !== undefined && <p className="atlas-welcome-desc">{description}</p>}
              <StarRow stars={country.stars} percentage={country.percentage} />
              <button type="button" className="atlas-playbtn" onClick={() => setPhase("play")} disabled={!tierKnown || grade === undefined}>
                <span aria-hidden="true">▶</span> {t("atlas.play")}
              </button>
              <Link className="atlas-hop" to={`/${lang}${landPath}`}>
                ← {continent.name[lang]}
              </Link>
            </section>
          )}
          {phase === "play" && (
            <>
              <HouseBanner />
              <PracticeSession
                key={run}
                childId={childId}
                selections={[{ exerciseKey: country.key, grade }]}
                onComplete={(result) => {
                  setSummary(result);
                  setPhase("done");
                }}
              />
            </>
          )}
          {phase === "done" && summary !== null && <SessionEndScreen summary={summary} actions={actions} onAction={onAction} />}
        </div>
      </WorldStage>
    </main>
  );
}
