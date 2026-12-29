import { describe, expect, it } from "vitest";

import { formatBuildDate } from "./formatBuildDate.js";

describe("formatBuildDate", () => {
  it("formats a valid ISO date string as YYYYMMDD", () => {
    expect(formatBuildDate("2026-09-12T08:30:00.000Z")).toBe("20260912");
  });

  it("returns undefined for an empty string", () => {
    expect(formatBuildDate("")).toBeUndefined();
  });

  it("returns undefined for a malformed string", () => {
    expect(formatBuildDate("not-a-date")).toBeUndefined();
  });
});
