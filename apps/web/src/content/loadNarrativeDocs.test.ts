import { afterEach, describe, expect, it, vi } from "vitest";

import {
  documentationEntries,
  ensureNarrativeDocsLoaded,
  resetNarrativeDocsForTests,
} from "./index.js";
import { fetchNarrativeDocContent, fetchNarrativeDocsIndex } from "./loadNarrativeDocs.js";

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response;
}

const REAL_ENTRIES = [
  {
    id: "product-vision",
    title: "Primary Learning Platform",
    contentUrl: "product-vision.md",
  },
  {
    id: "product-curriculum",
    title: "Mathematics Curriculum (MVP)",
    contentUrl: "product-curriculum.md",
  },
  {
    id: "architecture-architecture",
    title: "Technical Architecture",
    contentUrl: "architecture-architecture.md",
  },
  {
    id: "architecture-0006-client-only-architecture",
    title: "ADR-0006: Client-Only Architecture for V1",
    contentUrl: "architecture-0006-client-only-architecture.md",
  },
];

describe("fetchNarrativeDocsIndex (029-independent-deployment US4: runtime fetch, contracts/content-index-contract.md)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("produces the same entries (id, title, category grouping product vs architecture) as today's build-time loadNarrativeDocs() did", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ entries: REAL_ENTRIES, generatedAt: "2026-09-25T00:00:00.000Z" }),
      ),
    );

    const result = await fetchNarrativeDocsIndex();

    expect(result.status).toBe("loaded");
    if (result.status !== "loaded") throw new Error("expected loaded");
    const ids = result.entries.map((e) => e.id);
    expect(ids).toContain("product-vision");
    expect(ids).toContain("product-curriculum");
    expect(ids).toContain("architecture-architecture");
    expect(ids).toContain("architecture-0006-client-only-architecture");

    const vision = result.entries.find((e) => e.id === "product-vision");
    expect(vision).toMatchObject({
      id: "product-vision",
      title: "Primary Learning Platform",
      category: "product",
      contentUrl: "product-vision.md",
    });

    const arch = result.entries.find((e) => e.id === "architecture-architecture");
    expect(arch?.category).toBe("architecture");
  });

  it("never assigns a status to narrative (product/architecture) docs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ entries: REAL_ENTRIES, generatedAt: "2026-09-25T00:00:00.000Z" }),
      ),
    );

    const result = await fetchNarrativeDocsIndex();

    expect(result.status).toBe("loaded");
    if (result.status !== "loaded") throw new Error("expected loaded");
    expect(result.entries.every((e) => e.status === undefined)).toBe(true);
  });

  it('reports "unavailable" on a non-2xx response, rather than crashing or showing stale content (§3)', async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 }) as Response));

    const result = await fetchNarrativeDocsIndex();

    expect(result).toEqual({ status: "unavailable" });
  });

  it('reports "unavailable" on a network error (§3)', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    const result = await fetchNarrativeDocsIndex();

    expect(result).toEqual({ status: "unavailable" });
  });

  it('reports "unavailable" on a malformed payload (not a well-formed ContentIndex)', async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ not: "a content index" })));

    const result = await fetchNarrativeDocsIndex();

    expect(result).toEqual({ status: "unavailable" });
  });
});

describe("fetchNarrativeDocContent", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches the doc's markdown body from /docs/<contentUrl>", async () => {
    const fetchMock = vi.fn(
      async () => ({ ok: true, status: 200, text: async () => "# Vision\n\nBody." }) as Response,
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchNarrativeDocContent("product-vision.md");

    expect(result).toEqual({ status: "loaded", content: "# Vision\n\nBody." });
    expect(fetchMock).toHaveBeenCalledWith("/docs/product-vision.md");
  });

  it('reports "unavailable" for one entry\'s content fetch failure without affecting the index (§3)', async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 }) as Response));

    const result = await fetchNarrativeDocContent("missing-doc.md");

    expect(result).toEqual({ status: "unavailable" });
  });
});

describe("documentationEntries (content/index.ts, ensureNarrativeDocsLoaded)", () => {
  afterEach(() => {
    resetNarrativeDocsForTests();
    vi.unstubAllGlobals();
  });

  it("appends product/architecture entries to the shared documentationEntries array in place once the fetch resolves", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ entries: REAL_ENTRIES, generatedAt: "2026-09-25T00:00:00.000Z" }),
      ),
    );

    const status = await ensureNarrativeDocsLoaded();

    expect(status).toBe("loaded");
    const ids = documentationEntries.map((e) => e.id);
    expect(ids).toContain("product-vision");
    expect(ids).toContain("architecture-architecture");
  });

  it('reports "unavailable" on fetch failure without appending any narrative entries', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    const status = await ensureNarrativeDocsLoaded();

    expect(status).toBe("unavailable");
    expect(documentationEntries.some((e) => e.category !== "spec")).toBe(false);
  });
});
