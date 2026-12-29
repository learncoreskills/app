import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { addProgress, EMPTY_PROGRESS, summarizeRows, type ProgressCounts } from "../domain/curriculum/progress.js";
import { GRADE_TIER } from "../domain/curriculum/subjectSyllabus.js";
import { buildMathematicsSyllabusGrade } from "../domain/curriculum/syllabus.js";
import { useSubjectLoadState } from "./useSubjectLoadState.js";
import { useMasterySignals } from "./useMasterySignals.js";

/** The child's Mathematics progress summed over every grade — the subject-level counterpart of the
 *  per-topic and per-item counts shown deeper in. Subscribes to the subject load so it recomputes
 *  once the (async) mathematics module has filled `allCompetencies`. */
export function useMathematicsProgress(childId: string | null): ProgressCounts {
  useSubjectLoadState("math");
  const readMasterySignals = useMasterySignals();
  if (childId === null) return EMPTY_PROGRESS;
  const signals = readMasterySignals(childId);
  return Object.values(GRADE_TIER).reduce(
    (sum, tier) => addProgress(sum, summarizeRows(buildMathematicsSyllabusGrade(signals, allCompetencies, tier, () => {}).rows)),
    EMPTY_PROGRESS,
  );
}
