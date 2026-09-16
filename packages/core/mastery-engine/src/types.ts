export interface GradeMastery {
  competencyId: string;
  grade: number;
  /** "not-started" when fewer than 20 attempts have been recorded at this grade. */
  percentage: number | "not-started";
  /** min(50, total attempts recorded at this competency+grade). */
  attemptsConsidered: number;
  /** true iff percentage is a number >= 80. Always false when percentage is "not-started". */
  mastered: boolean;
}

export interface CompetencyMastery {
  competencyId: string;
  /** Average of every grade's percentage (1..gradeCount), "not-started" grades counted as 0. */
  percentage: number;
  grades: GradeMastery[];
}
