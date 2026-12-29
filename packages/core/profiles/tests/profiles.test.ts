import { beforeEach, describe, expect, it } from "vitest";

import {
  createChildProfile,
  deleteChildProfile,
  deriveSchoolGrade,
  getActiveChildId,
  isValidBirthYear,
  listChildProfiles,
  resolveSchoolGrade,
  setChildAvatar,
  setChildBirthYear,
  setChildGrade,
  switchActiveChild,
  upsertChildProfile,
} from "../src/profiles.js";
import type { KeyValueStore } from "../src/types.js";
import { createInMemoryStore } from "./in-memory-store.js";

let store: KeyValueStore;

beforeEach(() => {
  store = createInMemoryStore();
});

describe("createChildProfile", () => {
  it("creates a profile with a generated id, the given alias, and a createdAt timestamp", () => {
    const child = createChildProfile(store, "Alex");
    expect(child.id).toBeTypeOf("string");
    expect(child.id.length).toBeGreaterThan(0);
    expect(child.alias).toBe("Alex");
    expect(child.createdAt).toBeTypeOf("number");
    expect(listChildProfiles(store)).toEqual([child]);
  });

  it("has no birth year (and so no grade) set by default", () => {
    const child = createChildProfile(store, "Alex");
    expect(child.birthYear).toBeNull();
    expect(resolveSchoolGrade(child)).toBeNull();
  });

  it("allows creating a second child with no payment/upgrade check of any kind", () => {
    createChildProfile(store, "Alex");
    const second = createChildProfile(store, "Sam");
    expect(listChildProfiles(store)).toHaveLength(2);
    expect(listChildProfiles(store)[1]).toEqual(second);
  });

  it("throws for an empty alias", () => {
    expect(() => createChildProfile(store, "")).toThrow(/alias is required/);
  });

  it("throws for a whitespace-only alias", () => {
    expect(() => createChildProfile(store, "   ")).toThrow(/alias is required/);
  });

  it("stores the birth year at creation time when given", () => {
    const year = new Date().getFullYear() - 8;
    const child = createChildProfile(store, "Alex", year);
    expect(child.birthYear).toBe(year);
    expect(listChildProfiles(store)[0]?.birthYear).toBe(year);
  });

  it("throws for an invalid birth year", () => {
    expect(() => createChildProfile(store, "Alex", new Date().getFullYear() + 1)).toThrow(
      /invalid birth year/,
    );
    expect(listChildProfiles(store)).toEqual([]);
  });
});

describe("setChildBirthYear", () => {
  it("sets the birth year on the given child only", () => {
    const alex = createChildProfile(store, "Alex");
    const sam = createChildProfile(store, "Sam");
    const year = new Date().getFullYear() - 7;
    setChildBirthYear(store, alex.id, year);
    const [a, s] = listChildProfiles(store);
    expect(a?.birthYear).toBe(year);
    expect(s?.birthYear).toBe(sam.birthYear);
  });

  it("throws for an unknown child", () => {
    expect(() => setChildBirthYear(store, "nope", new Date().getFullYear() - 7)).toThrow(
      /no such child profile/,
    );
  });

  it("throws for an invalid year and saves nothing", () => {
    const alex = createChildProfile(store, "Alex");
    expect(() => setChildBirthYear(store, alex.id, 1900)).toThrow(/invalid birth year/);
    expect(listChildProfiles(store)[0]?.birthYear).toBeNull();
  });
});

describe("deriveSchoolGrade", () => {
  const sept = new Date(2026, 8, 26);
  const aug = new Date(2026, 7, 31);

  it("maps 2019 to Grade 2 from 1 September 2026", () => {
    expect(deriveSchoolGrade(2019, sept)).toBe(2);
  });

  it("still uses the previous school year before 1 September", () => {
    expect(deriveSchoolGrade(2019, aug)).toBe(1);
    expect(deriveSchoolGrade(2019, new Date(2026, 8, 1))).toBe(2);
  });

  it("maps the year a child turns 6 to Grade 1", () => {
    expect(deriveSchoolGrade(2020, sept)).toBe(1);
  });

  it('maps 5 and younger to "P"', () => {
    expect(deriveSchoolGrade(2021, sept)).toBe("P");
    expect(deriveSchoolGrade(2024, sept)).toBe("P");
  });

  it("caps at Grade 5", () => {
    expect(deriveSchoolGrade(2015, sept)).toBe(5);
    expect(deriveSchoolGrade(2000, sept)).toBe(5);
  });
});

