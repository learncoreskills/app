/**
 * A friend's steps (097 FR-5): one per grade, maternelle to grade 6. The last grade an island has always gives the
 * fully grown friend. Three shapes are drawn, with details added at the steps between (FR-6).
 */
export type Look = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const LOOKS: readonly Look[] = [1, 2, 3, 4, 5, 6, 7];
const FULL: Look = 7;

export const isLook = (v: unknown): v is Look => LOOKS.includes(v as Look);

/** The step for a finished grade: its place from maternelle, or the last step when the island goes no further. */
export function lookAt(gradeIndex: number, isLastOfIsland: boolean): Look {
  return isLastOfIsland ? FULL : LOOKS[Math.min(Math.max(0, gradeIndex), LOOKS.length - 1)]!;
}

/** Which of the three shapes a step is drawn with, and whether it wears the details. */
export const DRAWN: Record<Look, { form: 0 | 1 | 2; details: boolean }> = {
  1: { form: 0, details: false },
  2: { form: 0, details: true },
  3: { form: 1, details: false },
  4: { form: 1, details: true },
  5: { form: 1, details: true },
  6: { form: 2, details: false },
  7: { form: 2, details: true },
};
