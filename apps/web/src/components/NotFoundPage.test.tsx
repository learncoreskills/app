import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { NotFoundPage } from "./NotFoundPage.js";

describe("NotFoundPage", () => {
  it("renders for an unmatched path under /:lang/* (LanguageRoutes catch-all)", () => {
    render(
      <MemoryRouter initialEntries={["/en/subjects/mathematics"]}>
        <Routes>
          <Route
            path="/:lang/*"
            element={
              <Routes>
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en/");
  });

  it("renders for a bare unmatched path with no :lang segment (AppShell top-level catch-all)", () => {
    render(
      <MemoryRouter initialEntries={["/some/nonsense/path"]}>
        <Routes>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
