import { isCompatible, type SubjectManifest, type SubjectModule } from "@learncoreskills/subject-contract";

import { FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION } from "../domain/session/subjectLoader.js";
import type { ExerciseDefinition } from "../domain/session/exerciseRegistry.js";

const MATH_SUBJECT_ID = "math";

interface MathSubjectModuleShape extends SubjectModule {
  exercises: ExerciseDefinition[];
}

/** someimprovements.md (#8): Mathematics's real exercise list, for the prerender script's route
 *  generation only (seo/routes.ts's activityRoutes()) — mirrors content/loadBlog.ts's own
 *  prerender-time fetch of blog's deployed index.json (029-independent-deployment Decision 6),
 *  rather than statically importing the vendored @learncoreskills/subject-math devDependency,
 *  which could drift from whatever's actually deployed at runtime (subject-math ships
 *  independently of apps/web, per 029-independent-deployment). Deliberately separate from
 *  domain/session/subjectLoader.ts (the browser's own runtime loader): that module's fetches are
 *  always same-origin-relative, with no `baseUrl` to point at the deployed site's absolute origin
 *  the way Node's `fetch` needs (same reason loadBlog.ts's fetchBlogIndex takes its own `baseUrl`
 *  instead of reusing a browser-side helper). Never throws; a fetch/import/contract-version
 *  failure resolves to an empty array (no activity routes for mathematics that build), consistent
 *  with "unavailable, don't crash the build" — the same failure contract as ensureBlogPostsLoaded. */
export async function loadMathExercisesForPrerender(baseUrl: string): Promise<ExerciseDefinition[]> {
  try {
    const manifestResponse = await fetch(`${baseUrl}/subjects/${MATH_SUBJECT_ID}/manifest.json`);
    if (!manifestResponse.ok) return [];
    const manifest = (await manifestResponse.json()) as SubjectManifest;

    if (!isCompatible(manifest.contractVersion, FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION)) {
      return [];
    }

    const entryUrl = manifest.entryUrl.startsWith("http") ? manifest.entryUrl : `${baseUrl}${manifest.entryUrl}`;
    const imported = (await import(/* @vite-ignore */ entryUrl)) as {
      default: () => SubjectModule | Promise<SubjectModule>;
    };
    const mod = (await imported.default()) as MathSubjectModuleShape;
    if (mod.subjectId !== manifest.subjectId) return [];

    await mod.register();
    return mod.exercises;
  } catch {
    return [];
  }
}
