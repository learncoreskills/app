import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { BlogPostPage } from "./BlogPostPage.js";

const REAL_ENTRIES = [
  {
    id: "daily-practice-and-docs",
    date: "2026-09-14",
    title: "Day 3: a smarter daily practice",
    summary: "The daily practice engine shipped.",
    contentUrl: "daily-practice-and-docs.md",
  },
];

const POST_MARKDOWN = "# Day 3: a smarter daily practice\n\nThe daily practice engine shipped.\n";

function stubFetch(): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/blog/index.json") {
        return {
          ok: true,
          status: 200,
          json: async () => ({ entries: REAL_ENTRIES, generatedAt: new Date().toISOString() }),
        } as Response;
      }
      if (url === "/blog/daily-practice-and-docs.md") {
        return { ok: true, status: 200, text: async () => POST_MARKDOWN } as Response;
      }
      return { ok: false, status: 404, text: async () => "" } as Response;
    }),
  );
}

function renderAt(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/blog/${id}`]}>
      <Routes>
        <Route path="/blog/:id" element={<BlogPostPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderAtLang(lang: "en" | "fr", id: string) {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/blog/${id}`]}>
      <Routes>
        <Route path="/:lang/blog/:id" element={<BlogPostPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("BlogPostPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders a known post's title, date, and content once both fetches resolve", async () => {
    stubFetch();
    renderAt("daily-practice-and-docs");

    expect(await screen.findByText("2026-09-14")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /day 3: a smarter daily practice/i }),
    ).toBeInTheDocument();
  });

  it("shows a not-found state with a link back to /blog for an unknown id", async () => {
    stubFetch();
    renderAt("does-not-exist");

    expect(await screen.findByText(/couldn't be found/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to blog/i })).toHaveAttribute("href", "/en/blog");
  });

  it('shows an unavailable message when the index fetch fails (contracts/content-index-contract.md §3)', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );
    renderAt("daily-practice-and-docs");

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it("shows the French not-found state with a link back to /fr/blog for an unknown id", async () => {
      stubFetch();
      renderAtLang("fr", "does-not-exist");

      expect(await screen.findByText("Cet article est introuvable.")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Retour au blog" })).toHaveAttribute(
        "href",
        "/fr/blog",
      );
    });
  });
});

describe("058 language, article metadata and renamed diary posts", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const ENTRIES = [
    { id: "2026-10-20-place-value.en", date: "2026-10-20", title: "Place value", summary: "s", contentUrl: "2026-10-20-place-value.en.md", slug: "place-value", lang: "en", kind: "article", grade: "G1–G2", topics: [], words: 900, reviewed: true },
    { id: "2026-09-12-kicking-off.en", date: "2026-09-12", title: "Day 1", summary: "s", contentUrl: "2026-09-12-kicking-off.en.md", slug: "kicking-off", lang: "en", kind: "news", topics: [], words: 100, reviewed: false },
  ];

  function stub(): void {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/blog/index.json")) {
          return { ok: true, status: 200, json: async () => ({ entries: ENTRIES, generatedAt: "x" }) } as Response;
        }
        return { ok: true, status: 200, text: async () => "# Heading\n\nBody." } as Response;
      }),
    );
  }

  function renderRoutes(initial: string) {
    return render(
      <MemoryRouter initialEntries={[initial]}>
        <Routes>
          <Route path="/:lang/blog/:id" element={<BlogPostPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("shows the grade band and author line on an article", async () => {
    stub();
    renderRoutes("/en/blog/2026-10-20-place-value.en");
    expect(await screen.findByText(/2026-10-20 · G1–G2 · By the learnCoreSkills team/)).toBeInTheDocument();
  });

  it("shows a language notice with a link instead of the article under the other language", async () => {
    stub();
    renderRoutes("/fr/blog/2026-10-20-place-value.en");
    expect(await screen.findByText("Cet article est rédigé en anglais.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Le lire en anglais" })).toHaveAttribute("href", "/en/blog/2026-10-20-place-value.en");
  });

  it("redirects an old diary slug to the post's new id", async () => {
    stub();
    render(
      <MemoryRouter initialEntries={["/en/blog/kicking-off"]}>
        <Routes>
          <Route path="/:lang/blog/:id" element={<BlogPostPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText("2026-09-12")).toBeInTheDocument();
  });
});
