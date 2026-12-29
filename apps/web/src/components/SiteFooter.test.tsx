import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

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
