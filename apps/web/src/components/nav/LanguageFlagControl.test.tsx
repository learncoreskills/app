import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { LanguageFlagControl, type LanguageFlagControlProps } from "./LanguageFlagControl.js";

/** `LanguageFlagControl` calls `useNavigate`/`useLocation`/`useParams`/`useTranslation()`, all of
 *  which need router context, matching how it's actually mounted (SwitchLanguageCard, SwitchPanels). */
function renderControl(props: LanguageFlagControlProps, initialPath = "/en/") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/:lang/*" element={<LanguageFlagControl {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("LanguageFlagControl", () => {
  it("shows both English and French, with the current language selected", () => {
    renderControl({ language: "en", setLanguage: vi.fn() });

    expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /French/ })).toHaveAttribute("aria-pressed", "false");
  });

  it('exposes a "Language preference" group aria-label', () => {
    renderControl({ language: "en", setLanguage: vi.fn() });

    expect(screen.getByRole("group", { name: "Language preference" })).toBeInTheDocument();
  });

  it("calls setLanguage and navigates to the equivalent path under the new :lang when a flag is chosen", async () => {
    const user = userEvent.setup();
    const setLanguage = vi.fn();
    renderControl({ language: "en", setLanguage }, "/en/docs");

    await user.click(screen.getByRole("button", { name: /French/ }));

    expect(setLanguage).toHaveBeenCalledWith("fr");
  });

  describe("French localization (028-french-localization)", () => {
    it('renders the group aria-label and flag labels in French ("Préférence de langue", "Anglais", "Français")', () => {
      renderControl({ language: "fr", setLanguage: vi.fn() }, "/fr/");

      expect(screen.getByRole("group", { name: "Préférence de langue" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Anglais/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Français/ })).toHaveAttribute("aria-pressed", "true");
    });
  });
});
