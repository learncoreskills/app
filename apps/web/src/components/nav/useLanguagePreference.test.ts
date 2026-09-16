import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useLanguagePreference } from "./useLanguagePreference.js";

beforeEach(() => {
  window.localStorage.clear();
});

describe("useLanguagePreference", () => {
  it('defaults to "en" when no preference has been set', () => {
    const { result } = renderHook(() => useLanguagePreference());
    expect(result.current.language).toBe("en");
  });

  it("setLanguage updates the returned language", () => {
    const { result } = renderHook(() => useLanguagePreference());

    act(() => result.current.setLanguage("fr"));

    expect(result.current.language).toBe("fr");
  });

  it("persists the choice across a fresh hook instance (simulating an app restart)", () => {
    const { result: first } = renderHook(() => useLanguagePreference());
    act(() => first.current.setLanguage("fr"));

    const { result: second } = renderHook(() => useLanguagePreference());

    expect(second.current.language).toBe("fr");
  });
});
