import { createChildProfile } from "@learncoreskills/profiles";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";

import { siteConfig } from "../../config/siteConfig.js";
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
  it("shows the support link only when a donation address is configured", () => {
    const view = (donationUrl: string) => (
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea config={{ ...siteConfig, donationUrl }} />
        </ProfilesProvider>
      </MemoryRouter>
    );
    const { rerender } = render(view(""));
    expect(screen.queryByRole("link", { name: "Support the project" })).toBeNull();
    rerender(view("https://example.org/donate"));
    expect(screen.getByRole("link", { name: "Support the project" })).toHaveAttribute("href", "https://example.org/donate");
  });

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

  it("links to the encrypted backup page even with zero profiles", () => {
    renderAtLang("en");
    expect(screen.getByRole("link", { name: "Encrypted backup to GitHub" }).getAttribute("href")).toBe("/en/parent/backup");
    renderAtLang("fr");
    expect(screen.getByRole("link", { name: "Sauvegarde chiffrée sur GitHub" })).toBeInTheDocument();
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

  it("shows the overall and mathematics webs plus the birth-year prompt for a new child with no practice or grade (046 US1)", () => {
    createChildProfile(window.localStorage, "Alex");
    render(
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea />
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Whole-child skill map" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
    expect(screen.getByText(/Enter your child's year of birth/)).toBeInTheDocument();
  });

  it("does not show the 'What your child will learn' reference with or without an active child (046 US3)", () => {
    const renderArea = () =>
      render(
        <MemoryRouter>
          <ProfilesProvider>
            <ParentArea />
          </ProfilesProvider>
        </MemoryRouter>,
      );

    const { unmount } = renderArea();
    expect(screen.queryByRole("heading", { name: "What your child will learn" })).not.toBeInTheDocument();
    unmount();

    createChildProfile(window.localStorage, "Alex");
    renderArea();
    expect(screen.queryByRole("heading", { name: "What your child will learn" })).not.toBeInTheDocument();
    expect(screen.queryByRole("list", { name: /subject/i })).not.toBeInTheDocument();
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
