import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { BlogIndex } from "./BlogIndex.js";

const entries = Array.from({ length: 7 }, (_, i) => {
  const n = 7 - i;
  return {
    id: `post-${n}`,
    date: `2026-09-${String(n).padStart(2, "0")}`,
    title: `Post ${n}`,
    summary: `Summary for post ${n}.`,
    contentUrl: `post-${n}.md`,
  };
});

function stubFetch(lang: "en" | "fr" = "en"): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ entries: entries.map((e) => ({ ...e, lang, kind: "news" })), generatedAt: new Date().toISOString() }),
    })),
  );
}

describe("BlogIndex pagination", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows only 5 posts per page and lets you page through the rest", async () => {
    stubFetch();
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByRole("link", { name: "Post 7" })).toBeInTheDocument());
    expect(screen.queryByRole("link", { name: "Post 2" })).not.toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /next/i }));

    expect(screen.getByRole("link", { name: "Post 2" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Post 7" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });

  describe("French localization (028-french-localization)", () => {
    it("shows the pagination controls, page-count text, and nav aria-label in French", async () => {
      stubFetch("fr");
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={["/fr/blog"]}>
          <Routes>
            <Route path="/:lang/blog" element={<BlogIndex />} />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() =>
        expect(screen.getByRole("navigation", { name: "Pages du blog" })).toBeInTheDocument(),
      );
      expect(screen.getByText("Page 1 sur 2")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Précédent" })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Suivant" }));

      expect(screen.getByText("Page 2 sur 2")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Suivant" })).toBeDisabled();
    });
  });
});
