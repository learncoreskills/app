import { describe, expect, it } from "vitest";

import { childStorageKey } from "../src/namespace.js";

describe("childStorageKey", () => {
  it("returns distinct keys for distinct childIds given the same key", () => {
    expect(childStorageKey("alex", "mastery-signals")).not.toBe(
      childStorageKey("sam", "mastery-signals"),
    );
  });

  it("returns distinct keys for distinct keys given the same childId", () => {
    expect(childStorageKey("alex", "mastery-signals")).not.toBe(
      childStorageKey("alex", "sessions"),
    );
  });

  it("is deterministic for the same inputs", () => {
    expect(childStorageKey("alex", "mastery-signals")).toBe(childStorageKey("alex", "mastery-signals"));
  });
});
