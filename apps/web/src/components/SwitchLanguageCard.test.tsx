import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SwitchLanguageCard } from "./SwitchLanguageCard.js";

describe("SwitchLanguageCard", () => {
  it("renders as a card with id=switch-language, matching the Subjects card pattern", () => {
    const { container } = render(<SwitchLanguageCard language="en" setLanguage={vi.fn()} />);

    const root = container.querySelector("#switch-language");
    expect(root).not.toBeNull();
    expect(root).toHaveClass("card");
  });

  it("shows both English and French, with the current language selected", () => {
    render(<SwitchLanguageCard language="en" setLanguage={vi.fn()} />);

    expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /French/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("calls setLanguage when a different flag is chosen", async () => {
    const user = userEvent.setup();
    const setLanguage = vi.fn();
    render(<SwitchLanguageCard language="en" setLanguage={setLanguage} />);

    await user.click(screen.getByRole("button", { name: /French/ }));

    expect(setLanguage).toHaveBeenCalledWith("fr");
  });
});
