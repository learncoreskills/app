import { syllabus } from "@learncoreskills/subject-math";

import { setPrerenderSyllabus, type SyllabusData } from "../domain/curriculum/topics.js";

/** Test helper: hands the real detailed syllabus (057) to the prerender override, so route-building
 *  tests that run without a loaded mathematics module get topic-nested Mathematics paths.
 *  Undo with `setPrerenderSyllabus(undefined)` (or `resetMathExercisesForTests()`). */
export function seedMathSyllabusForTests(): void {
  setPrerenderSyllabus(syllabus as unknown as SyllabusData);
}
