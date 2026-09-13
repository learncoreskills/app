import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TierPicker } from "./TierPicker.js";

describe("TierPicker", () => {
  it("offers all 5 tiers", () => {
    render(<TierPicker onStart={vi.fn()} />);
    for (let tier = 1; tier <= 5; tier++) {
      expect(screen.getByRole("option", { name: `Tier ${tier}` })).toBeInTheDocument();
    }
  });

  it("calls onStart with the chosen tier", async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<TierPicker onStart={onStart} />);

    await user.selectOptions(screen.getByLabelText("Tier"), "3");
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith(3);
  });
});
