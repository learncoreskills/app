import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { MIN_AD_CONTENT_WORDS } from "../ads/adPolicy.js";
import { readableWordCount } from "../ads/readableWords.js";
import { HomeMarketing } from "./HomeMarketing.js";

function renderMarketing(lang: "en" | "fr") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/`]}>
      <Routes>
        <Route path="/:lang/*" element={<HomeMarketing />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("HomeMarketing", () => {
  it.each(["en", "fr"] as const)("has enough readable text and prefixed links (%s)", (lang) => {
    const { container } = renderMarketing(lang);
    expect(readableWordCount(container.textContent ?? "")).toBeGreaterThanOrEqual(
      MIN_AD_CONTENT_WORDS,
    );
    for (const page of ["about", "privacy", "parent"]) {
      const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
      expect(hrefs).toContain(`/${lang}/${page}`);
    }
  });

  it("renders French headings, not English ones", () => {
    renderMarketing("fr");
    expect(screen.queryByRole("heading", { name: /How mastery works/i })).toBeNull();
    expect(screen.getByRole("heading", { name: /Comment fonctionne la maîtrise/ })).toBeInTheDocument();
  });
});
