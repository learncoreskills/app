import { describe, expect, it } from "vitest";

import pkg from "../package.json" with { type: "json" };
import { SUBJECT_CONTRACT_VERSION } from "../src/version.js";

describe("SUBJECT_CONTRACT_VERSION", () => {
  it("matches the package.json version", () => {
    expect(SUBJECT_CONTRACT_VERSION).toBe(pkg.version);
  });
});
