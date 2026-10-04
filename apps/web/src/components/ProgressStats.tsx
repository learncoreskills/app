import { progressPercent, type ProgressCounts } from "../domain/curriculum/progress.js";
import { useTranslation } from "../i18n/useTranslation.js";

export interface ProgressStatsProps {
  counts: ProgressCounts;
  /** "sm" for list tiles (topics), "md" for the larger subject card. */
  size?: "sm" | "md";
}

/** Passed / not-yet / total chips plus a progress bar — the one readout shared by the subject card,
 *  the topic tiles and the topic page header, so the three levels read alike. */
export function ProgressStats({ counts, size = "md" }: ProgressStatsProps) {
  const { t } = useTranslation();
  const percent = progressPercent(counts);
  return (
    <div className={`progress-stats progress-stats-${size}`}>
      <div className="progress-stats-chips">
        <span className="progress-stats-chip progress-stats-passed">✓ {t("progressStats.passed", { count: counts.passed })}</span>
        <span className="progress-stats-chip progress-stats-not-yet">○ {t("progressStats.notYet", { count: counts.notYet })}</span>
        <span className="progress-stats-chip progress-stats-total">{t("subjectPage.topicSkillCount", { count: counts.total })}</span>
      </div>
      {counts.scoreSum > 0 && (
        <span className="progress-stats-percent">{t("syllabusView.scorePercent", { percent })}</span>
      )}
      <span className="syllabus-progress" aria-hidden="true">
        <span className="syllabus-progress-fill" style={{ width: `${percent}%` }} />
      </span>
    </div>
  );
}
