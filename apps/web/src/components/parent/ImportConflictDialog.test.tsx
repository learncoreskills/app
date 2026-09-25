import type { ParsedChildExport } from "@learncoreskills/child-export";
import { listChildProfiles, upsertChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { readMasterySignals } from "../../storage/masterySignals.js";
import { ImportConflictDialog } from "./ImportConflictDialog.js";

beforeEach(() => {
  window.localStorage.clear();
});

const parsed: ParsedChildExport = {
  profile: { id: "child-1", alias: "Riley", createdAt: 500, currentGrade: null },
  masterySignals: [
    {
      competencyId: "math.addition.mental",
      grade: 1,
      correct: true,
      timeMs: 1000,
      timestamp: 999,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
    },
  ],
};

describe("ImportConflictDialog", () => {
  it("importing as a new profile leaves the existing profile untouched and adds a second one", async () => {
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "Old Alias", createdAt: 1 });
    const onResolved = vi.fn();
    const user = userEvent.setup();

    render(<ImportConflictDialog parsed={parsed} onResolved={onResolved} onCancel={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Import as a new profile" }));

    expect(onResolved).toHaveBeenCalledTimes(1);
    const newId = onResolved.mock.calls[0]?.[0] as string;
    expect(newId).not.toBe("child-1");

    const profiles = listChildProfiles(window.localStorage);
    expect(profiles).toHaveLength(2);
    expect(profiles.find((p) => p.id === "child-1")).toEqual({
      id: "child-1",
      alias: "Old Alias",
      createdAt: 1,
    });
    expect(readMasterySignals(newId)).toHaveLength(1);
  });

  it("replacing the existing profile overwrites it in place", async () => {
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "Old Alias", createdAt: 1 });
    const onResolved = vi.fn();
    const user = userEvent.setup();

    render(<ImportConflictDialog parsed={parsed} onResolved={onResolved} onCancel={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Replace this profile's data" }));

    expect(onResolved).toHaveBeenCalledWith("child-1");
    expect(listChildProfiles(window.localStorage)).toEqual([
      { id: "child-1", alias: "Riley", createdAt: 500, currentGrade: null },
    ]);
    expect(readMasterySignals("child-1")).toHaveLength(1);
  });

  it("cancel writes nothing and calls onCancel", async () => {
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "Old Alias", createdAt: 1 });
    const onCancel = vi.fn();
    const user = userEvent.setup();

    render(<ImportConflictDialog parsed={parsed} onResolved={vi.fn()} onCancel={onCancel} />);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(listChildProfiles(window.localStorage)).toEqual([
      { id: "child-1", alias: "Old Alias", createdAt: 1 },
    ]);
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the dialog aria-label, conflict message (with the child's alias), and button labels in French", () => {
      render(
        <MemoryRouter initialEntries={["/fr/parent"]}>
          <Routes>
            <Route
              path="/:lang/*"
              element={<ImportConflictDialog parsed={parsed} onResolved={vi.fn()} onCancel={vi.fn()} />}
            />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByRole("dialog", { name: "Résoudre le conflit d'import" })).toBeInTheDocument();
      expect(screen.getByText(/Un profil correspondant à « Riley »/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Importer comme nouveau profil" })).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Remplacer les données de ce profil" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    });
  });
});
