import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { DocPage } from "./DocPage.js";

const REAL_ENTRIES = [
  {
    id: "product-vision",
    title: "Primary Learning Platform",
    contentUrl: "product-vision.md",
  },
];

const VISION_MARKDOWN = "# Primary Learning Platform\n\nWhat this product is for.\n";

function stubFetch(): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/docs/index.json") {
        return {
          ok: true,
          status: 200,
          json: async () => ({ entries: REAL_ENTRIES, generatedAt: new Date().toISOString() }),
        } as Response;
      }
      if (url === "/docs/product-vision.md") {
        return { ok: true, status: 200, text: async () => VISION_MARKDOWN } as Response;
      }
      return { ok: false, status: 404, text: async () => "" } as Response;
    }),
  );
}

function renderAt(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/docs/${id}`]}>
      <Routes>
        <Route path="/docs/:id" element={<DocPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderAtLang(lang: "en" | "fr", id: string) {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/docs/${id}`]}>
      <Routes>
        <Route path="/:lang/docs/:id" element={<DocPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DocPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders a known spec document's content (still build-time inlined, no fetch needed)", () => {
    renderAt("mastery-and-scoring");
    expect(screen.getByRole("heading", { name: /Mastery and Scoring/i })).toBeInTheDocument();
  });

  it("renders a known product/architecture document's content once both the index and content fetches resolve (029-independent-deployment US4)", async () => {
    stubFetch();
    renderAt("product-vision");

    expect(
      await screen.findByRole("heading", { name: /Primary Learning Platform/i }),
    ).toBeInTheDocument();
  });

  it("shows a not-found state with a link back to /docs for an unknown id, once the docs index fetch resolves", async () => {
    stubFetch();
    renderAt("does-not-exist");
    expect(await screen.findByText(/couldn't be found/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to documentation/i })).toHaveAttribute(
      "href",
      "/en/docs",
    );
  });

  it('shows an unavailable message when the docs index fetch fails (contracts/content-index-contract.md §3)', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );
    renderAt("product-vision");

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it('shows an unavailable message when a resolved entry\'s content fetch fails, scoped to that entry (§3)', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === "/docs/index.json") {
          return {
            ok: true,
            status: 200,
            json: async () => ({ entries: REAL_ENTRIES, generatedAt: new Date().toISOString() }),
          } as Response;
        }
        return { ok: false, status: 404, text: async () => "" } as Response;
      }),
    );
    renderAt("product-vision");

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it("shows the French not-found state with a link back to /fr/docs for an unknown id, once the docs index fetch resolves", async () => {
      stubFetch();
      renderAtLang("fr", "does-not-exist");
      expect(await screen.findByText("Ce document est introuvable.")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Retour à la documentation" })).toHaveAttribute(
        "href",
        "/fr/docs",
      );
    });
  });
});
