import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { LegalPage } from "./LegalPage.js";

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:lang/:page" element={<LegalPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("LegalPage", () => {
  it("renders the full English privacy text", () => {
    renderAt("/en/privacy");
    expect(screen.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeInTheDocument();
    expect(screen.getByText(/never loaded once a child is selected, on the skill and activity lists or inside an activity/i)).toBeInTheDocument();
  });

  it("renders the French about page", () => {
    renderAt("/fr/about");
    expect(screen.getByRole("heading", { level: 1, name: "À propos de learnCoreSkills" })).toBeInTheDocument();
  });

  it("shows the not-found page for an unknown legal page", () => {
    renderAt("/en/cookies");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
