import type { ChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { SwitchPanels, type SwitchPanelsProps } from "./SwitchPanels.js";

function makeChild(id: string, alias: string): ChildProfile {
  return { id, alias, createdAt: 1, currentGrade: null };
}

/** `SwitchPanels` (via `LanguageFlagControl`) calls `useTranslation()`/`useNavigate`/`useParams`
 *  (needs router `:lang` context). */
function renderPanels(props: SwitchPanelsProps, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/`]}>
      <Routes>
        <Route path="/:lang/*" element={<SwitchPanels {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

function baseProps(overrides: Partial<SwitchPanelsProps> = {}): SwitchPanelsProps {
  return {
    profiles: [makeChild("1", "Alex")],
    activeChildId: "1",
    onSwitchKid: vi.fn(),
    onCreateKid: vi.fn(),
    language: "en",
    setLanguage: vi.fn(),
    ...overrides,
  };
}

describe("SwitchPanels", () => {
  it("opens the kid panel and shows the profile list when its trigger is clicked", async () => {
    const user = userEvent.setup();
    renderPanels(baseProps());

    await user.click(screen.getByTitle("Switch child"));

    expect(screen.getByText("Switch kid")).toBeInTheDocument();
  });

  it("opens the language panel and shows the language flag control when its trigger is clicked", async () => {
    const user = userEvent.setup();
    renderPanels(baseProps());

    await user.click(screen.getByTitle("Switch language"));

    expect(screen.getByRole("group", { name: "Language preference" })).toBeInTheDocument();
  });

  it("closes the kid panel when its close button is clicked", async () => {
    const user = userEvent.setup();
    renderPanels(baseProps());

    await user.click(screen.getByTitle("Switch child"));
    expect(screen.getByText("Switch kid")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close panel" }));
    expect(screen.queryByText("Switch kid")).not.toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the trigger titles/sr-only text, panel headings, form labels, and close button in French", async () => {
      const user = userEvent.setup();
      renderPanels(baseProps(), "fr");

      expect(screen.getByTitle("Changer d'enfant")).toBeInTheDocument();
      expect(screen.getByTitle("Changer de langue")).toBeInTheDocument();

      await user.click(screen.getByTitle("Changer d'enfant"));

      expect(screen.getByRole("heading", { name: "Changer d'enfant" })).toBeInTheDocument();
      expect(screen.getByLabelText("Prénom de l'enfant")).toBeInTheDocument();
      expect(screen.getByLabelText("Niveau")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Ajouter l'enfant" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Fermer le panneau" })).toBeInTheDocument();
    });

    it('shows "Ajoutez votre premier enfant" when no profiles exist yet, in French', async () => {
      const user = userEvent.setup();
      renderPanels(baseProps({ profiles: [], activeChildId: null }), "fr");

      await user.click(screen.getByTitle("Changer d'enfant"));

      expect(screen.getByText("Ajoutez votre premier enfant")).toBeInTheDocument();
    });

    it("renders the language panel heading in French", async () => {
      const user = userEvent.setup();
      renderPanels(baseProps(), "fr");

      await user.click(screen.getByTitle("Changer de langue"));

      expect(screen.getByRole("heading", { name: "Changer de langue" })).toBeInTheDocument();
    });
  });
});
