import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { appendMasterySignal } from "../../storage/masterySignals.js";
import { AdvancementReport } from "./AdvancementReport.js";

beforeEach(() => {
  window.localStorage.clear();
});

describe("AdvancementReport", () => {
  it("shows a no-progress-yet state for a child with no recorded signals", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByText(/No progress yet/)).toBeInTheDocument();
  });

  it("shows real per-competency mastery for a child with recorded signals", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    for (let i = 0; i < 5; i++) {
      appendMasterySignal(child.id, {
        competencyId: "math.addition.mental",
        tier: 1,
        correct: true,
        timeMs: 1000,
        timestamp: Date.now(),
        questionId: `q${i}`,
      });
    }

    render(<AdvancementReport childId={child.id} />);

    expect(screen.queryByText(/No progress yet/)).not.toBeInTheDocument();
    expect(screen.getByText(/Mental addition mastery/)).toBeInTheDocument();
  });
});
