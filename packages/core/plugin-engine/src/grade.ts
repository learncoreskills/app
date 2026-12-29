import type { Competency } from "@learncoreskills/competency-model";

/**
 * True iff grade is an integer within the competency's own 1..gradeCount scale. Pure, never
 * throws. Plugins call this as the first line of generateQuestion to reject a grade their
 * competency doesn't define, rather than inventing their own scale.
 */
export function isValidGrade(competency: Competency, grade: number): boolean {
  return Number.isInteger(grade) && grade >= 1 && grade <= competency.gradeCount;
}
