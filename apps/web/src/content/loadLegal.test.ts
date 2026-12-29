import { describe, expect, it } from "vitest";

import { siteConfig } from "../config/siteConfig.js";
import { LEGAL_PAGE_IDS, legalTitle, loadLegal } from "./loadLegal.js";

describe("loadLegal", () => {
  it("has every page in both languages", () => {
    for (const page of LEGAL_PAGE_IDS) {
      for (const lang of ["en", "fr"] as const) {
        expect(loadLegal(page, lang).length).toBeGreaterThan(200);
      }
    }
  });

  it("resolves the placeholders from siteConfig", () => {
    for (const page of LEGAL_PAGE_IDS) {
      for (const lang of ["en", "fr"] as const) {
        const text = loadLegal(page, lang);
        expect(text).not.toContain("{{");
      }
    }
    expect(loadLegal("contact", "en")).toContain(siteConfig.contactEmail);
    expect(loadLegal("about", "fr")).toContain(siteConfig.region);
  });

  it("privacy text says there is no advertising", () => {
    expect(loadLegal("privacy", "en")).toContain("shows no advertising");
    expect(loadLegal("privacy", "fr")).toContain("n'affiche aucune publicité");
    for (const lang of ["en", "fr"] as const) expect(loadLegal("privacy", lang)).not.toMatch(/AdSense/i);
  });

  it("rejects an unknown page", () => {
    expect(() => loadLegal("cookies", "en")).toThrow(/unknown legal page/);
  });

  it("derives a title from the first heading", () => {
    expect(legalTitle("privacy", "en")).toBe("Privacy policy");
    expect(legalTitle("privacy", "fr")).toBe("Politique de confidentialité");
  });
});
