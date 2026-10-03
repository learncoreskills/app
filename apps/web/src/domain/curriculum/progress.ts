import type { SyllabusRow } from "./subjectSyllabus.js";

/** Aggregated syllabus-row progress, shown the same way at every level (subject, topic, item list):
 *  `passed` + `notYet` count only tracked rows; a "Reference" row has no status and only swells `total`. */
export interface ProgressCounts {
  passed: number;
  notYet: number;
  total: number;
}

export const EMPTY_PROGRESS: ProgressCounts = { passed: 0, notYet: 0, total: 0 };

export function summarizeRows(rows: SyllabusRow[]): ProgressCounts {
  return {
    passed: rows.filter((row) => row.statusLabel === "Passed").length,
    notYet: rows.filter((row) => row.statusLabel === "Not yet").length,
    total: rows.length,
  };
}

export function addProgress(a: ProgressCounts, b: ProgressCounts): ProgressCounts {
  return { passed: a.passed + b.passed, notYet: a.notYet + b.notYet, total: a.total + b.total };
}
