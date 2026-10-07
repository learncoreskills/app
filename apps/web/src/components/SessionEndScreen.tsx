import type { SessionSummary } from "../hooks/usePracticeSession.js";
import { primaryAction, type EndScreenAction } from "../domain/curriculum/navContext.js";
import { useTranslation } from "../i18n/useTranslation.js";
import "./SessionEndScreen.css";

export interface SessionEndScreenProps {
  summary: SessionSummary;
  /** From `endScreenActions()`, in display order. */
  actions: EndScreenAction[];
  onAction: (action: EndScreenAction) => void;
}

/** 060 US2: what a child sees when an activity ends: stars, then one clear next step. */
export function SessionEndScreen({ summary, actions, onAction }: SessionEndScreenProps) {
  const { t } = useTranslation();
  const primary = primaryAction(actions);
  return (
    <div className="card session-end">
      <p className="session-end-stars" role="status">
        <span aria-hidden="true">⭐ </span>
        {t("endScreen.starsSummary", { earned: summary.correct, total: summary.total })}
      </p>
      <div className="session-end-actions">
        {actions.map((action) => (
          <button
            key={action.kind}
            type="button"
            className={`btn session-end-action${action === primary ? " session-end-primary" : " btn-ghost"}`}
            onClick={() => onAction(action)}
          >
            <span aria-hidden="true">{action.icon} </span>
            {t(action.labelKey)}
          </button>
        ))}
      </div>
    </div>
  );
}
