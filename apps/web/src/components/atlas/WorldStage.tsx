import { createContext, useCallback, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { atlasWorld, type AtlasWorld } from "../../domain/atlas/atlasContent.js";
import { ATLAS_TIERS, GRADE_NAME, continentOf, type AtlasTier } from "../../domain/atlas/atlasContinents.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import "./AtlasPage.css";

/** CSS variables a themed page needs: the world's two colours and the continent's place on the climb (0 = K ... 6 = G6). */
export function themeVars(w: AtlasWorld, tierIndex = 0): CSSProperties {
  return { "--w1": w.c1, "--w2": w.c2, "--g": tierIndex } as CSSProperties;
}

/**
 * A country's progress: a bar filled to the share of questions answered correctly, with its three stars
 * sitting on the bar at 50%, 75% and 100%. A star lights once the bar passes it (and 20 questions are in).
 */
export function StarRow({ stars, percentage }: { stars: number; percentage?: number | null }) {
  const fill = Math.max(0, Math.min(100, percentage ?? 0));
  return (
    <span className="atlas-stars atlas-starbar" role="img" aria-label={`${stars}/3 · ${Math.round(fill)}%`}>
      <span className="atlas-starbar-track">
        <span className="atlas-starbar-fill" style={{ width: `${fill}%` }} />
        {[50, 75, 100].map((at, i) => (
          <span key={at} className={i + 1 <= stars ? "atlas-star atlas-star--on" : "atlas-star"} style={{ left: `${at}%` }} aria-hidden="true">
            ★
          </span>
        ))}
      </span>
    </span>
  );
}

/** A circular progress ring (0-1) with something in its middle. */
export function Ring({ value, children }: { value: number; children?: ReactNode }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <span className="atlas-ring" style={{ "--p": `${pct}%` } as CSSProperties}>
      <span className="atlas-ring-inner">{children}</span>
    </span>
  );
}

/** Drifting scenery behind a themed page; purely decorative and still under reduced motion. */
export function Scenery({ items }: { items: string[] }) {
  return (
    <div className="atlas-scenery" aria-hidden="true">
      {[...items, ...items].map((s, i) => (
        <span key={i} style={{ "--i": i } as CSSProperties}>
          {s}
        </span>
      ))}
    </div>
  );
}

type Outcome = "correct" | "wrong" | null;
const OutcomeContext = createContext<(outcome: Outcome) => void>(() => {});

/** An activity reports how the current question went; the mascot of the stage around it reacts. No-op outside a stage. */
export function useReportOutcome(outcome: Outcome): void {
  const report = useContext(OutcomeContext);
  useEffect(() => {
    report(outcome);
  }, [outcome, report]);
}

export interface WorldStageProps {
  /** Mathematics topic id of the activity (`"fr"`). */
  topic: string;
  /** Grade tier of the activity (`"G1"`). */
  tier: string;
  children: ReactNode;
  /** Fill the whole page under the top bar (atlas activity pages) instead of sitting in a rounded panel. */
  bleed?: boolean;
}

/**
 * 080 Explorer Atlas: the activity page wears the world and continent it belongs to: sky, pattern and
 * drifting scenery of the world, a mascot that cheers or winces at each answer, and a way back to
 * the continent. An unknown topic renders the children untouched.
 */
export function WorldStage({ topic, tier, children, bleed = false }: WorldStageProps) {
  const { t, lang } = useTranslation();
  const world = atlasWorld(topic);
  const [mood, setMood] = useState<{ kind: "cheer" | "oops" | null; n: number }>({ kind: null, n: 0 });
  const report = useCallback((outcome: Outcome) => {
    if (outcome !== null) setMood((m) => ({ kind: outcome === "correct" ? "cheer" : "oops", n: m.n + 1 }));
  }, []);
  useEffect(() => {
    if (mood.kind === null) return;
    const id = window.setTimeout(() => setMood((m) => ({ ...m, kind: null })), 1000);
    return () => window.clearTimeout(id);
  }, [mood.n, mood.kind]);

  if (world === undefined) return <>{children}</>;
  const g = Math.max(0, ATLAS_TIERS.indexOf(tier as AtlasTier));
  const land = continentOf(world.id, tier);
  const landName = land.name[lang];
  const gradeName = GRADE_NAME[tier as AtlasTier]?.[lang] ?? tier;
  return (
    <OutcomeContext.Provider value={report}>
      <div className={`world-stage${bleed ? " world-stage--bleed" : ""}`} data-pattern={world.pattern} style={themeVars(world, g)}>
        <Scenery items={[land.emblem, ...world.scenery.slice(0, 3)]} />
        <div className="world-stage-head">
          <span key={mood.n} className={`world-mascot${mood.kind === "cheer" ? " is-cheer" : mood.kind === "oops" ? " is-oops" : ""}`} aria-hidden="true">
            {world.mascot}
            {mood.kind === "cheer" && <span className="spark">✨</span>}
          </span>
          <div className="world-stage-title">
            <strong>
              {world.emblem} {world.name[lang]}
            </strong>
            <span>
              {land.emblem} {landName} · {gradeName}
            </span>
          </div>
          <Link className="world-stage-back" to={`/${lang}/mathematics/${world.slug}/${tier.toLowerCase()}`}>
            ← {t("atlas.backToLand")}
          </Link>
        </div>
        {children}
      </div>
    </OutcomeContext.Provider>
  );
}
