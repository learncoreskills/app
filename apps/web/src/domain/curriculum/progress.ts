import type { SyllabusRow } from "./subjectSyllabus.js";

/** Aggregated syllabus-row progress, shown the same way at every level (subject, topic, item list):
 *  `passed` + `notYet` count only tracked rows; a "Reference" row has no status and only swells `total`. */
export interface ProgressCounts {
  passed: number;
  notYet: number;
  total: number;
  /** Sum of each row's skill percentage (0–100; an unscored row counts 0), so progress % = scoreSum / total. */
  scoreSum: number;
  /** 057 FR-011: rows with no built activity yet. They count in `total` but never in the percentage. */
  noActivities?: number;
}

export const EMPTY_PROGRESS: ProgressCounts = { passed: 0, notYet: 0, total: 0, scoreSum: 0 };

export function rowPercentage(row: SyllabusRow): number {
  const { score } = row;
  if (score === undefined) return 0;
  return score.percentage ?? (score.total === 0 ? 0 : (score.correct / score.total) * 100);
}

/** Average skill percentage (0–100) over all rows counted in `counts`. */
export function progressPercent(counts: ProgressCounts): number {
  const scored = counts.total - (counts.noActivities ?? 0);
  return scored <= 0 ? 0 : Math.round(counts.scoreSum / scored);
}

export function summarizeRows(rows: SyllabusRow[]): ProgressCounts {
  return {
    passed: rows.filter((row) => row.statusLabel === "Passed").length,
    notYet: rows.filter((row) => row.statusLabel === "Not yet").length,
    total: rows.length,
    scoreSum: rows.reduce((sum, row) => sum + rowPercentage(row), 0),
    ...(rows.some((row) => row.noActivitiesYet) ? { noActivities: rows.filter((row) => row.noActivitiesYet).length } : {}),
  };
}

export function addProgress(a: ProgressCounts, b: ProgressCounts): ProgressCounts {
  return { passed: a.passed + b.passed, notYet: a.notYet + b.notYet, total: a.total + b.total, scoreSum: a.scoreSum + b.scoreSum, ...((a.noActivities ?? 0) + (b.noActivities ?? 0) > 0 ? { noActivities: (a.noActivities ?? 0) + (b.noActivities ?? 0) } : {}) };
}
