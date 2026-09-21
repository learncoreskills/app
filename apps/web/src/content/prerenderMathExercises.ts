import { loadMathExercisesForPrerender } from "./loadMathExercisesForPrerender.js";
import type { ExerciseDefinition } from "../domain/session/exerciseRegistry.js";

/**
 * someimprovements.md (#8): mathematics's real exercise list, for `seo/routes.ts`'s
 * `activityRoutes()` — populated only by the prerender script (`prerenderEntry.ts` calls
 * `ensureMathExercisesLoadedForPrerender` before `allRoutes()`, the same shape as
 * `content/index.ts`'s `blogPosts`/`ensureBlogPostsLoaded`). Never populated in the browser: the
 * live app reads `domain/session/exerciseRegistry.ts`'s own `exercises` (kept in sync with the
 * runtime subject loader) instead, so this array staying empty client-side is expected, not a bug.
 */
export const prerenderMathExercises: ExerciseDefinition[] = [];

let loadPromise: Promise<void> | undefined;

export function ensureMathExercisesLoadedForPrerender(baseUrl: string): Promise<void> {
  if (loadPromise === undefined) {
    loadPromise = loadMathExercisesForPrerender(baseUrl).then((exercises) => {
      prerenderMathExercises.splice(0, prerenderMathExercises.length, ...exercises);
    });
  }
  return loadPromise;
}

/** Test-only: clears the cached fetch and the shared array between test cases/files, mirroring
 *  content/index.ts's resetBlogPostsForTests. */
export function resetMathExercisesForTests(): void {
  loadPromise = undefined;
  prerenderMathExercises.splice(0, prerenderMathExercises.length);
}
