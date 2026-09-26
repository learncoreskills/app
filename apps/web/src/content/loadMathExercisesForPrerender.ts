import { isCompatible, type SubjectManifest, type SubjectModule } from "@learncoreskills/subject-contract";

import { FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION } from "../domain/session/subjectLoader.js";
import type { ExerciseDefinition } from "../domain/session/exerciseRegistry.js";

const MATH_SUBJECT_ID = "math";
// distrib/subjects/<this>/ — the deploy path mathematics's CI publishes to, kept distinct from
// MATH_SUBJECT_ID (the manifest's own subjectId field, checked below): the two happen to differ
// ("mathematics" vs "math") for naming-consistency reasons unrelated to the subject's identity.
const MATH_SUBJECT_DISTRIB_PATH = "mathematics";

interface MathSubjectModuleShape extends SubjectModule {
  exercises: ExerciseDefinition[];
}

/** Fetches `url`'s response body as text and re-encodes it as a `data:text/javascript` URL,
 *  so it can be passed to `import()` under Node's default ESM loader (file:/data: schemes only —
 *  see the call site's comment). */
async function fetchAsDataUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`fetchAsDataUrl: ${url} responded ${response.status}`);
  const source = await response.text();
  return `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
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
    const manifestResponse = await fetch(`${baseUrl}/subjects/${MATH_SUBJECT_DISTRIB_PATH}/manifest.json`);
    if (!manifestResponse.ok) return [];
    const manifest = (await manifestResponse.json()) as SubjectManifest;

    if (!isCompatible(manifest.contractVersion, FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION)) {
      return [];
    }

    // manifest.entryUrl is "root-relative or absolute" per SubjectManifest's own doc comment —
    // an absolute URL has a scheme (http(s):, or data: in this file's own tests, standing in for
    // a real deployed bundle URL without a network round-trip); anything else is root-relative and
    // needs baseUrl prefixed, the same way a browser would resolve it against its own origin.
    const entryUrl = /^[a-z][a-z0-9+.-]*:/i.test(manifest.entryUrl)
      ? manifest.entryUrl
      : `${baseUrl}${manifest.entryUrl}`;
    // Node's default ESM loader only accepts file:/data: import() specifiers — an http(s): entryUrl
    // (always true for a real deployed bundle; this script runs under plain `node`, not a bundler)
    // throws ERR_UNSUPPORTED_ESM_URL_SCHEME. Fetch the bundle as text and re-import it as a data:
    // URL instead; subject-math's build output is a single self-contained ESM file with no external
    // import specifiers of its own, so inlining it this way is safe.
    const moduleUrl = /^data:/i.test(entryUrl) ? entryUrl : await fetchAsDataUrl(entryUrl);
    const imported = (await import(/* @vite-ignore */ moduleUrl)) as {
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
