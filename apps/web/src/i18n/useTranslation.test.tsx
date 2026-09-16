import { renderHook } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { strings, type StringKey } from "./strings.js";
import { useTranslation } from "./useTranslation.js";

function wrapperFor(initialPath: string) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/:lang/*" element={children} />
          <Route path="*" element={children} />
        </Routes>
      </MemoryRouter>
    );
  };
}

describe("useTranslation", () => {
  it("resolves strings for the 'en' :lang param", () => {
    const { result } = renderHook(() => useTranslation(), { wrapper: wrapperFor("/en/docs") });
    expect(result.current.lang).toBe("en");
    expect(result.current.t("nav.home")).toBe("Home");
  });

  it("resolves strings for the 'fr' :lang param", () => {
    const { result } = renderHook(() => useTranslation(), { wrapper: wrapperFor("/fr/docs") });
    expect(result.current.lang).toBe("fr");
    expect(result.current.t("nav.home")).toBe("Accueil");
  });

  it("falls back to 'en' when no :lang param is in scope", () => {
    const { result } = renderHook(() => useTranslation(), { wrapper: wrapperFor("/subjects/mathematics") });
    expect(result.current.lang).toBe("en");
  });

  it("resolves a non-empty string for every currently defined StringKey, in both languages", () => {
    const keys = Object.keys(strings.en) as StringKey[];
    for (const key of keys) {
      expect(strings.en[key].length).toBeGreaterThan(0);
      expect(strings.fr[key].length).toBeGreaterThan(0);
    }
  });
});
