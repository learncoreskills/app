import { describe, expect, it } from "vitest";

import { INTERFACE_VERSION } from "../src/index.js";

describe("activity contract", () => {
  it("supports interface version 1", () => {
    expect(INTERFACE_VERSION).toBe(1);
  });
});
