import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { BlogIndex } from "./BlogIndex.js";

const REAL_ENTRIES = [
  {
    id: "making-setup-faster",
    date: "2026-09-16",
    title: "Day 5: making child setup faster and clearer",
    summary: "Setup got faster today.",
    contentUrl: "making-setup-faster.md",
  },
  {
    id: "daily-practice-and-docs",
    date: "2026-09-14",
    title: "Day 3: a smarter daily practice",
    summary: "The daily practice engine shipped.",
    contentUrl: "daily-practice-and-docs.md",
  },
];

function stubFetchWithEntries(entries: unknown[]): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ entries, generatedAt: new Date().toISOString() }),
    })),
  );
}

describe("BlogIndex", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists posts newest first with a summary, once the index fetch resolves", async () => {
    stubFetchWithEntries(REAL_ENTRIES);

    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getAllByRole("link").length).toBeGreaterThan(0));
    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAttribute("href", "/en/blog/making-setup-faster");
    expect(screen.queryByRole("link", { name: /README/i })).not.toBeInTheDocument();
    expect(document.querySelectorAll(".docs-entry-summary").length).toBeGreaterThan(0);
  });

  it("does not show pagination controls when there are 5 or fewer posts", async () => {
    stubFetchWithEntries(REAL_ENTRIES);

    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getAllByRole("link").length).toBeGreaterThan(0));
    expect(screen.queryByRole("navigation", { name: /blog pages/i })).not.toBeInTheDocument();
  });

  it('shows an unavailable message and no crash when the index fetch fails (contracts/content-index-contract.md §3)', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the heading and intro in French, with /fr/blog/:id links", async () => {
      // 058: a post is listed only under its own language.
      stubFetchWithEntries(REAL_ENTRIES.map((e) => ({ ...e, lang: "fr", kind: "news" })));

      render(
        <MemoryRouter initialEntries={["/fr/blog"]}>
          <Routes>
            <Route path="/:lang/blog" element={<BlogIndex />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText("Blogue")).toBeInTheDocument();
      expect(
        screen.getByText("L'histoire de ce projet, un article par jour, du plus récent au plus ancien."),
      ).toBeInTheDocument();
      await waitFor(() => expect(screen.getAllByRole("link").length).toBeGreaterThan(0));
      const links = screen.getAllByRole("link");
      expect(links[0]).toHaveAttribute("href", "/fr/blog/making-setup-faster");
    });
  });
});

describe("BlogIndex sections (058)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const entry = (over: Record<string, unknown>) => ({
    date: "2026-10-20", title: "T", summary: "S", contentUrl: "x.md", topics: [], words: 900, ...over,
  });

  function renderAt(lang: string) {
    return render(
      <MemoryRouter initialEntries={[`/${lang}/blog`]}>
        <Routes>
          <Route path="/:lang/blog" element={<BlogIndex />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("lists reviewed articles in this language under Articles and the diary under Project news", async () => {
    stubFetchWithEntries([
      entry({ id: "a.en", slug: "a", lang: "en", kind: "article", reviewed: true, title: "English article", grade: "G1" }),
      entry({ id: "a.fr", slug: "a", lang: "fr", kind: "article", reviewed: true, title: "Article français" }),
      entry({ id: "d.en", slug: "d", lang: "en", kind: "article", reviewed: false, title: "Unreviewed draft" }),
      entry({ id: "n.en", slug: "n", lang: "en", kind: "news", reviewed: false, title: "Diary post" }),
    ]);
    renderAt("en");

    expect(await screen.findByRole("heading", { name: "Guides for parents and teachers" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Project news" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "English article" })).toHaveAttribute("href", "/en/blog/a.en");
    expect(screen.getByRole("link", { name: "Diary post" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Article français" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Unreviewed draft" })).not.toBeInTheDocument();
  });

  it("shows French articles under /fr and no English diary", async () => {
    stubFetchWithEntries([
      entry({ id: "a.en", slug: "a", lang: "en", kind: "article", reviewed: true, title: "English article" }),
      entry({ id: "a.fr", slug: "a", lang: "fr", kind: "article", reviewed: true, title: "Article français" }),
      entry({ id: "n.en", slug: "n", lang: "en", kind: "news", reviewed: false, title: "Diary post" }),
    ]);
    renderAt("fr");

    expect(await screen.findByRole("link", { name: "Article français" })).toHaveAttribute("href", "/fr/blog/a.fr");
    expect(screen.queryByRole("link", { name: "English article" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Diary post" })).not.toBeInTheDocument();
  });
});
