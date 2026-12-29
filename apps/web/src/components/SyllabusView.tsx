import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import type { Language } from "@learncoreskills/preferences";

import type { SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { resolveContent } from "../i18n/contentStrings.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { subjectSkillPath } from "../domain/curriculum/subjectPaths.js";
import { urlSlugForRow, type SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";

/** someimprovements.md #13: `SyllabusRow.statusLabel` is always the English literal
 *  "Passed"/"Not yet"/"Reference" (a discriminant used elsewhere for its `statusIcon`/CSS-class
 *  logic, e.g. `row.statusLabel === "Passed"` below) — translated only for display here, via the
 *  `syllabusView.status.*` content keys. */
export function statusText(
  statusLabel: SyllabusRow["statusLabel"],
  lang: ReturnType<typeof useTranslation>["lang"],
): string {
  const key =
    statusLabel === "Passed"
      ? "syllabusView.status.passed"
      : statusLabel === "Not yet"
        ? "syllabusView.status.notYet"
        : "syllabusView.status.reference";
  return resolveContent(key, lang, statusLabel);
}

/** The non-gating skill label ("introduce-only", "bridge", "explore") for display (057). */
export function skillLabelText(
  label: NonNullable<SyllabusRow["skillLabel"]>,
  lang: ReturnType<typeof useTranslation>["lang"],
): string {
  return resolveContent(`syllabus.skillLabel.${label}`, lang, label);
}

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
  /** someimprovements.md (#8b) / 041-syllabus-grade-url-structure: needed to build each row's own
   *  grade-scoped `/:id/:grade/syllabus/:slug.html` link (its title is now that link's text) —
   *  lang/subjectId/grade aren't derivable from a `SyllabusRow` itself. */
  lang: Language;
  subjectId: string;
  grade: SkillsFrameworkTier;
  /** Search/filter controls rendered between the progress header and the list. */
  toolbar?: ReactNode;
  /** True when `rows` was narrowed by a search/filter, so an empty list reads "no matches"
   *  rather than "no competencies defined". */
  filtered?: boolean;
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
export function SyllabusView({
  rows,
  passedTotal,
  onRandomSelect,
  highlightedRowId,
  lang,
  subjectId,
  grade,
  toolbar,
  filtered,
}: SyllabusViewProps) {
  const { t } = useTranslation();

  // someimprovements.md (#8): a /subjects/:id/:slug.html deep link should actually bring the
  // linked row into view, not just color it — otherwise a long grade list could leave it below
  // the fold with no visible sign the link did anything.
  useEffect(() => {
    if (highlightedRowId === undefined) return;
    const element = document.getElementById(`syllabus-entry-${highlightedRowId}`);
    // jsdom (this component's own test environment) doesn't implement scrollIntoView at all —
    // guard its presence rather than assume every DOM implementation has it.
    if (typeof element?.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedRowId]);

  return (
    <div className="card syllabus-view">
      {passedTotal !== undefined && (
        <div className="syllabus-view-header">
          <span className="syllabus-view-subtitle">
            {t("syllabusView.passedTotal", {
              passed: passedTotal.passed,
              total: passedTotal.total,
            })}
          </span>
          <span className="syllabus-progress" aria-hidden="true">
            <span
              className="syllabus-progress-fill"
              style={{
                width: `${passedTotal.total === 0 ? 0 : (passedTotal.passed / passedTotal.total) * 100}%`,
              }}
            />
          </span>
        </div>
      )}
      {toolbar}
      {rows.length === 0 ? (
        <p className="syllabus-empty-state">
          {filtered === true ? t("subjectPage.noResults") : t("syllabusView.emptyState")}
        </p>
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
                <Link
                  to={`/${lang}${subjectSkillPath(subjectId, grade, row.topic, urlSlugForRow(row))}`}
                  className="syllabus-entry-label syllabus-entry-label-link"
                  aria-label={t("syllabusView.openPageAriaLabel", {
                    label: row.title ?? row.label,
                  })}
                >
                  {row.title ?? row.label}
                </Link>
                {row.skillLabel !== undefined && (
                  <span className="syllabus-entry-tag" data-label={row.skillLabel}>
                    {skillLabelText(row.skillLabel, lang)}
                  </span>
                )}
                {row.skillId === undefined && (
                  <span
                    className={`syllabus-entry-status syllabus-entry-status-${row.statusLabel === "Passed" ? "passed" : row.statusLabel === "Not yet" ? "not-yet" : "reference"}`}
                  >
                    {statusText(row.statusLabel, lang)}
                  </span>
                )}
                {row.score !== undefined && (
                  <span className="syllabus-entry-score">
                    {t("syllabusView.scorePercent", {
                      percent: Math.round(
                        row.score.percentage ??
                          (row.score.total === 0 ? 0 : (row.score.correct / row.score.total) * 100),
                      ),
                    })}
                    <SkillScoreInfo row={row} />
                  </span>
                )}
              </div>
              {row.title !== undefined && <p className="syllabus-entry-description">{row.label}</p>}
              <div className="syllabus-entry-activities">
                {row.activities.length === 0 ? (
                  (row.plannedActivities?.length ?? 0) > 0 ? null : <span className="syllabus-entry-coming-soon">{t("syllabusView.comingSoon")}</span>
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
                        {activity.decision !== undefined && (
                          <span className="syllabus-activity-tag" data-decision={activity.decision}>
                            {resolveContent(`syllabus.decision.${activity.decision}`, lang, activity.decision)}
                          </span>
                        )}
                        {activity.alsoIn !== undefined && (
                          <span className="syllabus-activity-also-in">
                            {resolveContent("syllabus.alsoIn", lang, "Also in")} {activity.alsoIn}
                          </span>
                        )}
                        {activity.score !== undefined && (
                          <span className="syllabus-activity-score">
                            {t("syllabusView.scoreFraction", {
                              correct: activity.score.correct,
                              total: activity.score.total,
                            })}
                          </span>
                        )}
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
              {row.plannedActivities !== undefined && row.plannedActivities.length > 0 && (
                <div className="syllabus-entry-activities syllabus-entry-planned">
                  {row.plannedActivities.map((planned) => (
                    <div
                      key={planned.slug}
                      className="syllabus-activity-chip syllabus-activity-planned"
                      aria-disabled="true"
                      data-planned={planned.slug}
                    >
                      <span className="syllabus-entry-coming-soon">{resolveContent("syllabus.planned", lang, "Coming soon")}</span> {planned.idea}
                    </div>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Small ⓘ popover explaining that a skill's score is the weighted average of its activities (054). */
function SkillScoreInfo({ row }: { row: SyllabusRow }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const label = row.title ?? row.label;
  return (
    <span className="skill-score-info">
      <button
        type="button"
        className="skill-score-info-button"
        aria-expanded={open}
        aria-label={t("syllabusView.scoreInfoAriaLabel", { label })}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
      >
        i
      </button>
      {open && (
        <span role="note" className="skill-score-info-popover">
          <strong>{t("syllabusView.scoreInfoTitle")}</strong>
          <span>{t("syllabusView.scoreInfoIntro")}</span>
          <ul>
            {row.activities.map((a) => (
              <li key={a.key}>
                {t("syllabusView.scoreInfoRow", {
                  label: a.label,
                  weight: a.weight ?? 1,
                  score:
                    a.score?.percentage !== undefined
                      ? t("syllabusView.scorePercent", { percent: Math.round(a.score.percentage) })
                      : t("syllabusView.scoreInfoNotStarted"),
                })}
              </li>
            ))}
          </ul>
        </span>
      )}
    </span>
  );
}
