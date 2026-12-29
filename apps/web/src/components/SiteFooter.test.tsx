import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadConsentManager, resetConsentForTests } from "../ads/consent.js";
import { siteConfig } from "../config/siteConfig.js";
import { SiteFooter } from "./SiteFooter.js";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:lang/*" element={<SiteFooter />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("SiteFooter", () => {
  it.each(["/en/", "/en/blog/x", "/en/mathematics/G1/activity", "/en/parent", "/en/no/such/page"])(
    "links to privacy, about and contact in English on %s",
    (path) => {
      renderAt(path);
      expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/en/privacy");
      expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/en/about");
      expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/en/contact");
    },
  );

  it("links to the Facebook page in a new tab", () => {
    renderAt("/en/");
    const link = screen.getByRole("link", { name: "Facebook" });
    expect(link).toHaveAttribute("href", "https://www.facebook.com/learncoreskills");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("uses French labels and prefix under /fr", () => {
    renderAt("/fr/parent");
    expect(screen.getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", "/fr/privacy");
    expect(screen.getByRole("link", { name: "À propos" })).toHaveAttribute("href", "/fr/about");
  });
});

describe("SiteFooter consent link (058 US4)", () => {
  afterEach(() => {
    resetConsentForTests();
    document.head.querySelectorAll('script[src*="fundingchoicesmessages"]').forEach((s) => s.remove());
    delete window.googlefc;
  });

  it("has no Privacy choices link until the consent message is active", () => {
    renderAt("/en/parent");
    expect(screen.queryByRole("button", { name: "Privacy choices" })).not.toBeInTheDocument();
  });

  it("shows it once the consent message loads, in both languages, and reopens the message", async () => {
    const show = vi.fn();
    window.googlefc = { showRevocationMessage: show };
    const en = renderAt("/en/blog/x");
    act(() => {
      loadConsentManager({ ...siteConfig, adsEnabled: true });
    });
    await userEvent.click(screen.getByRole("button", { name: "Privacy choices" }));
    expect(show).toHaveBeenCalledTimes(1);
    en.unmount();

    renderAt("/fr/blog/x");
    expect(screen.getByRole("button", { name: "Choix de confidentialité" })).toBeInTheDocument();
  });

  it("shows Privacy choices on a rendered home once the manager loads and reopens on click (061 US4)", async () => {
    const show = vi.fn();
    window.googlefc = { showRevocationMessage: show };
    renderAt("/en/");
    expect(screen.queryByRole("button", { name: "Privacy choices" })).not.toBeInTheDocument();
    act(() => {
      loadConsentManager({ ...siteConfig, adsEnabled: true });
    });
    await userEvent.click(screen.getByRole("button", { name: "Privacy choices" }));
    expect(show).toHaveBeenCalledTimes(1);
  });
});
