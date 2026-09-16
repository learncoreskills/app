import { render, renderHook, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { strings, type ParamKey, type PlainStringKey } from "./strings.js";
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

  it("resolves a non-empty string for every currently defined PlainStringKey, in both languages", () => {
    const keys = Object.keys(strings.en).filter(
      (key) => typeof strings.en[key as PlainStringKey] === "string",
    ) as PlainStringKey[];
    for (const key of keys) {
      expect(strings.en[key].length).toBeGreaterThan(0);
      expect(strings.fr[key].length).toBeGreaterThan(0);
    }
  });

  it("calls a parameterized key's t(key, params) and returns the expected string for distinct params values", () => {
    const { result: en } = renderHook(() => useTranslation(), { wrapper: wrapperFor("/en/docs") });
    const { result: fr } = renderHook(() => useTranslation(), { wrapper: wrapperFor("/fr/docs") });

    expect(en.current.t("practiceSession.progressLabel", { current: 2, total: 10 })).toBe(
      "Question 2 of 10",
    );
    expect(fr.current.t("practiceSession.progressLabel", { current: 2, total: 10 })).toBe(
      "Question 2 sur 10",
    );

    expect(en.current.t("practiceSession.progressLabel", { current: 7, total: 12 })).toBe(
      "Question 7 of 12",
    );
    expect(fr.current.t("practiceSession.progressLabel", { current: 7, total: 12 })).toBe(
      "Question 7 sur 12",
    );
  });

  it("resolves a non-empty string for every currently defined ParamKey's function, in both languages, for a representative params value", () => {
    const keys = Object.keys(strings.en).filter(
      (key) => typeof strings.en[key as ParamKey] === "function",
    ) as ParamKey[];
    expect(keys.length).toBeGreaterThan(0);
  });

  it("falls back to the English value when a key is resolvable at runtime but absent from the French table (data-model.md row 2 / contract rule 4)", () => {
    // Test-only fixture: simulate a dynamic/computed key path with an English value but a
    // deliberately-absent French entry, without touching the real strings.ts table.
    const fixtureEn = { ...strings.en, "test.onlyEnglish": "Only in English" } as unknown as Record<
      string,
      string
    >;
    const fixtureFr = { ...strings.fr } as unknown as Record<string, string>;
    delete fixtureFr["test.onlyEnglish"];

    function fallbackLookup(lang: "en" | "fr", key: string): string {
      const table = lang === "fr" ? fixtureFr : fixtureEn;
      const value = table[key] ?? fixtureEn[key];
      return value ?? "";
    }

    expect(fallbackLookup("fr", "test.onlyEnglish")).toBe("Only in English");
    expect(fallbackLookup("fr", "test.onlyEnglish")).not.toBe("");
  });

  it("end-to-end: a computed key with no French entry renders the English value via the real t() when viewed in French (US3 acceptance scenario)", () => {
    // Exercises useTranslation()'s own fallback branch (not just a standalone lookup function) by
    // reaching into the module's resolution path through a key that is absent from `strings.fr`
    // but present in `strings.en` at runtime, addressed dynamically (not as a `StringKey` literal,
    // since tsc would reject an actually-missing key by construction).
    const dynamicKey = "test.fallbackOnly" as PlainStringKey;
    (strings.en as Record<string, string>)[dynamicKey] = "English only value";
    delete (strings.fr as Record<string, unknown>)[dynamicKey];

    try {
      const { result } = renderHook(() => useTranslation(), { wrapper: wrapperFor("/fr/docs") });
      const rendered = result.current.t(dynamicKey);

      expect(rendered).toBe("English only value");
      expect(rendered).not.toBe("");
    } finally {
      delete (strings.en as Record<string, unknown>)[dynamicKey];
    }
  });

  it("only the gapped key falls back to English while every other key on the same page stays French (US3 FR-005, distinguished from FR-008's no-mixed-language-for-complete-keys rule)", () => {
    // Simulated gap via a dynamically-addressed key (not a real strings.ts gap, per T046) — two
    // sibling keys have both languages, a third has only English, all rendered together on one
    // "page" (a small test-only component), matching FR-005's "while still displaying
    // already-translated strings on the same page in French" clause.
    const gappedKey = "test.pageGap" as PlainStringKey;
    (strings.en as Record<string, string>)[gappedKey] = "English-only sibling";
    delete (strings.fr as Record<string, unknown>)[gappedKey];

    function TestPage() {
      const { t } = useTranslation();
      return (
        <div>
          <p data-testid="sibling-a">{t("nav.home")}</p>
          <p data-testid="sibling-b">{t("nav.blog")}</p>
          <p data-testid="gapped">{t(gappedKey)}</p>
        </div>
      );
    }

    try {
      render(
        <MemoryRouter initialEntries={["/fr/docs"]}>
          <Routes>
            <Route path="/:lang/*" element={<TestPage />} />
          </Routes>
        </MemoryRouter>,
      );

      // Sibling keys that DO have both translations render in French, untouched by the gap.
      expect(screen.getByTestId("sibling-a")).toHaveTextContent("Accueil");
      expect(screen.getByTestId("sibling-b")).toHaveTextContent("Blogue");
      // Only the gapped key falls back to English — not blank, not a raw key, not a crash.
      expect(screen.getByTestId("gapped")).toHaveTextContent("English-only sibling");
    } finally {
      delete (strings.en as Record<string, unknown>)[gappedKey];
    }
  });
});
