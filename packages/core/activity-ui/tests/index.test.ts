import { describe, expect, it } from "vitest";
import { ACTIVITY_UI_PACKAGE } from "../src/index";

describe("activity-ui", () => {
  it("exposes its package name", () => {
    expect(ACTIVITY_UI_PACKAGE).toBe("@learncoreskills/activity-ui");
  });
});
