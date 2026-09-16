import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { SubjectPracticePage } from "./SubjectPracticePage.js";

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<div>home page</div>} />
        <Route path="/subjects/:subjectId" element={<SubjectPracticePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("SubjectPracticePage", () => {
  it("redirects to home when there is no active child (022-home-subjects-navigation FR-008)", () => {
    renderAt("/subjects/mathematics");
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("redirects to home for an unknown subject id, even with an active child (FR-009)", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/subjects/science");
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("shows the activity picker for a known subject with an active child", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/subjects/mathematics");
    expect(screen.getByText("Choose activities to practice")).toBeInTheDocument();
  });
});
