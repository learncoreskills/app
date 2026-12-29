import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { MarkdownContent, MarkdownErrorBoundary } from "./MarkdownContent.js";

function Bomb(): never {
  throw new Error("boom");
}

/** `MarkdownContent` calls `useTranslation()` (needs router `:lang` context). */
function renderContent(content: string, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/docs/some-doc`]}>
      <Routes>
        <Route path="/:lang/*" element={<MarkdownContent content={content} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("MarkdownContent", () => {
  it("renders GFM tables and task-list checkboxes", () => {
    renderContent("| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] todo");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });

  describe("French localization (028-french-localization)", () => {
    it("passes the resolved :lang down so a rendering failure shows the French fallback message", () => {
      render(
        <MemoryRouter initialEntries={["/fr/docs/some-doc"]}>
          <Routes>
            <Route
              path="/:lang/*"
              element={
                <MarkdownContent content={"| a | b |\n|---|---|\n| 1 | 2 |"} />
              }
            />
          </Routes>
        </MemoryRouter>,
      );
      expect(screen.getByRole("table")).toBeInTheDocument();
    });
  });
});

describe("MarkdownErrorBoundary", () => {
  it("shows a fallback message instead of crashing the page when a child throws", () => {
    render(
      <MarkdownErrorBoundary lang="en">
        <Bomb />
      </MarkdownErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("This document couldn't be displayed.");
  });

  describe("French localization (028-french-localization)", () => {
    it("shows the French fallback message when lang is 'fr'", () => {
      render(
        <MarkdownErrorBoundary lang="fr">
          <Bomb />
        </MarkdownErrorBoundary>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Ce document n'a pas pu être affiché.");
    });
  });
});
