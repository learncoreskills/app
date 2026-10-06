import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { siteConfig } from "../config/siteConfig.js";
import { HouseBanner } from "./HouseBanner.js";

const WITH_URL = { ...siteConfig, donationUrl: "https://example.org/donate" };
const WITHOUT_URL = { ...siteConfig, donationUrl: "" };

function renderBanner(config: typeof siteConfig, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/x`]}>
      <Routes>
        <Route path="/:lang/x" element={<HouseBanner config={config} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("HouseBanner", () => {
  beforeEach(() => window.sessionStorage.clear());
  afterEach(() => window.sessionStorage.clear());

  it("is hidden when no donation URL is configured", () => {
    const { container } = renderBanner(WITHOUT_URL);
    expect(container.querySelector(".house-banner")).toBeNull();
  });

  it("links to About and the donation page", () => {
    renderBanner(WITH_URL);
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/en/about");
    expect(screen.getByRole("link", { name: "Support the project" })).toHaveAttribute("href", "https://example.org/donate");
  });

  it("dismisses and stays dismissed for the session", async () => {
    const user = userEvent.setup();
    const first = renderBanner(WITH_URL);
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(first.container.querySelector(".house-banner")).toBeNull();
    first.unmount();

    const second = renderBanner(WITH_URL);
    expect(second.container.querySelector(".house-banner")).toBeNull();
  });

  it("renders in French", () => {
    renderBanner(WITH_URL, "fr");
    expect(screen.getByRole("button", { name: "Fermer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Soutenir le projet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "À propos" })).toHaveAttribute("href", "/fr/about");
  });
});
