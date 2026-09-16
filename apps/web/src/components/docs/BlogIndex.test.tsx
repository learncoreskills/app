import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { BlogIndex } from "./BlogIndex.js";

describe("BlogIndex", () => {
  it("lists posts newest first with a summary and excludes non-post files", () => {
    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAttribute("href", "/en/blog/making-setup-faster");
    expect(screen.queryByRole("link", { name: /README/i })).not.toBeInTheDocument();
    expect(document.querySelectorAll(".docs-entry-summary").length).toBeGreaterThan(0);
  });

  it("does not show pagination controls when there are 5 or fewer posts", () => {
    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("navigation", { name: /blog pages/i })).not.toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the heading and intro in French, with /fr/blog/:id links", () => {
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
      const links = screen.getAllByRole("link");
      expect(links[0]).toHaveAttribute("href", "/fr/blog/making-setup-faster");
    });
  });
});
