import { describe, expect, it } from "vitest";

import { isCompatible } from "../src/compatibility.js";

describe("isCompatible", () => {
  it("is compatible for an exact version match", () => {
    expect(isCompatible("1.2.3", "1.2.3")).toBe(true);
  });

  it("is compatible when the framework's minor is newer within the same major", () => {
    expect(isCompatible("1.2.0", "1.5.0")).toBe(true);
  });

  it("is compatible when the framework's patch is newer within the same minor", () => {
    expect(isCompatible("1.2.3", "1.2.9")).toBe(true);
  });

  it("is incompatible when the subject's minor is newer than the framework's", () => {
    expect(isCompatible("1.5.0", "1.2.0")).toBe(false);
  });

  it("is incompatible when the subject's patch is newer than the framework's, same minor", () => {
    expect(isCompatible("1.2.9", "1.2.3")).toBe(false);
  });

  it("is incompatible across different majors", () => {
    expect(isCompatible("2.0.0", "1.9.9")).toBe(false);
    expect(isCompatible("1.9.9", "2.0.0")).toBe(false);
  });

  it("is incompatible for an unparseable subjectContractVersion", () => {
    expect(isCompatible("not-a-version", "1.0.0")).toBe(false);
    expect(isCompatible("", "1.0.0")).toBe(false);
    expect(isCompatible("1.2", "1.0.0")).toBe(false);
  });

  it("is incompatible for an unparseable frameworkAcceptsRange", () => {
    expect(isCompatible("1.0.0", "not-a-version")).toBe(false);
  });
});
