import type { CompetencyMastery, GradeMastery } from "@learncoreskills/mastery-engine";

interface MakeMasteryOptions {
  gradeCount?: number;
  competencyId?: string;
  /** Grades to mark mastered (percentage 95, attemptsConsidered 10). */
  mastered?: number[];
  /** Grades to mark not-started. This is also the default for any grade not otherwise listed. */
  notStarted?: number[];
  /** Grades with a specific attempted-but-possibly-not-mastered percentage. */
  attempted?: { grade: number; percentage: number }[];
}

const DEFAULT_GRADE_COUNT = 5;
const DEFAULT_COMPETENCY_ID = "math.addition.mental";
const MASTERED_PERCENTAGE = 95;
const ATTEMPTS_CONSIDERED = 10;

export function makeMastery(options: MakeMasteryOptions = {}): CompetencyMastery {
  const {
    gradeCount = DEFAULT_GRADE_COUNT,
    competencyId = DEFAULT_COMPETENCY_ID,
    mastered = [],
    attempted = [],
  } = options;

  const grades: GradeMastery[] = Array.from({ length: gradeCount }, (_, i) => {
    const grade = i + 1;
    const attemptedEntry = attempted.find((entry) => entry.grade === grade);
    if (attemptedEntry) {
      return {
        competencyId,
        grade,
        percentage: attemptedEntry.percentage,
        attemptsConsidered: ATTEMPTS_CONSIDERED,
        mastered: attemptedEntry.percentage >= 90,
      };
    }
    if (mastered.includes(grade)) {
      return {
        competencyId,
        grade,
        percentage: MASTERED_PERCENTAGE,
        attemptsConsidered: ATTEMPTS_CONSIDERED,
        mastered: true,
      };
    }
    return {
      competencyId,
      grade,
      percentage: "not-started",
      attemptsConsidered: 0,
      mastered: false,
    };
  });

  const percentage =
    grades.reduce((sum, g) => sum + (g.percentage === "not-started" ? 0 : g.percentage), 0) /
    grades.length;

  return { competencyId, percentage, grades };
}

export function countBy<T>(items: T[], keyFn: (item: T) => number): Record<number, number> {
  const result: Record<number, number> = {};
  for (const item of items) {
    const key = keyFn(item);
    result[key] = (result[key] ?? 0) + 1;
  }
  return result;
}
