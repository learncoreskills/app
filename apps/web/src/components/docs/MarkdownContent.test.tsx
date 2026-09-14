import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MarkdownContent, MarkdownErrorBoundary } from "./MarkdownContent.js";

function Bomb(): never {
  throw new Error("boom");
}

describe("MarkdownContent", () => {
  it("renders GFM tables and task-list checkboxes", () => {
    render(
      <MarkdownContent content={"| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] todo"} />,
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });
});

describe("MarkdownErrorBoundary", () => {
  it("shows a fallback message instead of crashing the page when a child throws", () => {
    render(
      <MarkdownErrorBoundary>
        <Bomb />
      </MarkdownErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("This document couldn't be displayed.");
  });
});
