const GRADES: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];

export interface GradeSelectorProps {
  currentGrade: 1 | 2 | 3 | 4 | 5 | null;
  onSelect: (grade: 1 | 2 | 3 | 4 | 5) => void;
}

/**
 * Lets a parent set or change the active child's current grade (012-progression-radar-chart
 * FR-001/FR-002). Renders the same control whether or not a grade is already set — the caller
 * (AdvancementReport) decides whether to show it as a blocking prompt or a small "change grade"
 * affordance above the radar charts.
 */
export function GradeSelector({ currentGrade, onSelect }: GradeSelectorProps) {
  return (
    <div className="card grade-selector" aria-label="Current grade">
      <p>
        {currentGrade === null
          ? "Set your child's current grade to see their progression chart:"
          : "Current grade:"}
      </p>
      <div className="grade-selector-options" role="radiogroup" aria-label="Grade">
        {GRADES.map((grade) => (
          <button
            key={grade}
            type="button"
            role="radio"
            className="grade-selector-option"
            aria-checked={currentGrade === grade}
            aria-pressed={currentGrade === grade}
            onClick={() => onSelect(grade)}
          >
            {`G${grade}`}
          </button>
        ))}
      </div>
    </div>
  );
}
