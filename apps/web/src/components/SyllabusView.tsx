import { useEffect } from "react";

import { useTranslation } from "../i18n/useTranslation.js";
import type { SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";

export interface SyllabusViewProps {
  rows: SyllabusRow[];
  onRandomSelect?: (row: SyllabusRow) => void;
  /** Shown as a subtitle only when present — Mathematics passes it, reference pages
   *  don't, since "Reference" rows have no Passed/Not-yet count to show (025-subject-syllabus-pages). */
  passedTotal?: { passed: number; total: number };
  /** someimprovements.md (#8): the row whose own crawlable URL (`/subjects/:id/:slug.html`) opened
   *  this page — visually distinguished so a visitor arriving from that link can find it in the
   *  full grade list, instead of landing on an identical-looking page with no indication their
   *  specific link was honored. */
  highlightedRowId?: string;
}

/**
 * Renders one grade's worth of syllabus rows (024-syllabus-competency-score, generalized by
 * 025-subject-syllabus-pages to a shared `SyllabusRow[]` shape so both Mathematics's
 * competency-backed rows and every other subject's static reference rows share identical
 * markup/CSS). Each row is a non-interactive summary (label + status/summary line) with a
 * sub-line of clickable activity chips underneath — clicking a chip, or the Random chip when a
 * row has more than one activity, opens the existing practice/session flow. A row with no
 * matching exercise shows "Coming soon" instead of any chip.
 * someimprovements.md (#7): the grade label + previous/next grade controls that used to live in
 * this view's own header now live once in SubjectPracticePage, above both tabs, since grade
 * selection now drives Activity too — this view keeps only the passedTotal subtitle.
 */
export function SyllabusView({ rows, passedTotal, onRandomSelect, highlightedRowId }: SyllabusViewProps) {
  const { t } = useTranslation();

  // someimprovements.md (#8): a /subjects/:id/:slug.html deep link should actually bring the
  // linked row into view, not just color it — otherwise a long grade list could leave it below
  // the fold with no visible sign the link did anything.
  useEffect(() => {
    if (highlightedRowId === undefined) return;
    document
      .getElementById(`syllabus-entry-${highlightedRowId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightedRowId]);

  return (
    <div className="card syllabus-view">
      {passedTotal !== undefined && (
        <div className="syllabus-view-header">
          <span className="syllabus-view-subtitle">
            {t("syllabusView.passedTotal", { passed: passedTotal.passed, total: passedTotal.total })}
          </span>
        </div>
      )}
      {rows.length === 0 ? (
        <p className="syllabus-empty-state">{t("syllabusView.emptyState")}</p>
      ) : (
        <ul className="syllabus-entry-list">
          {rows.map((row) => (
            <li
              key={row.id}
              id={`syllabus-entry-${row.id}`}
              className={`syllabus-entry${row.id === highlightedRowId ? " syllabus-entry-highlighted" : ""}`}
            >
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
