import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { positionFromPath } from "../../domain/curriculum/navContext.js";
import { ContextBar } from "./ContextBar.js";

/** Mirrors the page: derives the position from the URL, renders an h1 for the topic. */
function Page() {
  const path = useLocation().pathname;
  const position = positionFromPath(path.replace(/^\/[a-z]{2}(?=\/)/, ""));
  if (position === undefined) return null;
  return (
    <main>
      <h1 tabIndex={-1}>{`${position.topic}@${position.grade}`}</h1>
      <ContextBar position={position} pageKey={path} title={`${position.topic} ${position.grade}`} />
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

  it("switches topic at the same level and marks the current topic", async () => {
    renderAt("/en/mathematics/g1/ns");
    const topics = screen.getByRole("navigation", { name: "Topics" });
    const links = topics.querySelectorAll("a");
    expect(links.length).toBeGreaterThan(1);
    const current = topics.querySelector('[aria-current="page"]');
    expect(current).not.toBeNull();
    const other = Array.from(links).find((link) => link !== current)!;
    await userEvent.click(other);
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveTextContent("ns@G1");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("@G1");
  });

  it("moves focus to the heading and announces the new page", async () => {
    renderAt("/en/mathematics/k/ns");
    await userEvent.click(screen.getByRole("link", { name: "Harder level" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent("Now on ns G1");
  });

  it("announces in French", async () => {
    renderAt("/fr/mathematics/k/ns");
    await userEvent.click(screen.getByRole("link", { name: "Niveau plus difficile" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Vous êtes sur ns G1"));
  });
});