describe("isValidBirthYear", () => {
  const today = new Date(2026, 8, 26);

  it("accepts the current year and 20 years back", () => {
    expect(isValidBirthYear(2026, today)).toBe(true);
    expect(isValidBirthYear(2006, today)).toBe(true);
  });

  it("rejects the future, too far back, and non-integers", () => {
    expect(isValidBirthYear(2027, today)).toBe(false);
    expect(isValidBirthYear(2005, today)).toBe(false);
    expect(isValidBirthYear(2019.5, today)).toBe(false);
    expect(isValidBirthYear(Number.NaN, today)).toBe(false);
  });
});

describe("resolveSchoolGrade", () => {
  const today = new Date(2026, 8, 26);

  it("prefers the birth year over a legacy grade", () => {
    expect(resolveSchoolGrade({ birthYear: 2019, currentGrade: 4 }, today)).toBe(2);
  });

  it("falls back to the legacy grade when there is no birth year", () => {
    expect(resolveSchoolGrade({ currentGrade: 4 }, today)).toBe(4);
    expect(resolveSchoolGrade({ birthYear: null, currentGrade: "P" }, today)).toBe("P");
  });

  it("is null when neither is set", () => {
    expect(resolveSchoolGrade({}, today)).toBeNull();
  });
});

describe("active profile", () => {
  it("automatically activates the first child ever created", () => {
    const first = createChildProfile(store, "Alex");
    expect(getActiveChildId(store)).toBe(first.id);
  });

  it("does not change the active child when a second child is created", () => {
    const first = createChildProfile(store, "Alex");
    createChildProfile(store, "Sam");
    expect(getActiveChildId(store)).toBe(first.id);
  });

  it("returns null when no profile exists yet", () => {
    expect(getActiveChildId(store)).toBeNull();
  });

  it("switches the active child, keeping both profiles listed", () => {
    createChildProfile(store, "Alex");
    const sam = createChildProfile(store, "Sam");

    switchActiveChild(store, sam.id);

    expect(getActiveChildId(store)).toBe(sam.id);
    expect(listChildProfiles(store)).toHaveLength(2);
  });

  it("throws when switching to a non-existent profile, without changing the active id", () => {
    const alex = createChildProfile(store, "Alex");
    expect(() => switchActiveChild(store, "does-not-exist")).toThrow(/no such child profile/);
    expect(getActiveChildId(store)).toBe(alex.id);
  });
});

describe("upsertChildProfile", () => {
  it("appends a profile with a new id, and activates it when it's the first profile ever", () => {
    const imported = { id: "imported-1", alias: "Riley", createdAt: 500 };
    upsertChildProfile(store, imported);

    expect(listChildProfiles(store)).toEqual([imported]);
    expect(getActiveChildId(store)).toBe("imported-1");
  });

  it("does not change the active child when there already is one", () => {
    const alex = createChildProfile(store, "Alex");
    const imported = { id: "imported-1", alias: "Riley", createdAt: 500 };
    upsertChildProfile(store, imported);

    expect(listChildProfiles(store)).toEqual([alex, imported]);
    expect(getActiveChildId(store)).toBe(alex.id);
  });

  it("replaces the existing entry in place when the id already exists", () => {
    const alex = createChildProfile(store, "Alex");
    const sam = createChildProfile(store, "Sam");

    upsertChildProfile(store, { id: alex.id, alias: "Alexandra", createdAt: alex.createdAt });

    expect(listChildProfiles(store)).toEqual([
      { id: alex.id, alias: "Alexandra", createdAt: alex.createdAt },
      sam,
    ]);
    expect(getActiveChildId(store)).toBe(alex.id);
  });
});

