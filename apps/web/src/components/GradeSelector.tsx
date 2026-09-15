const GRADES: ("P" | 1 | 2 | 3 | 4 | 5)[] = ["P", 1, 2, 3, 4, 5];

export interface GradeSelectorProps {
  currentGrade: "P" | 1 | 2 | 3 | 4 | 5 | null;
  onSelect: (grade: "P" | 1 | 2 | 3 | 4 | 5) => void;
}

/**
 * Lets a parent set or change the active child's school grade (012-progression-radar-chart
 * FR-001/FR-002; "P" added by 017-baseline-mastery-tracking for the pre-school baseline tier).
 * Renders the same control whether or not a grade is already set — the caller decides whether to
 * show it as a blocking prompt or a small "change grade" affordance. Dual-purpose since
 * 019-per-topic-grade-progression: rendered both by `ProfileManager` (main profile-management
 * flow, where this feature requires the school grade to be settable) and by `AdvancementReport`
 * (Parent Area, where selecting it also filters the progression radar). Both read/write the same
 * `ChildProfile.currentGrade` via `useChildGrade` — this is the child's "School Grade", distinct
 * from any topic's own auto-adapted current grade (see 019's data-model.md §0).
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
            {grade === "P" ? "P" : `G${grade}`}
          </button>
        ))}
      </div>
    </div>
  );
}
