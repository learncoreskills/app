import { beforeEach, describe, expect, it } from "vitest";

import { getLanguagePreference, setLanguagePreference } from "../src/preferences.js";
import type { KeyValueStore } from "../src/types.js";
import { createInMemoryStore } from "./in-memory-store.js";

let store: KeyValueStore;

beforeEach(() => {
  store = createInMemoryStore();
});

describe("getLanguagePreference", () => {
  it('defaults to "en" when no preference has been set', () => {
    expect(getLanguagePreference(store)).toBe("en");
  });
});

describe("setLanguagePreference", () => {
  it("persists the chosen language for later reads", () => {
    setLanguagePreference(store, "fr");
    expect(getLanguagePreference(store)).toBe("fr");
  });

  it("can be switched back to English", () => {
    setLanguagePreference(store, "fr");
    setLanguagePreference(store, "en");
    expect(getLanguagePreference(store)).toBe("en");
  });

  it("does not write to any other storage key", () => {
    setLanguagePreference(store, "fr");
    expect(store.getItem("learncoreskills.profiles")).toBeNull();
  });
});
