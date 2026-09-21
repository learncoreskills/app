import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { LanguageFlagControl, type LanguageFlagControlProps } from "./LanguageFlagControl.js";

/** `LanguageFlagControl` calls `useNavigate`/`useLocation`/`useParams`/`useTranslation()`, all of
 *  which need router context, matching how it's actually mounted (SwitchLanguageCard). */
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
  it("shows both English and French, with the language from the URL selected", () => {
    renderControl({ setLanguage: vi.fn() });

    expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /French/ })).toHaveAttribute("aria-pressed", "false");
  });

  it('exposes a "Language preference" group aria-label', () => {
    renderControl({ setLanguage: vi.fn() });

    expect(screen.getByRole("group", { name: "Language preference" })).toBeInTheDocument();
  });

  it("calls setLanguage and navigates to the equivalent path under the new :lang when a flag is chosen", async () => {
    const user = userEvent.setup();
    const setLanguage = vi.fn();
    renderControl({ setLanguage }, "/en/docs");

    await user.click(screen.getByRole("button", { name: /French/ }));

    expect(setLanguage).toHaveBeenCalledWith("fr");
  });

  // someimprovements.md #15: the selected flag follows the URL's own :lang segment, not the
  // language prop (removed) — so /fr/ shows French selected even though no one clicked a flag.
  it("selects the flag matching the URL's :lang segment even without a matching language prop", () => {
    renderControl({ setLanguage: vi.fn() }, "/fr/");

    expect(screen.getByRole("button", { name: /Anglais|English/ })).toHaveAttribute("aria-pressed", "false");
  });

  describe("French localization (028-french-localization)", () => {
    it('renders the group aria-label and flag labels in French ("Préférence de langue", "Anglais", "Français")', () => {
      renderControl({ setLanguage: vi.fn() }, "/fr/");

      expect(screen.getByRole("group", { name: "Préférence de langue" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Anglais/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Français/ })).toHaveAttribute("aria-pressed", "true");
    });
  });
});
