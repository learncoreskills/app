import { useTranslation } from "../i18n/useTranslation.js";
import type { SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";

export interface SyllabusViewProps {
  rows: SyllabusRow[];
  gradeLabel: string;
  onPrevGrade: () => void;
  onNextGrade: () => void;
  hasPrevGrade: boolean;
  hasNextGrade: boolean;
  onRandomSelect?: (row: SyllabusRow) => void;
  /** Shown in the header subtitle only when present — Mathematics passes it, reference pages
   *  don't, since "Reference" rows have no Passed/Not-yet count to show (025-subject-syllabus-pages). */
  passedTotal?: { passed: number; total: number };
}

/**
 * Renders one grade's worth of syllabus rows (024-syllabus-competency-score, generalized by
 * 025-subject-syllabus-pages to a shared `SyllabusRow[]` shape so both Mathematics's
 * competency-backed rows and every other subject's static reference rows share identical
 * markup/CSS). Each row is a non-interactive summary (label + status/summary line) with a
 * sub-line of clickable activity chips underneath — clicking a chip, or the Random chip when a
 * row has more than one activity, opens the existing practice/session flow. A row with no
 * matching exercise shows "Coming soon" instead of any chip. Previous/next grade controls are
 * disabled (not hidden) at the lowest/highest defined grade, keeping the layout consistent.
 */
export function SyllabusView({
  rows,
  gradeLabel,
  onPrevGrade,
  onNextGrade,
  hasPrevGrade,
  hasNextGrade,
  onRandomSelect,
  passedTotal,
}: SyllabusViewProps) {
  const { t } = useTranslation();
  return (
    <div className="card syllabus-view">
      <div className="syllabus-view-header">
        <button
          type="button"
          className="btn-ghost syllabus-nav-btn"
          onClick={onPrevGrade}
          disabled={!hasPrevGrade}
        >
          <span aria-hidden="true">◀</span> {t("syllabusView.previousGrade")}
        </button>
        <div className="syllabus-view-title">
          <h2 className="card-title">{gradeLabel}</h2>
          {passedTotal !== undefined && (
            <span className="syllabus-view-subtitle">
              {t("syllabusView.passedTotal", { passed: passedTotal.passed, total: passedTotal.total })}
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn-ghost syllabus-nav-btn"
          onClick={onNextGrade}
          disabled={!hasNextGrade}
        >
          {t("syllabusView.nextGrade")} <span aria-hidden="true">▶</span>
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="syllabus-empty-state">{t("syllabusView.emptyState")}</p>
      ) : (
        <ul className="syllabus-entry-list">
          {rows.map((row) => (
            <li key={row.id} className="syllabus-entry">
              <div className="syllabus-entry-summary">
                {row.statusIcon !== null && (
                  <span
                    className={`syllabus-entry-status-icon syllabus-entry-status-icon-${row.statusLabel === "Passed" ? "passed" : "not-yet"}`}
                    aria-hidden="true"
                  >
                    {row.statusIcon}
                  </span>
                )}
                <span className="syllabus-entry-label">{row.label}</span>
                <span
                  className={`syllabus-entry-status syllabus-entry-status-${row.statusLabel === "Passed" ? "passed" : row.statusLabel === "Not yet" ? "not-yet" : "reference"}`}
                >
                  {row.statusLabel}
                </span>
              </div>
              <div className="syllabus-entry-activities">
                {row.activities.length === 0 ? (
                  <span className="syllabus-entry-coming-soon">{t("syllabusView.comingSoon")}</span>
                ) : (
                  <>
                    {row.activities.map((activity) => (
                      <button
                        key={activity.key}
                        type="button"
                        className="syllabus-activity-chip"
                        onClick={activity.onSelect}
                      >
                        <span aria-hidden="true">{activity.icon}</span> {activity.label}
                      </button>
                    ))}
                    {row.allowRandom && (
                      <button
                        type="button"
                        className="syllabus-activity-chip syllabus-activity-random"
                        onClick={() => onRandomSelect?.(row)}
                      >
                        <span aria-hidden="true">🎲</span> {t("syllabusView.random")}
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
