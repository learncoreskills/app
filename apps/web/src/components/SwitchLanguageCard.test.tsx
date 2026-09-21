import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { SwitchLanguageCard } from "./SwitchLanguageCard.js";

// 027-seo-optimization: LanguageFlagControl now navigates (useNavigate/useLocation/useParams), so
// every render needs router context — matching how it's actually mounted in the app (inside
// AppShell's <BrowserRouter>).
function renderCard(setLanguage: (language: "en" | "fr") => void, initialPath = "/en/") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <SwitchLanguageCard setLanguage={setLanguage} />
    </MemoryRouter>,
  );
}

describe("SwitchLanguageCard", () => {
  it("renders as a card with id=switch-language, matching the Subjects card pattern", () => {
    const { container } = renderCard(vi.fn());

    const root = container.querySelector("#switch-language");
    expect(root).not.toBeNull();
    expect(root).toHaveClass("card");
  });

  // someimprovements.md #15: selection follows the URL, not a passed-in language prop (removed).
  it("shows both English and French, with the URL's language selected", () => {
    renderCard(vi.fn());

    expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /French/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("calls setLanguage when a different flag is chosen", async () => {
    const user = userEvent.setup();
    const setLanguage = vi.fn();
    renderCard(setLanguage);

    await user.click(screen.getByRole("button", { name: /French/ }));

    expect(setLanguage).toHaveBeenCalledWith("fr");
  });

  describe("French localization (028-french-localization)", () => {
    function renderCardFr(setLanguage: (language: "en" | "fr") => void) {
      return render(
        <MemoryRouter initialEntries={["/fr/"]}>
          <Routes>
            <Route path="/:lang/*" element={<SwitchLanguageCard setLanguage={setLanguage} />} />
          </Routes>
        </MemoryRouter>,
      );
    }

    it('renders the "Changer de langue" heading and French flag labels ("Anglais"/"Français")', () => {
      renderCardFr(vi.fn());

      expect(screen.getByText("Changer de langue")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Anglais/ })).toHaveAttribute("aria-pressed", "false");
      expect(screen.getByRole("button", { name: /Français/ })).toHaveAttribute("aria-pressed", "true");
    });
  });
});
