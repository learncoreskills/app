import { createChildProfile } from "@learncoreskills/profiles";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";

import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { ParentArea } from "./ParentArea.js";

beforeEach(() => {
  window.localStorage.clear();
});

/** Renders under a real `/:lang/*` route so `useTranslation()` resolves French, matching how
 *  ParentArea is actually mounted (App.tsx's LanguageRoutes) — 028-french-localization. */
function renderAtLang(lang: "en" | "fr") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/parent`]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/*" element={<ParentArea />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

describe("ParentArea", () => {
  it("shows a create-a-profile-first state when there is no active child", () => {
    render(
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea />
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText(/No active child profile yet/)).toBeInTheDocument();
  });

  it("still offers import with zero existing profiles (restoring onto a fresh device)", () => {
    render(
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea />
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Import a child export file")).toBeInTheDocument();
  });

  it("shows the advancement report, export, and import when a child is active", () => {
    createChildProfile(window.localStorage, "Alex");
    render(
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea />
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("Advancement Report")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export this child's data" })).toBeInTheDocument();
    expect(screen.getByLabelText("Import a child export file")).toBeInTheDocument();
    expect(screen.queryByText(/No active child profile yet/)).not.toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it("shows the create-a-profile-first sentence, the link text, and the import button aria-label in French", () => {
      renderAtLang("fr");

      expect(screen.getByText(/Aucun profil d'enfant actif pour le moment/)).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Créez d'abord un profil d'enfant" }),
      ).toHaveAttribute("href", "/fr/");
      expect(
        screen.getByText(/ou importez ci-dessous un enfant précédemment exporté/),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Importer un fichier d'export d'enfant")).toBeInTheDocument();
    });

    it("shows the advancement report heading, export button, and active-child section aria-label in French", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtLang("fr");

      expect(screen.getByText("Rapport de progression")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Exporter les données de cet enfant" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("region", { name: "Enfant actif" })).toBeInTheDocument();
      expect(screen.queryByText(/No active child profile yet/)).not.toBeInTheDocument();
    });
  });

  describe("English/French round trip (028-french-localization, US2 FR-002/FR-007)", () => {
    it("re-rendering the same ParentArea instance with :lang switched to 'en' after French shows every string in English again, with no leftover French text", () => {
      createChildProfile(window.localStorage, "Alex");

      let navigateTo: (path: string) => void = () => {
        throw new Error("navigate() called before router mounted");
      };
      function NavigateCapture() {
        navigateTo = useNavigate();
        return null;
      }

      render(
        <MemoryRouter initialEntries={["/fr/parent"]}>
          <ProfilesProvider>
            <NavigateCapture />
            <Routes>
              <Route path="/:lang/*" element={<ParentArea />} />
            </Routes>
          </ProfilesProvider>
        </MemoryRouter>,
      );

      expect(screen.getByText("Rapport de progression")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Exporter les données de cet enfant" }),
      ).toBeInTheDocument();

      act(() => {
        navigateTo("/en/parent");
      });

      expect(screen.getByText("Advancement Report")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Export this child's data" })).toBeInTheDocument();
      expect(screen.queryByText("Rapport de progression")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Exporter les données de cet enfant" }),
      ).not.toBeInTheDocument();
    });
  });
});
