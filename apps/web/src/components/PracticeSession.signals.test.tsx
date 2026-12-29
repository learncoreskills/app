import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { enableSignals, loadSignals } from "../storage/practiceSignals.js";
import { PracticeSession } from "./PracticeSession.js";

function renderSession(childId: string, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/subjects/mathematics`]}>
      <Routes>
        <Route
          path="/:lang/*"
          element={<PracticeSession childId={childId} selections={[{ exerciseKey: "addition", grade: 1 }]} onComplete={vi.fn()} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => window.localStorage.clear());

describe("PracticeSession practice signals (093 US9)", () => {
  it("shows no confusing button unless the parent turned the notes on", () => {
    renderSession("signals-off-child");
    expect(screen.queryByRole("button", { name: /confusing/i })).toBeNull();
  });

  it("stores the question's id, seed and level when the child says it was confusing", () => {
    enableSignals("signals-on-child");
    renderSession("signals-on-child");
    fireEvent.click(screen.getByRole("button", { name: "This was confusing" }));

    expect(screen.getByRole("button", { name: "Thanks, noted!" })).toBeDisabled();
    const [mark] = loadSignals("signals-on-child")!.confusing;
    expect(mark).toMatchObject({ level: "1" });
    expect(mark!.itemId).toBe(`${mark!.activityId}-1-${mark!.seed}`);
    expect(mark!.competencyId).toBeTruthy();
  });

  it("offers the button in French", () => {
    enableSignals("signals-fr-child");
    renderSession("signals-fr-child", "fr");
    expect(screen.getByRole("button", { name: "Ce n'était pas clair" })).toBeInTheDocument();
  });
});
