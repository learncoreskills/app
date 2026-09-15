import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TierPicker } from "./TierPicker.js";

describe("TierPicker", () => {
  it("offers all 5 tiers for the default (addition) operation", () => {
    render(
      <TierPicker selectedExerciseKey="addition" onSelectExercise={vi.fn()} onStart={vi.fn()} />,
    );
    for (let tier = 1; tier <= 5; tier++) {
      expect(screen.getByRole("option", { name: `Tier ${tier}` })).toBeInTheDocument();
    }
  });

  it("offers all four operations", () => {
    render(
      <TierPicker selectedExerciseKey="addition" onSelectExercise={vi.fn()} onStart={vi.fn()} />,
    );
    for (const label of ["Addition", "Subtraction", "Multiplication", "Division"]) {
      expect(screen.getByRole("option", { name: label })).toBeInTheDocument();
    }
  });

  it("calls onStart with the chosen exercise key and tier", async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(
      <TierPicker selectedExerciseKey="addition" onSelectExercise={vi.fn()} onStart={onStart} />,
    );

    await user.selectOptions(screen.getByLabelText("Tier"), "3");
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith("addition", 3);
  });

  it("calls onSelectExercise when the operation changes", async () => {
    const onSelectExercise = vi.fn();
    const user = userEvent.setup();
    render(
      <TierPicker
        selectedExerciseKey="addition"
        onSelectExercise={onSelectExercise}
        onStart={vi.fn()}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Operation"), "division");
    expect(onSelectExercise).toHaveBeenCalledWith("division");
  });
});
