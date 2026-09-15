import { createChildProfile } from "@learncoreskills/profiles";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useChildGrade } from "./useChildGrade.js";

beforeEach(() => {
  window.localStorage.clear();
});

describe("useChildGrade", () => {
  it("returns null when childId is null", () => {
    const { result } = renderHook(() => useChildGrade(null));
    expect(result.current.currentGrade).toBeNull();
  });

  it("returns null for a freshly created child with no grade set", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));
    expect(result.current.currentGrade).toBeNull();
  });

  it("setGrade persists the grade and updates the returned value", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));

    act(() => result.current.setGrade(3));

    expect(result.current.currentGrade).toBe(3);
  });

  it("a changed grade survives a fresh read (new hook instance)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));
    act(() => result.current.setGrade(4));

    const { result: freshResult } = renderHook(() => useChildGrade(child.id));
    expect(freshResult.current.currentGrade).toBe(4);
  });

  it('setGrade accepts "P" (017-baseline-mastery-tracking) and persists it', () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));

    act(() => result.current.setGrade("P"));

    expect(result.current.currentGrade).toBe("P");

    const { result: freshResult } = renderHook(() => useChildGrade(child.id));
    expect(freshResult.current.currentGrade).toBe("P");
  });

  it("re-reads when childId changes", () => {
    const alex = createChildProfile(window.localStorage, "Alex");
    const sam = createChildProfile(window.localStorage, "Sam");
    const { result, rerender } = renderHook(({ id }: { id: string }) => useChildGrade(id), {
      initialProps: { id: alex.id },
    });
    act(() => result.current.setGrade(2));
    expect(result.current.currentGrade).toBe(2);

    rerender({ id: sam.id });
    expect(result.current.currentGrade).toBeNull();
  });
});
