import { useLayoutEffect, useRef, type ReactNode } from "react";

import type { Captain } from "../domain/sea/captain.js";
import { TWO_STARS_FROM } from "../domain/sea/stars.js";
import type { SessionSummary } from "../hooks/usePracticeSession.js";
import { primaryAction, type EndScreenAction } from "../domain/curriculum/navContext.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { Boat } from "./sea/drawings/Captain.js";
import { OwlSays, useSeaFrame } from "./sea/SeaFrame.js";
import { StopStars } from "./sea/SeaIsland.js";

export interface RoundStars {
  /** Stars this round is worth. */
  earned: 1 | 2 | 3;
  /** Of those, how many are new. */
  gained: number;
  /** A creature helped, so three stars were out of reach. */
  helped: boolean;
}

export interface SessionEndScreenProps {
  summary: SessionSummary;
  /** From `endScreenActions()`, in display order. The primary one becomes the owl's yellow button. */
  actions: EndScreenAction[];
  onAction: (action: EndScreenAction) => void;
  /** Absent for a session that does not earn stars. */
  stars?: RoundStars | undefined;
  /** The boat sails from this game's picture to the next one's. */
  way?: { from: string; to: string; captain: Captain } | undefined;
  /** Something special that was won, e.g. a piece of the shell horn. */
  children?: ReactNode;
}

/** 060 US2, 095 FRAME-5: what a child sees when a round ends: the score in plain words, the stars, one next step. */
export function SessionEndScreen({ summary, actions, onAction, stars, way, children }: SessionEndScreenProps) {
  const { t } = useTranslation();
  const primary = primaryAction(actions);
  const frame = useSeaFrame();
  const row = useRef<HTMLDivElement>(null);
  const gained = stars?.gained ?? 0;
  useLayoutEffect(() => frame?.flyStars(row.current, gained), []);

  const percent = summary.total === 0 ? 0 : (summary.correct / summary.total) * 100;
  const say =
    percent < TWO_STARS_FROM ? t("sea.end.kind") : stars?.helped === true ? t("sea.end.helped") : stars?.earned === 3 ? t("sea.end.great") : t("sea.end.good");

  return (
    <div className="sea-end">
      <div className="sea-card">
        <h2 className="sea-end-score">{t("sea.end.score", { correct: summary.correct, total: summary.total })}</h2>
        {stars !== undefined && (
          <div ref={row} className="sea-end-stars">
            <StopStars stars={stars.earned} />
            {gained > 0 && <p>{t("sea.end.earned", { stars: gained })}</p>}
          </div>
        )}
        {children}
        {way !== undefined && (
          <div className={`sea-way${gained > 0 ? " sea-way--later" : ""}`} aria-hidden="true">
            <span className="sea-way-stop">{way.from}</span>
            <span className="sea-way-line">
              <span className="sea-way-boat">
                <Boat look={way.captain} />
              </span>
            </span>
            <span className="sea-way-stop">{way.to}</span>
          </div>
        )}
        <div className="sea-end-actions">
          {actions
            .filter((action) => action !== primary)
            .map((action) => (
              <button key={action.kind} type="button" className="sea-button" onClick={() => onAction(action)}>
                <span aria-hidden="true">{action.icon} </span>
                {t(action.labelKey)}
              </button>
            ))}
        </div>
      </div>
      <OwlSays say={say} action={primary === undefined ? undefined : { label: t(primary.labelKey), onClick: () => onAction(primary) }} />
    </div>
  );
}
