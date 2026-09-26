import { isCompatible, type SubjectManifest, type SubjectModule } from "@learncoreskills/subject-contract";

import type { SubjectLoadState } from "./subjectLoadState.js";
import type { SubjectsIndex } from "./subjectsIndex.js";

/** The framework's own accepted @learncoreskills/subject-contract version range — pinned to the
 *  version apps/web itself depends on (package.json). A subject is compatible iff its manifest's
 *  contractVersion satisfies isCompatible(subjectContractVersion, this value) — contracts/
 *  subject-contract.md §3. Kept as a literal here (rather than reading package.json at runtime,
 *  which isn't available in the browser) — bump this whenever apps/web's own subject-contract
 *  dependency's major/minor changes. */
export const FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION = "0.1.0";

/** How long to wait for a subject's manifest+bundle fetch before forcing `unavailable`
 *  (research.md Decision 4) — well beyond a normal same-origin static-asset fetch, so it never
 *  fires on the healthy path, while still bounding "how long can a visitor see `loading`". */
const FETCH_TIMEOUT_MS = 10_000;

interface SubjectRecord {
  state: SubjectLoadState;
  module: SubjectModule | undefined;
  manifest: SubjectManifest | undefined;
  promise: Promise<SubjectModule | undefined> | undefined;
}

const subjectRecords = new Map<string, SubjectRecord>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Subscribes to any subject-loader state change (any subjectId) — used by the
 *  useSubjectLoadState hook to re-render. Returns an unsubscribe function. */
export function subscribeToSubjectLoader(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSubjectLoadState(subjectId: string): SubjectLoadState {
  return subjectRecords.get(subjectId)?.state ?? "loading";
}

/** The loaded module for a subject once `getSubjectLoadState(subjectId) === "ready"`; undefined
 *  otherwise. */
export function getLoadedSubjectModule(subjectId: string): SubjectModule | undefined {
  return subjectRecords.get(subjectId)?.module;
}

/** The manifest fetched to load a subject once `getSubjectLoadState(subjectId) === "ready"`;
 *  undefined otherwise (loading, unavailable, or unknown subjectId) — mirrors
 *  `getLoadedSubjectModule`'s contract (contracts/subject-load-state-contract.md, 042). */
export function getLoadedSubjectManifest(subjectId: string): SubjectManifest | undefined {
  return subjectRecords.get(subjectId)?.manifest;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

// Subject ids (e.g. "math", the competency-id prefix) can differ from the published folder name.
const SUBJECT_PUBLISH_FOLDER: Record<string, string> = { math: "mathematics" };

async function fetchManifest(subjectId: string): Promise<SubjectManifest> {
  const folder = SUBJECT_PUBLISH_FOLDER[subjectId] ?? subjectId;
  const response = await fetch(`/subjects/${folder}/manifest.json`);
  if (!response.ok) {
    throw new Error(`manifest fetch failed for subject "${subjectId}": ${response.status}`);
  }
  return (await response.json()) as SubjectManifest;
}

async function loadSubjectModule(subjectId: string, manifest: SubjectManifest): Promise<SubjectModule> {
  if (
    !isCompatible(manifest.contractVersion, FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION)
  ) {
    throw new Error(
      `subject "${subjectId}" contractVersion ${manifest.contractVersion} is incompatible with ` +
        `framework's accepted range ${FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION}`,
    );
  }

  const imported = (await import(/* @vite-ignore */ manifest.entryUrl)) as {
    default: () => SubjectModule | Promise<SubjectModule>;
  };
  const mod = await imported.default();

  if (mod.subjectId !== manifest.subjectId) {
    throw new Error(
      `subject module subjectId "${mod.subjectId}" does not match manifest subjectId "${manifest.subjectId}"`,
    );
  }

  await mod.register();
  return mod;
}

/**
 * Loads one subject: fetches its manifest, checks contractVersion compatibility, dynamically
 * import()s its bundle, and calls register() — per contracts/subject-contract.md §2-3 and
 * data-model.md's SubjectLoadState transitions. Idempotent: concurrent/repeat calls for the same
 * subjectId share one in-flight promise and re-resolve to the same cached module once `ready`.
 * A previously `unavailable` subject IS retried (register() must be idempotent per the contract,
 * so a fresh attempt is safe) — this lets the eager startup load recover on a later explicit
 * navigation.
 */
export function loadSubject(subjectId: string): Promise<SubjectModule | undefined> {
  const existing = subjectRecords.get(subjectId);
  if (existing?.state === "ready" || existing?.promise) {
    return existing.promise ?? Promise.resolve(existing.module);
  }

  const record: SubjectRecord = {
    state: "loading",
    module: undefined,
    manifest: undefined,
    promise: undefined,
  };
  subjectRecords.set(subjectId, record);
  notify();

  const promise = withTimeout(
    fetchManifest(subjectId).then((manifest) =>
      loadSubjectModule(subjectId, manifest).then((mod) => ({ mod, manifest })),
    ),
    FETCH_TIMEOUT_MS,
  )
    .then(({ mod, manifest }) => {
      record.state = "ready";
      record.module = mod;
      record.manifest = manifest;
      record.promise = undefined;
      notify();
      return mod;
    })
    .catch(() => {
      record.state = "unavailable";
      record.module = undefined;
      record.manifest = undefined;
      record.promise = undefined;
      notify();
      return undefined;
    });

  record.promise = promise;
  return promise;
}

/**
 * Kicks off loading every subject listed in a SubjectsIndex, in the background (FR-002: never
 * blocks shell render — this is called after the index itself resolves, itself non-blocking).
 * Reconciles the framework needing subject data outside of a `/subjects/:id` navigation (parent
 * area's mastery/radar display reads competencies for every subject) with the Clarification's
 * "shell loads first, subject fetch happens after" — a later navigation into a subject reuses
 * this same in-flight/resolved load rather than starting a second fetch.
 */
export function loadAllSubjects(index: SubjectsIndex): void {
  for (const subject of index.subjects) {
    void loadSubject(subject.subjectId);
  }
}

/**
 * Test-only: resets all loaded-subject state between test cases and notifies subscribers so any
 * derived live view (exerciseRegistry.ts's `exercises`, curriculum.ts's `allCompetencies`) resyncs
 * to empty. Deliberately does NOT clear `listeners` — those framework-module subscriptions are
 * registered once, permanently, at module-load time (not per-test), so clearing them here would
 * silently and permanently disconnect a module's live view from further loader updates for the
 * rest of the test file/worker.
 */
export function resetSubjectLoaderForTests(): void {
  subjectRecords.clear();
  notify();
}

/** Test-only: seeds a subject as already `ready` with the given module, bypassing the HTTP
 *  fetch/import() path entirely — used by tests that need a real subject's module (e.g.
 *  mathematics, via the @learncoreskills/subject-math devDependency) without a network stub. */
export function seedSubjectForTests(subjectId: string, mod: SubjectModule): void {
  subjectRecords.set(subjectId, {
    state: "ready",
    module: mod,
    manifest: undefined,
    promise: undefined,
  });
  notify();
}
