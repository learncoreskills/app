import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchSubjectsIndex } from "./subjectsIndex.js";
import { useSubjectsIndex } from "../../hooks/useSubjectsIndex.js";

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return { ok, status, json: async () => body } as Response;
}

describe("fetchSubjectsIndex", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("resolves to 'loaded' with zero subjects — zero is valid, not an error (User Story 1)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ subjects: [], generatedAt: new Date().toISOString() })),
    );

    const result = await fetchSubjectsIndex();

    expect(result.status).toBe("loaded");
    if (result.status === "loaded") {
      expect(result.index.subjects).toEqual([]);
    }
  });

  it("resolves to 'loaded' with one or more subjects", async () => {
    const index = {
      subjects: [{ subjectId: "math", displayName: "Mathematics", competencyIds: ["math.addition.mental"] }],
      generatedAt: new Date().toISOString(),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(index)),
    );

    const result = await fetchSubjectsIndex();

    expect(result.status).toBe("loaded");
    if (result.status === "loaded") {
      expect(result.index.subjects).toHaveLength(1);
    }
  });

  it("resolves to 'unavailable' on a non-2xx response, never throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(null, false, 500)),
    );

    const result = await fetchSubjectsIndex();

    expect(result.status).toBe("unavailable");
  });

  it("resolves to 'unavailable' on a network error, never throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    await expect(fetchSubjectsIndex()).resolves.toEqual({ status: "unavailable" });
  });
});

describe("useSubjectsIndex — framework shell never blocks render on the SubjectsIndex fetch (FR-002, T021)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Minimal stand-in for the framework shell: renders its own interactive chrome immediately,
   *  independent of whatever useSubjectsIndex's fetch is doing. */
  function ShellStandIn() {
    const state = useSubjectsIndex();
    return (
      <div>
        <button type="button">shell interactive</button>
        <span data-testid="subjects-index-status">{state.status}</span>
      </div>
    );
  }

  it("renders and stays interactive while the SubjectsIndex fetch is pending indefinitely", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>(() => {})), // never resolves
    );

    render(<ShellStandIn />);

    // The shell's own chrome is present and interactive without waiting on the fetch at all.
    expect(screen.getByRole("button", { name: "shell interactive" })).toBeInTheDocument();
    expect(screen.getByTestId("subjects-index-status").textContent).not.toBe("loaded");
  });
});
