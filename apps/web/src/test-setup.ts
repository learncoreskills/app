import "fake-indexeddb/auto";
import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

// The v8 coverage run slows every test several-fold; the 1s/5s defaults then flake under load.
configure({ asyncUtilTimeout: 10000 });

import mathSubjectEntry from "@learncoreskills/subject-math";

import { resetBlogPostsForTests, resetNarrativeDocsForTests } from "./content/index.js";
import { resetSubjectsForTests } from "./domain/session/subjectDirectory.js";
import { seedSubjectForTests } from "./domain/session/subjectLoader.js";

/**
 * Seeds every test with the real mathematics subject (029-independent-deployment) — most existing
 * tests (practiceSession.test.ts, mixedSession's non-loader-focused suites, component tests
 * exercising the GradePicker/skillTable/AdvancementReport/CompetencyReference, etc.) were written
 * before subjects were runtime-loaded and expect `exercises`/`allCompetencies` to already be
 * populated, with no explicit seeding call of their own. Sourced from the
 * `@learncoreskills/subject-math` devDependency (vendored tarball — see apps/web/vendor/, no live
 * registry exists yet) rather than a hand-written fake, so these tests exercise the framework
 * against its real, current mathematics content instead of a stand-in (SC-004: no weakened
 * coverage). A test suite that specifically exercises the loader's own `loading`/`unavailable`
 * states or a fake/empty subject (subjectLoader.test.ts, exerciseRegistry.test.ts,
 * mixedSession.test.ts) calls `resetSubjectLoaderForTests()`/`seedFakeMathSubject()` itself in its
 * own `beforeEach`, which runs after this one and so overrides it for that test.
 */
beforeEach(async () => {
  resetSubjectsForTests();
  const mod = await mathSubjectEntry();
  await mod.register();
  seedSubjectForTests("math", mod);
  // 029-independent-deployment (US3): blogPosts is now fetched at runtime and cached (see
  // content/index.ts). Reset it before every test so a fetch mock stubbed in one test can't leak
  // its result into the next; a suite that specifically exercises the blog loader stubs
  // `global.fetch` itself in its own test body, after this runs.
  resetBlogPostsForTests();
  // 029-independent-deployment (US4): same reasoning for documentationEntries' product/
  // architecture entries (loadNarrativeDocs.ts) — reset to just the spec entries before every
  // test.
  resetNarrativeDocsForTests();
});

afterEach(() => {
  cleanup();
});
