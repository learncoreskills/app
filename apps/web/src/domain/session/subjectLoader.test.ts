import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION,
  getLoadedSubjectManifest,
  getLoadedSubjectModule,
  getSubjectLoadState,
  loadSubject,
  resetSubjectLoaderForTests,
  seedSubjectForTests,
} from "./subjectLoader.js";

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as Response;
}

describe("subjectLoader", () => {
  beforeEach(() => {
    resetSubjectLoaderForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("transitions loading -> ready on a successful manifest + compatible module", async () => {
    const manifest = {
      subjectId: "test-subject",
      contractVersion: FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION,
      entryUrl: "data:text/javascript,export default () => ({ subjectId: 'test-subject', competencies: [], plugins: [], register: () => {} })",
      displayName: "Test Subject",
      competencyIds: [],
      builtAt: new Date().toISOString(),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(manifest)),
    );

    expect(getSubjectLoadState("test-subject")).toBe("loading");
    const mod = await loadSubject("test-subject");

    expect(getSubjectLoadState("test-subject")).toBe("ready");
    expect(mod?.subjectId).toBe("test-subject");
    expect(getLoadedSubjectModule("test-subject")).toBe(mod);
  });

  it("transitions loading -> unavailable on a manifest fetch failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(null, false, 404)),
    );

    const mod = await loadSubject("missing-subject");

    expect(mod).toBeUndefined();
    expect(getSubjectLoadState("missing-subject")).toBe("unavailable");
  });

  it("transitions loading -> unavailable when contractVersion is incompatible", async () => {
    const manifest = {
      subjectId: "incompatible-subject",
      contractVersion: "99.0.0",
      entryUrl: "data:text/javascript,export default () => ({})",
      displayName: "Incompatible Subject",
      competencyIds: [],
      builtAt: new Date().toISOString(),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(manifest)),
    );

    const mod = await loadSubject("incompatible-subject");

    expect(mod).toBeUndefined();
    expect(getSubjectLoadState("incompatible-subject")).toBe("unavailable");
  });

  it("transitions loading -> unavailable when the module's subjectId mismatches the manifest", async () => {
    const manifest = {
      subjectId: "manifest-id",
      contractVersion: FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION,
      entryUrl:
        "data:text/javascript,export default () => ({ subjectId: 'different-id', competencies: [], plugins: [], register: () => {} })",
      displayName: "Mismatch Subject",
      competencyIds: [],
      builtAt: new Date().toISOString(),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(manifest)),
    );

    const mod = await loadSubject("manifest-id");

    expect(mod).toBeUndefined();
    expect(getSubjectLoadState("manifest-id")).toBe("unavailable");
  });

  it("transitions loading -> unavailable when the fetch stalls past the timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>(() => {})),
    );

    const promise = loadSubject("stalled-subject");
    expect(getSubjectLoadState("stalled-subject")).toBe("loading");

    await vi.advanceTimersByTimeAsync(10_001);
    const mod = await promise;

    expect(mod).toBeUndefined();
    expect(getSubjectLoadState("stalled-subject")).toBe("unavailable");
  });

  it("shares one in-flight promise across concurrent calls for the same subjectId", async () => {
    const manifest = {
      subjectId: "shared-subject",
      contractVersion: FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION,
      entryUrl:
        "data:text/javascript,export default () => ({ subjectId: 'shared-subject', competencies: [], plugins: [], register: () => {} })",
      displayName: "Shared Subject",
      competencyIds: [],
      builtAt: new Date().toISOString(),
    };
    const fetchMock = vi.fn(async () => jsonResponse(manifest));
    vi.stubGlobal("fetch", fetchMock);

    const [first, second] = await Promise.all([
      loadSubject("shared-subject"),
      loadSubject("shared-subject"),
    ]);

    expect(first).toBe(second);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  describe("getLoadedSubjectManifest", () => {
    it("returns the fetched manifest once ready", async () => {
      const manifest = {
        subjectId: "manifest-subject",
        contractVersion: FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION,
        entryUrl:
          "data:text/javascript,export default () => ({ subjectId: 'manifest-subject', competencies: [], plugins: [], register: () => {} })",
        displayName: "Manifest Subject",
        competencyIds: [],
        builtAt: new Date().toISOString(),
      };
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => jsonResponse(manifest)),
      );

      await loadSubject("manifest-subject");

      expect(getLoadedSubjectManifest("manifest-subject")).toEqual(manifest);
    });

    it("returns undefined while loading", () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => new Promise<Response>(() => {})),
      );

      void loadSubject("loading-subject");

      expect(getSubjectLoadState("loading-subject")).toBe("loading");
      expect(getLoadedSubjectManifest("loading-subject")).toBeUndefined();
    });

    it("returns undefined when unavailable", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => jsonResponse(null, false, 404)),
      );

      await loadSubject("unavailable-subject");

      expect(getSubjectLoadState("unavailable-subject")).toBe("unavailable");
      expect(getLoadedSubjectManifest("unavailable-subject")).toBeUndefined();
    });

    it("returns undefined for an unknown subjectId", () => {
      expect(getLoadedSubjectManifest("never-loaded-subject")).toBeUndefined();
    });

    it("returns undefined for a subject seeded via seedSubjectForTests (no manifest attached)", () => {
      seedSubjectForTests("seeded-subject", {
        subjectId: "seeded-subject",
        competencies: [],
        plugins: [],
        exercises: [],
        register: () => {},
      });

      expect(getSubjectLoadState("seeded-subject")).toBe("ready");
      expect(getLoadedSubjectManifest("seeded-subject")).toBeUndefined();
    });
  });
});
