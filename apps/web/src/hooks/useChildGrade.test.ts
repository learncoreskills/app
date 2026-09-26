import { createChildProfile, setChildGrade } from "@learncoreskills/profiles";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { birthYearForGrade } from "../testBirthYear.js";
import { useChildGrade } from "./useChildGrade.js";

beforeEach(() => {
  window.localStorage.clear();
});

describe("useChildGrade", () => {
  it("returns null when childId is null", () => {
    const { result } = renderHook(() => useChildGrade(null));
    expect(result.current.currentGrade).toBeNull();
    expect(result.current.birthYear).toBeNull();
  });

  it("returns null for a freshly created child with no birth year", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));
    expect(result.current.currentGrade).toBeNull();
  });

  it("setBirthYear persists the year and updates the derived grade", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));

    act(() => result.current.setBirthYear(birthYearForGrade(3)));

    expect(result.current.currentGrade).toBe(3);
    expect(result.current.birthYear).toBe(birthYearForGrade(3));
  });

  it("a changed birth year survives a fresh read (new hook instance)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));
    act(() => result.current.setBirthYear(birthYearForGrade(4)));

    const { result: freshResult } = renderHook(() => useChildGrade(child.id));
    expect(freshResult.current.currentGrade).toBe(4);
  });

  it('derives "P" for a pre-school birth year', () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { result } = renderHook(() => useChildGrade(child.id));

    act(() => result.current.setBirthYear(birthYearForGrade("P")));

    expect(result.current.currentGrade).toBe("P");
  });

  it("falls back to a legacy stored grade when there is no birth year, and the birth year then wins (044 US2)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    setChildGrade(window.localStorage, child.id, 4);
    const { result } = renderHook(() => useChildGrade(child.id));
    expect(result.current.currentGrade).toBe(4);
    expect(result.current.birthYear).toBeNull();

    act(() => result.current.setBirthYear(birthYearForGrade(2)));

    expect(result.current.currentGrade).toBe(2);
  });

  it("re-reads when childId changes", () => {
    const alex = createChildProfile(window.localStorage, "Alex");
    const sam = createChildProfile(window.localStorage, "Sam");
    const { result, rerender } = renderHook(({ id }: { id: string }) => useChildGrade(id), {
      initialProps: { id: alex.id },
    });
    act(() => result.current.setBirthYear(birthYearForGrade(2)));
    expect(result.current.currentGrade).toBe(2);

    rerender({ id: sam.id });
    expect(result.current.currentGrade).toBeNull();
  });
});
