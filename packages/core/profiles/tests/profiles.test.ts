import { beforeEach, describe, expect, it } from "vitest";

import {
  createChildProfile,
  getActiveChildId,
  listChildProfiles,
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
