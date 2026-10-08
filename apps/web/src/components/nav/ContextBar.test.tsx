import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { positionFromPath } from "../../domain/curriculum/navContext.js";
import { ContextBar } from "./ContextBar.js";

/** Mirrors the page: derives the position from the URL; the card renders the topic's h1. */
function Page() {
  const path = useLocation().pathname;
  const position = positionFromPath(path.replace(/^\/[a-z]{2}(?=\/)/, ""));
  if (position === undefined) return null;
  return (
    <main>
      <ContextBar
        position={position}
        pageKey={path}
        topicId={position.topic ?? ""}
        subjectLabel="Mathematics"
        gradeLabel={position.grade}
        topicTitle={`${position.topic}@${position.grade}`}
        description=""
        progress={null}
      />
    </main>
  );
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:lang/*" element={<Page />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ContextBar (060 US3)", () => {
  it("keeps the topic when switching level", async () => {
    renderAt("/en/mathematics/k/ns");
    await userEvent.click(screen.getByRole("link", { name: "Harder level" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ns@G1");
  });

  it("disables (not hides) the easier arrow at K with a note", () => {
    renderAt("/en/mathematics/k/ns");
    const easier = screen.getByRole("button", { name: "Easier level" });
    expect(easier).toBeDisabled();
    expect(easier).toHaveAccessibleDescription("This topic has no easier level.");
  });

  it("disables the harder arrow at G6", () => {
    renderAt("/en/mathematics/g6/ns");
    expect(screen.getByRole("button", { name: "Harder level" })).toBeDisabled();
  });

  it("moves to the next topic at the same level with the topic arrow", async () => {
    renderAt("/en/mathematics/g1/ns");
    await userEvent.click(screen.getByRole("link", { name: "Next topic" }));
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveTextContent("ns@G1");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("@G1");
  });

  it("moves focus to the heading and announces the new page", async () => {
    renderAt("/en/mathematics/k/ns");
    await userEvent.click(screen.getByRole("link", { name: "Harder level" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent("Now on ns@G1 · G1");
  });

  it("announces in French", async () => {
    renderAt("/fr/mathematics/k/ns");
    await userEvent.click(screen.getByRole("link", { name: "Niveau plus difficile" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Vous êtes sur ns@G1 · G1"));
  });
});
