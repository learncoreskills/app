import { useTranslation } from "../i18n/useTranslation.js";

const GRADES: ("P" | 1 | 2 | 3 | 4 | 5)[] = ["P", 1, 2, 3, 4, 5];

export interface GradeSelectorProps {
  currentGrade: "P" | 1 | 2 | 3 | 4 | 5 | null;
  onSelect: (grade: "P" | 1 | 2 | 3 | 4 | 5) => void;
  /** Text shown above the options while no grade is selected yet. Defaults to the Parent Area's progression-chart framing. */
  unsetPrompt?: string;
}

/**
 * Lets a parent set or change a child's school grade (012-progression-radar-chart FR-001/FR-002;
 * "P" added by 017-baseline-mastery-tracking for the pre-school baseline tier). Renders the same
 * control whether or not a grade is already set — the caller decides whether to show it as a
 * blocking prompt or a small "change grade" affordance. Rendered both by `ProfileManager` (child
 * creation, where a parent picks the new child's grade before it's created) and by
 * `AdvancementReport` (Parent Area, where changing it also filters the progression radar and
 * updates the persisted `ChildProfile.currentGrade` via `useChildGrade`) — this is the child's
 * "School Grade", distinct from any topic's own auto-adapted current grade (see 019's
 * data-model.md §0).
 */
export function GradeSelector({ currentGrade, onSelect, unsetPrompt }: GradeSelectorProps) {
  const { t } = useTranslation();
  const resolvedUnsetPrompt = unsetPrompt ?? t("gradeSelector.unsetPrompt");

  return (
    <div className="card grade-selector" aria-label={t("gradeSelector.currentGradeAriaLabel")}>
      <p>{currentGrade === null ? resolvedUnsetPrompt : t("gradeSelector.currentGradeLabel")}</p>
      <div
        className="grade-selector-options"
        role="radiogroup"
        aria-label={t("gradeSelector.gradeRadiogroupAriaLabel")}
      >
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
