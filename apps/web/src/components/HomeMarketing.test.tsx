import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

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
  it.each(["en", "fr"] as const)("has prefixed links (%s)", (lang) => {
    renderMarketing(lang);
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
