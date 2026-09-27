import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import type { SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";
import { SyllabusView } from "./SyllabusView.js";

describe("SyllabusView (row with more than one matching activity)", () => {
  it("shows every matching activity as its own chip plus a Random chip, and Random invokes onRandomSelect with the row", async () => {
    const onRandomSelect = vi.fn();
    const user = userEvent.setup();
    const multiActivityRow: SyllabusRow = {
      id: "test.shared.competency",
      label: "Shared Skill",
      statusLabel: "Not yet",
      statusIcon: "○",
      allowRandom: true,
      activities: [
        { key: "fake-exercise-a", icon: "🅰️", label: "Fake Activity A", onSelect: vi.fn() },
        { key: "fake-exercise-b", icon: "🅱️", label: "Fake Activity B", onSelect: vi.fn() },
      ],
    };

    // SyllabusView calls useTranslation() (needs router :lang context) and, since
    // someimprovements.md (#8b), renders each row's title as a react-router <Link> — both need a
    // real Router ancestor.
    render(
      <MemoryRouter initialEntries={["/en/subjects/mathematics"]}>
        <Routes>
          <Route
            path="/:lang/*"
            element={
              <SyllabusView
                rows={[multiActivityRow]}
                lang="en"
                subjectId="mathematics"
                grade="P"
                onRandomSelect={onRandomSelect}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: /Fake Activity A/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Fake Activity B/ })).toBeInTheDocument();
    const randomButton = screen.getByRole("button", { name: /Random/ });
    expect(randomButton).toBeInTheDocument();

    await user.click(randomButton);

    expect(onRandomSelect).toHaveBeenCalledTimes(1);
    expect(onRandomSelect).toHaveBeenCalledWith(multiActivityRow);
  });
});
