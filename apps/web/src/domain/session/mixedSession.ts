import {
  exercises,
  getExerciseByKey,
  type Grade,
  type NormalizedSession,
} from "./exerciseRegistry.js";

const SESSION_LENGTH = 10;

/** One checked operation + the grade its questions should be generated at (data-model.md §3). */
export interface PracticeSessionSelection {
  exerciseKey: string;
  grade: Grade;
}

/**
 * Deterministic seeded PRNG (mulberry32) — same pattern used locally by every exercise package
 * (research.md #3), kept local here rather than shared across packages for the same reason.
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Allocates SESSION_LENGTH questions round-robin across `selections`, in `exercises`' fixed
 * order — one question per selection per pass, cycling until the total is reached (research.md
 * #2). No selection is ever allocated 0; earlier-ordered selections get any remainder.
 */
function allocateCounts(selections: PracticeSessionSelection[]): Map<string, number> {
  const counts = new Map<string, number>(selections.map((s) => [s.exerciseKey, 0]));
  let assigned = 0;
  while (assigned < SESSION_LENGTH) {
    for (const selection of selections) {
      if (assigned >= SESSION_LENGTH) break;
      counts.set(selection.exerciseKey, (counts.get(selection.exerciseKey) ?? 0) + 1);
      assigned += 1;
    }
  }
  return counts;
}

/**
 * Deterministic: same (selections, seed) always returns a deep-equal NormalizedSession with
 * exactly SESSION_LENGTH questions total (contracts/mixed-session-composer.api.md). Throws if
 * `selections` is empty or contains a duplicate exerciseKey.
 */
export function composeMixedSession(
  selections: PracticeSessionSelection[],
  seed: number,
): NormalizedSession {
  if (selections.length === 0) {
    throw new Error("composeMixedSession: selections must not be empty");
  }
  const uniqueKeys = new Set(selections.map((s) => s.exerciseKey));
  if (uniqueKeys.size !== selections.length) {
    throw new Error("composeMixedSession: selections must not contain a duplicate exerciseKey");
  }

  // Fixed order matches `exercises` (addition, subtraction, multiplication, division), filtered
  // to the checked ones — not the caller-supplied order — so allocation/interleaving is
  // deterministic regardless of how the caller happened to list its selections.
  const orderedSelections = exercises
    .map((e) => selections.find((s) => s.exerciseKey === e.key))
    .filter((s): s is PracticeSessionSelection => s !== undefined);

  // 029-independent-deployment: `exercises` is now a runtime-loaded live view (subjectLoader.ts)
  // rather than a static import, so it can legitimately be empty (subject not yet loaded) even
  // when `selections` is non-empty. allocateCounts' round-robin loop assumes at least one matched
  // selection to make progress each pass — failing fast here turns "would hang forever" into a
  // clear, immediate error instead.
  if (orderedSelections.length === 0) {
    throw new Error(
      "composeMixedSession: none of the given selections matched a currently-loaded exercise",
    );
  }

  const counts = allocateCounts(orderedSelections);

  const slices = orderedSelections.flatMap((selection) => {
    const exercise = getExerciseByKey(selection.exerciseKey);
    const session = exercise.createSession(selection.grade, seed);
    const count = counts.get(selection.exerciseKey) ?? 0;
    return session.questions.slice(0, count);
  });

  // Single-selection sessions are already in the right order and have nothing to interleave —
  // skip the shuffle so this case is exactly today's single-operation session (parity guarantee,
  // spec.md SC-002, contracts/mixed-session-composer.api.md).
  const questions = orderedSelections.length === 1 ? slices : shuffle(slices, seed);

  // NormalizedSession.grade is a single-operation vestige — nothing reads it once a session has
  // more than one operation (each question already carries its own `.grade` via NormalizedQuestion,
  // which is what actually matters for display/mastery). Kept only to satisfy the existing type;
  // the first selection's grade in fixed operation order is as good a placeholder as any.
  return { grade: orderedSelections[0]!.grade, questions };
}

function shuffle<T>(items: T[], seed: number): T[] {
  const rng = createRng(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
