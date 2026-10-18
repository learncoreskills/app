import { describe, expect, it } from "vitest";
import { ACTIVITY_KIT_PACKAGE } from "../src/index";

describe("activity-kit", () => {
  it("exposes its package name", () => {
    expect(ACTIVITY_KIT_PACKAGE).toBe("@learncoreskills/activity-kit");
  });
});
