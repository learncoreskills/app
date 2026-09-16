import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { SkillTableRow } from "../../report/skillTable.js";
import { SkillMasteryTable } from "./SkillMasteryTable.js";

const additionRow: SkillTableRow = {
  competencyId: "math.addition.mental",
  subjectLabel: "Mathematics",
  skillLabel: "Addition",
  grades: [
    { grade: 1, percentage: 82 },
    { grade: 2, percentage: null },
  ],
};

const subtractionRow: SkillTableRow = {
  competencyId: "math.subtraction.mental",
  subjectLabel: "Mathematics",
  skillLabel: "Subtraction",
  grades: [
    { grade: 1, percentage: 61 },
    { grade: 2, percentage: null },
  ],
};

describe("SkillMasteryTable", () => {
  it("renders one row per entry, with subject/skill text and score per grade cell", () => {
    render(<SkillMasteryTable rows={[additionRow]} />);

    const row = screen.getByRole("row", { name: /Mathematics.*Addition/ });
    expect(row).toBeInTheDocument();
    expect(screen.getByText("82%")).toBeInTheDocument();
  });

  it("never renders 0% for a null grade entry", () => {
    render(<SkillMasteryTable rows={[additionRow]} />);

    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryAllByText("—").length).toBeGreaterThan(0);
  });

  it("renders one independent row per skill", () => {
    render(<SkillMasteryTable rows={[additionRow, subtractionRow]} />);

    expect(screen.getByText("82%")).toBeInTheDocument();
    expect(screen.getByText("61%")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2 body rows
  });

  it("renders header-only content without throwing when rows is empty", () => {
    render(<SkillMasteryTable rows={[]} />);

    expect(screen.getByRole("table", { name: "Skill mastery by grade" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(1);
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the table aria-label and column headers in French", () => {
      render(
        <MemoryRouter initialEntries={["/fr/parent"]}>
          <Routes>
            <Route path="/:lang/*" element={<SkillMasteryTable rows={[additionRow]} />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(
        screen.getByRole("table", { name: "Maîtrise des compétences par niveau" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("columnheader", { name: "Matière" })).toBeInTheDocument();
      expect(screen.getByRole("columnheader", { name: "Compétence" })).toBeInTheDocument();
    });
  });
});