describe("setChildGrade", () => {
  it("sets the given child's current grade", () => {
    const alex = createChildProfile(store, "Alex");
    setChildGrade(store, alex.id, 3);

    const updated = listChildProfiles(store).find((c) => c.id === alex.id);
    expect(updated?.currentGrade).toBe(3);
  });

  it("persists a changed grade, overwriting the previous value", () => {
    const alex = createChildProfile(store, "Alex");
    setChildGrade(store, alex.id, 1);
    setChildGrade(store, alex.id, 4);

    const updated = listChildProfiles(store).find((c) => c.id === alex.id);
    expect(updated?.currentGrade).toBe(4);
  });

  it("does not affect other profiles' grades", () => {
    const alex = createChildProfile(store, "Alex");
    const sam = createChildProfile(store, "Sam");
    setChildGrade(store, alex.id, 2);

    const profiles = listChildProfiles(store);
    expect(profiles.find((c) => c.id === alex.id)?.currentGrade).toBe(2);
    expect(profiles.find((c) => c.id === sam.id)?.currentGrade).toBe(sam.currentGrade);
  });

  it("throws for a non-existent profile, without changing any stored state", () => {
    createChildProfile(store, "Alex");
    expect(() => setChildGrade(store, "does-not-exist", 2)).toThrow(/no such child profile/);
  });

  it("treats a profile with no currentGrade key at all (predates this field) as unset", () => {
    upsertChildProfile(store, { id: "legacy-1", alias: "Legacy", createdAt: 1 });
    const legacy = listChildProfiles(store).find((c) => c.id === "legacy-1");
    expect(legacy?.currentGrade ?? null).toBeNull();
  });
});

describe("setChildAvatar", () => {
  it("sets the given child's avatar", () => {
    const alex = createChildProfile(store, "Alex");
    setChildAvatar(store, alex.id, "🐱");

    const updated = listChildProfiles(store).find((c) => c.id === alex.id);
    expect(updated?.avatar).toBe("🐱");
  });

  it("persists a changed avatar, overwriting the previous value", () => {
    const alex = createChildProfile(store, "Alex");
    setChildAvatar(store, alex.id, "🐱");
    setChildAvatar(store, alex.id, "🐶");

    const updated = listChildProfiles(store).find((c) => c.id === alex.id);
    expect(updated?.avatar).toBe("🐶");
  });

  it("does not affect other profiles' avatars", () => {
    const alex = createChildProfile(store, "Alex");
    const sam = createChildProfile(store, "Sam");
    setChildAvatar(store, alex.id, "🐱");

    const profiles = listChildProfiles(store);
    expect(profiles.find((c) => c.id === alex.id)?.avatar).toBe("🐱");
    expect(profiles.find((c) => c.id === sam.id)?.avatar).toBe(sam.avatar);
  });

  it("throws for a non-existent profile, without changing any stored state", () => {
    createChildProfile(store, "Alex");
    expect(() => setChildAvatar(store, "does-not-exist", "🐱")).toThrow(/no such child profile/);
  });
});

describe("deleteChildProfile", () => {
  it("removes the child and leaves others untouched", () => {
    const a = createChildProfile(store, "A");
    const b = createChildProfile(store, "B");
    deleteChildProfile(store, b.id);
    expect(listChildProfiles(store)).toEqual([a]);
    expect(getActiveChildId(store)).toBe(a.id);
  });

  it("falls back to the first remaining child when the active one is deleted", () => {
    const a = createChildProfile(store, "A");
    const b = createChildProfile(store, "B");
    deleteChildProfile(store, a.id);
    expect(getActiveChildId(store)).toBe(b.id);
  });

  it("leaves no active child after deleting the last one", () => {
    const a = createChildProfile(store, "A");
    deleteChildProfile(store, a.id);
    expect(listChildProfiles(store)).toEqual([]);
    expect(getActiveChildId(store)).toBeNull();
  });

  it("throws for an unknown child", () => {
    expect(() => deleteChildProfile(store, "nope")).toThrow(/no such child/);
  });
});
