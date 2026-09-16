import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { SwitchLanguageCard } from "./SwitchLanguageCard.js";

// 027-seo-optimization: LanguageFlagControl now navigates (useNavigate/useLocation/useParams), so
// every render needs router context — matching how it's actually mounted in the app (inside
// AppShell's <BrowserRouter>).
function renderCard(language: "en" | "fr", setLanguage: (language: "en" | "fr") => void) {
  return render(
    <MemoryRouter initialEntries={["/en/"]}>
      <SwitchLanguageCard language={language} setLanguage={setLanguage} />
    </MemoryRouter>,
  );
}

describe("SwitchLanguageCard", () => {
  it("renders as a card with id=switch-language, matching the Subjects card pattern", () => {
    const { container } = renderCard("en", vi.fn());

    const root = container.querySelector("#switch-language");
    expect(root).not.toBeNull();
    expect(root).toHaveClass("card");
  });

  it("shows both English and French, with the current language selected", () => {
    renderCard("en", vi.fn());

    expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /French/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("calls setLanguage when a different flag is chosen", async () => {
    const user = userEvent.setup();
    const setLanguage = vi.fn();
    renderCard("en", setLanguage);

    await user.click(screen.getByRole("button", { name: /French/ }));

    expect(setLanguage).toHaveBeenCalledWith("fr");
  });

  describe("French localization (028-french-localization)", () => {
    function renderCardFr(language: "en" | "fr", setLanguage: (language: "en" | "fr") => void) {
      return render(
        <MemoryRouter initialEntries={["/fr/"]}>
          <Routes>
            <Route
              path="/:lang/*"
              element={<SwitchLanguageCard language={language} setLanguage={setLanguage} />}
            />
          </Routes>
        </MemoryRouter>,
      );
    }

    it('renders the "Changer de langue" heading and French flag labels ("Anglais"/"Français")', () => {
      renderCardFr("en", vi.fn());

      expect(screen.getByText("Changer de langue")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Anglais/ })).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("button", { name: /Français/ })).toHaveAttribute("aria-pressed", "false");
    });
  });
});
