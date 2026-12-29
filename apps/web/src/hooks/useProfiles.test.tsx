import { upsertChildProfile } from "@learncoreskills/profiles";
import { getChildAnswers, recordAnswer } from "@learncoreskills/progress-store";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { getSignals, hydrateProgress } from "../storage/progressCache.js";
import { birthYearForGrade } from "../testBirthYear.js";
import { ProfilesProvider, useProfiles } from "./useProfiles.js";

beforeEach(() => {
  window.localStorage.clear();
});

function wrapper({ children }: { children: ReactNode }) {
  return <ProfilesProvider>{children}</ProfilesProvider>;
}

describe("useProfiles", () => {
  it("starts with no children and no active profile", () => {
    const { result } = renderHook(() => useProfiles(), { wrapper });
    expect(result.current.children).toEqual([]);
    expect(result.current.activeChildId).toBeNull();
  });

  it("createProfile adds a child and auto-activates the first one", () => {
    const { result } = renderHook(() => useProfiles(), { wrapper });

    act(() => result.current.createProfile("Alex"));

    expect(result.current.children).toHaveLength(1);
    expect(result.current.children[0]?.alias).toBe("Alex");
    expect(result.current.activeChildId).toBe(result.current.children[0]?.id);
  });

  it("createProfile sets the given birth year at creation time", () => {
    const { result } = renderHook(() => useProfiles(), { wrapper });

    act(() => result.current.createProfile("Alex", birthYearForGrade(2)));

    expect(result.current.children[0]?.birthYear).toBe(birthYearForGrade(2));
  });

  it("createProfile for a second child does not change the active child", () => {
    const { result } = renderHook(() => useProfiles(), { wrapper });

    act(() => result.current.createProfile("Alex"));
    const firstId = result.current.activeChildId;
    act(() => result.current.createProfile("Sam"));

    expect(result.current.children).toHaveLength(2);
    expect(result.current.activeChildId).toBe(firstId);
  });

  it("switchProfile updates the active child", () => {
    const { result } = renderHook(() => useProfiles(), { wrapper });

    act(() => result.current.createProfile("Alex"));
    act(() => result.current.createProfile("Sam"));
    const samId = result.current.children[1]!.id;

    act(() => result.current.switchProfile(samId));

    expect(result.current.activeChildId).toBe(samId);
  });

  it("refresh picks up a profile written directly to storage (e.g. by an import)", () => {
    const { result } = renderHook(() => useProfiles(), { wrapper });
    expect(result.current.children).toEqual([]);

    act(() => {
      upsertChildProfile(window.localStorage, { id: "imported-1", alias: "Riley", createdAt: 1 });
    });
    act(() => result.current.refresh());

    expect(result.current.children).toHaveLength(1);
    expect(result.current.activeChildId).toBe("imported-1");
  });

  it("deleteProfile removes the profile, its stored answers and its cache; a new profile starts empty", async () => {
    const { result } = renderHook(() => useProfiles(), { wrapper });
    act(() => result.current.createProfile("Alex"));
    const id = result.current.children[0]!.id;
    await recordAnswer({
      childId: id,
      subjectId: "s",
      competencyId: "c",
      grade: 1,
      questionId: "q1",
      correctAnswer: 1,
      submittedAnswer: 1,
      correct: true,
      timestamp: 1,
    });
    await hydrateProgress(id);
    expect(getSignals(id)).toHaveLength(1);

    await act(async () => {
      await result.current.deleteProfile(id);
    });

    expect(result.current.children).toEqual([]);
    expect(await getChildAnswers(id)).toEqual([]);
    expect(getSignals(id)).toEqual([]);

    act(() => result.current.createProfile("Sam"));
    const newId = result.current.children[0]!.id;
    await hydrateProgress(newId);
    expect(getSignals(newId)).toEqual([]);
  });
});
