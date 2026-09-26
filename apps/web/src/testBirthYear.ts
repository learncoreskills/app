import { isValidBirthYear } from "@learncoreskills/profiles";

/**
 * Test helper (044-birth-year-grade): the birth year that derives to the given school grade today
 * ("P" = pre-school, i.e. a derived grade of 0), so tests stay correct whatever the current date.
 */
export function birthYearForGrade(grade: "P" | 1 | 2 | 3 | 4 | 5): number {
  const now = new Date();
  const schoolYearStart = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const year = schoolYearStart - 5 - (grade === "P" ? 0 : grade);
  if (!isValidBirthYear(year)) throw new Error(`no valid birth year for grade ${grade}`);
  return year;
}
