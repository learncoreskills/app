import { afterEach, describe, expect, it, vi } from "vitest";

import { loadMathExercisesForPrerender } from "./loadMathExercisesForPrerender.js";

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response;
}

/** A real, dynamically-import()-able module (data: URL) standing in for subject-math's deployed
 *  bundle — Node's dynamic import() supports data: URLs, so this exercises the actual
 *  fetch-manifest-then-import() path end to end, not a mocked import(). */
function fakeMathBundleDataUrl(exerciseKeys: string[]): string {
  const exercisesLiteral = JSON.stringify(exerciseKeys.map((key) => ({ key, label: key, icon: "🔢" })));
  const source = `
    export default function mathSubjectEntry() {
      return {
        subjectId: "math",
        exercises: ${exercisesLiteral},
        competencies: [],
        plugins: [],
        register() {},
      };
    }
  `;
  return `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
}

describe("loadMathExercisesForPrerender (someimprovements.md #8)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches the manifest from baseUrl, imports its entryUrl, and returns the loaded exercises", async () => {
    const entryUrl = fakeMathBundleDataUrl(["addition", "subtraction"]);
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        subjectId: "math",
        contractVersion: "0.1.0",
        entryUrl,
        displayName: "Mathematics",
        competencyIds: [],
        builtAt: "2026-09-21",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const exercises = await loadMathExercisesForPrerender("https://learncoreskills.com");

    expect(fetchMock).toHaveBeenCalledWith("https://learncoreskills.com/subjects/mathematics/manifest.json");
    expect(exercises.map((e) => e.key)).toEqual(["addition", "subtraction"]);
  });

  it("imports a root-relative entryUrl by fetching it as text and re-importing it as a data: URL — Node's default ESM loader rejects http(s): import() specifiers outright, so this is the real production path (entryUrl is never already a data: URL outside tests)", async () => {
    const source = `
      export default function mathSubjectEntry() {
        return {
          subjectId: "math",
          exercises: [{ key: "division", label: "division", icon: "🔢" }],
          competencies: [],
          plugins: [],
          register() {},
        };
      }
    `;
    const fetchMock = vi.fn(async (url: string) => {
      if (url === "https://learncoreskills.com/subjects/mathematics/manifest.json") {
        return jsonResponse({
          subjectId: "math",
          contractVersion: "0.1.0",
          entryUrl: "/subjects/mathematics/subject-math.js",
          displayName: "Mathematics",
          competencyIds: [],
          builtAt: "2026-09-21",
        });
      }
      if (url === "https://learncoreskills.com/subjects/mathematics/subject-math.js") {
        return { ok: true, status: 200, text: async () => source } as Response;
      }
      throw new Error(`unexpected fetch: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const exercises = await loadMathExercisesForPrerender("https://learncoreskills.com");

    expect(exercises.map((e) => e.key)).toEqual(["division"]);
  });

  it("returns an empty array when the manifest fetch fails (non-2xx)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 }) as Response));

    const exercises = await loadMathExercisesForPrerender("https://learncoreskills.com");

    expect(exercises).toEqual([]);
  });

  it("returns an empty array on a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    const exercises = await loadMathExercisesForPrerender("https://learncoreskills.com");

    expect(exercises).toEqual([]);
  });

  it("returns an empty array when the manifest's contractVersion is incompatible", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          subjectId: "math",
          contractVersion: "9.9.9",
          entryUrl: fakeMathBundleDataUrl(["addition"]),
          displayName: "Mathematics",
          competencyIds: [],
          builtAt: "2026-09-21",
        }),
      ),
    );

    const exercises = await loadMathExercisesForPrerender("https://learncoreskills.com");

    expect(exercises).toEqual([]);
  });

  it("returns an empty array when the imported module's subjectId disagrees with the manifest's", async () => {
    const source = `
      export default function mathSubjectEntry() {
        return { subjectId: "not-math", exercises: [], competencies: [], plugins: [], register() {} };
      }
    `;
    const entryUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          subjectId: "math",
          contractVersion: "0.1.0",
          entryUrl,
          displayName: "Mathematics",
          competencyIds: [],
          builtAt: "2026-09-21",
        }),
      ),
    );

    const exercises = await loadMathExercisesForPrerender("https://learncoreskills.com");

    expect(exercises).toEqual([]);
  });
});
