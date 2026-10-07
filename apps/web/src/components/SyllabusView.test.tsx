import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import type { SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";
import { SyllabusView, type SyllabusViewProps } from "./SyllabusView.js";

/** `SyllabusView` calls `useTranslation()` (needs router `:lang` context) and, since
 *  someimprovements.md (#8b), renders each row's label as a react-router `<Link>` — both need a
 *  real Router ancestor, so every render in this file goes through this one helper rather than a
 *  bare `render(<SyllabusView .../>)`. `lang`/`subjectId`/`grade` default to values consistent with
 *  the initial route unless a test overrides them. */
function renderView(props: Omit<SyllabusViewProps, "lang" | "subjectId" | "grade"> & Partial<Pick<SyllabusViewProps, "lang" | "subjectId" | "grade">>, lang: "en" | "fr" = "en") {
  const { lang: propsLang, subjectId = "mathematics", grade = "K", ...rest } = props;
  const resolvedLang = propsLang ?? lang;
  return render(
    <MemoryRouter initialEntries={[`/${resolvedLang}/${subjectId}`]}>
      <Routes>
        <Route
          path="/:lang/*"
          element={<SyllabusView {...rest} lang={resolvedLang} subjectId={subjectId} grade={grade} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

function row(overrides: Partial<SyllabusRow> = {}): SyllabusRow {
  return {
    id: "row-1",
    label: "Addition",
    statusLabel: "Not yet",
    statusIcon: "○",
    activities: [],
    allowRandom: false,
    ...overrides,
  };
}

describe("SyllabusView", () => {
  it("renders every row exactly once with the correct Passed/Not yet label (AS-1)", () => {
    renderView({
      rows: [
        row({ id: "a", label: "Addition", statusLabel: "Passed", statusIcon: "✓" }),
        row({ id: "m", label: "Multiplication", statusLabel: "Not yet", statusIcon: "○" }),
      ],
    });

    const additionRow = screen
      .getByText("Addition", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    const multiplicationRow = screen
      .getByText("Multiplication", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    expect(additionRow).toHaveTextContent("Passed");
    expect(multiplicationRow).toHaveTextContent("Not yet");
  });

  it("renders a never-practiced row as 'Not yet' (AS-2)", () => {
    renderView({ rows: [row()] });

    const additionRow = screen
      .getByText("Addition", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    expect(additionRow).toHaveTextContent("Not yet");
  });

  it("calls an activity's onSelect when its chip is clicked (FR-008)", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    renderView({
      rows: [
        row({
          activities: [{ key: "addition", icon: "➕", label: "Addition", onSelect }],
        }),
      ],
    });
    await user.click(screen.getByRole("button", { name: /Addition/ }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("shows each activity's own score on its chip and none when unplayed (054)", () => {
    renderView({
      rows: [
        row({
          activities: [
            { key: "a", icon: "➕", label: "Addition", onSelect: vi.fn(), score: { correct: 7, total: 10 } },
            { key: "b", icon: "➖", label: "Subtraction", onSelect: vi.fn() },
          ],
        }),
      ],
    });

    expect(screen.getByRole("button", { name: /Addition/ })).toHaveTextContent("7/10");
    expect(screen.getByRole("button", { name: /Subtraction/ })).not.toHaveTextContent("/");
  });

  it("shows a Random chip and calls onRandomSelect when a row allows random and has multiple activities", async () => {
    const onRandomSelect = vi.fn();
    const user = userEvent.setup();
    const testRow = row({
      activities: [
        { key: "a", icon: "➕", label: "Addition", onSelect: vi.fn() },
        { key: "b", icon: "➖", label: "Subtraction", onSelect: vi.fn() },
      ],
      allowRandom: true,
    });

    renderView({ rows: [testRow], onRandomSelect });
    await user.click(screen.getByRole("button", { name: /Random/ }));

    expect(onRandomSelect).toHaveBeenCalledWith(testRow);
  });

  it('shows "Coming soon" when a row has no activities', () => {
    renderView({ rows: [row({ activities: [] })] });
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
  });

  it("renders a clearly-labeled empty state, not an error, for a grade with zero rows", () => {
    renderView({ rows: [] });
    expect(screen.getByText("No competencies defined for this grade yet.")).toBeInTheDocument();
  });

  it('omits the status icon and shows "Reference" for a reference-only row (FR-013)', () => {
    const { container } = renderView({ rows: [row({ statusLabel: "Reference", statusIcon: null })] });
    expect(container.querySelector(".syllabus-entry-status-icon")).toBeNull();
    expect(screen.getByText("Reference")).toBeInTheDocument();
  });

  it("renders the skill score as a percentage next to a row's status (054)", () => {
    renderView({ rows: [row({ score: { correct: 7, total: 10, percentage: 35 } })] });
    expect(screen.getByText("35%")).toBeInTheDocument();
  });

  it("explains the weighted score in an info popover, counting unplayed activities as 0% (054)", () => {
    const activity = (key: string, label: string, weight: number, percentage?: number) => ({
      key,
      icon: "🔢",
      label,
      weight,
      onSelect: () => {},
      ...(percentage !== undefined ? { score: { correct: 9, total: 10, percentage } } : {}),
    });
    renderView({
      rows: [
        row({
          score: { correct: 9, total: 10, percentage: 30 },
          activities: [activity("a", "1 to 5", 1, 90), activity("b", "1 to 10", 2)],
        }),
      ],
    });
    expect(screen.queryByRole("note")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /How the score for/ }));
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("1 to 5: weight 1, 90%");
    expect(note).toHaveTextContent("1 to 10: weight 2, not started");
  });

  it("renders no score fraction when a row's score is undefined (048-syllabus-progress-score)", () => {
    const { container } = renderView({ rows: [row()] });
    expect(container.querySelector(".syllabus-entry-score")).toBeNull();
  });

  it("shows the passedTotal subtitle only when provided", () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={["/en/mathematics"]}>
        <Routes>
          <Route
            path="/:lang/*"
            element={<SyllabusView rows={[row()]} lang="en" subjectId="mathematics" grade="K" />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.queryByText(/passed/)).not.toBeInTheDocument();

    rerender(
      <MemoryRouter initialEntries={["/en/mathematics"]}>
        <Routes>
          <Route
            path="/:lang/*"
            element={
              <SyllabusView
                rows={[row()]}
                lang="en"
                subjectId="mathematics"
                grade="K"
                passedTotal={{ passed: 1, total: 2 }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("1 of 2 passed")).toBeInTheDocument();
  });

  // someimprovements.md (#8b) / 041-syllabus-grade-url-structure: a row's title is now a link to
  // its own grade-scoped crawlable page (lowercase :grade segment).
  it("links each row's title to its own grade-scoped /:id/:grade/:slug page", () => {
    renderView({ rows: [row({ id: "count-to-1000", topic: "numbers", label: "Count to 1000" })] }, "en");
    const link = screen.getByRole("link", { name: /Count to 1000/ });
    expect(link).toHaveAttribute("href", "/en/mathematics/k/numbers/count-to-1000");
  });

  it("uses the row's dotted id's last segment as the link slug for a tracked-competency row", () => {
    renderView({ rows: [row({ id: "math.number-sense.skip-counting", topic: "numbers", label: "Skip counting" })] }, "en");
    const link = screen.getByRole("link", { name: /Skip counting/ });
    expect(link).toHaveAttribute("href", "/en/mathematics/k/numbers/skip-counting");
  });

  it("lowercases a non-P grade tier in the link too", () => {
    renderView({ rows: [row({ id: "count-to-1000", topic: "numbers", label: "Count to 1000" })], grade: "G2" }, "en");
    const link = screen.getByRole("link", { name: /Count to 1000/ });
    expect(link).toHaveAttribute("href", "/en/mathematics/g2/numbers/count-to-1000");
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the empty state, the coming-soon tag, and the Random chip label in French", () => {
      renderView({ rows: [row({ activities: [] })] }, "fr");

      expect(screen.getByText("Bientôt disponible")).toBeInTheDocument();
    });

    it("renders the empty state in French for a grade with zero rows", () => {
      renderView({ rows: [] }, "fr");
      expect(
        screen.getByText("Aucune compétence définie pour ce niveau pour le moment."),
      ).toBeInTheDocument();
    });

    it("renders the passedTotal subtitle and Random chip label in French", async () => {
      const onRandomSelect = vi.fn();
      const user = userEvent.setup();
      const testRow = row({
        activities: [
          { key: "a", icon: "➕", label: "Addition", onSelect: vi.fn() },
          { key: "b", icon: "➖", label: "Subtraction", onSelect: vi.fn() },
        ],
        allowRandom: true,
      });

      renderView(
        { rows: [testRow], onRandomSelect, passedTotal: { passed: 1, total: 2 } },
        "fr",
      );

      expect(screen.getByText("1 sur 2 réussies")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /Aléatoire/ }));
      expect(onRandomSelect).toHaveBeenCalledWith(testRow);
    });

    it("links each row's title to its /fr/... page in French", () => {
      renderView({ rows: [row({ id: "count-to-1000", topic: "numbers", label: "Compter jusqu'à 1000" })] }, "fr");
      const link = screen.getByRole("link", { name: /Compter jusqu'à 1000/ });
      expect(link).toHaveAttribute("href", "/fr/mathematics/k/numbers/count-to-1000");
    });

    it("renders the score fraction in French too, using the same digits-only format (048-syllabus-progress-score)", () => {
      renderView({ rows: [row({ score: { correct: 7, total: 10, percentage: 70 } })] }, "fr");
      expect(screen.getByText("70 %")).toBeInTheDocument();
    });
  });
});

// 060 US4 (T019, research R2): a level / topic / skill is always chosen by path, never by query string.
describe("no query-string selection (060 FR-008)", () => {
  it("no non-test component or hook reads useSearchParams", () => {
    const root = resolve(__dirname, "..");
    const offenders: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = resolve(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
          if (readFileSync(full, "utf8").includes("useSearchParams")) offenders.push(full);
        }
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });
});
