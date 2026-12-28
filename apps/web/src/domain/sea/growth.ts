/**
 * Growing (095 QUEST-5): every creature of the child has six looks, one more for each finished grade. It follows what the
 * child has finished, not age or school grade, and never goes back. The power stays the same.
 */
export type Look = 1 | 2 | 3 | 4 | 5 | 6;
export const LOOKS: readonly Look[] = [1, 2, 3, 4, 5, 6];

export const isLook = (v: unknown): v is Look => LOOKS.includes(v as Look);

/** The look after so many finished grades; complete after five. */
export function lookFor(finishedGrades: number): Look {
  return LOOKS[Math.min(Math.max(0, finishedGrades), LOOKS.length - 1)]!;
}

/** Looks 3 and 5 are real evolutions, with a new shape; the others add details to the same shape. */
export const isNewShape = (look: Look): boolean => look === 3 || look === 5;
