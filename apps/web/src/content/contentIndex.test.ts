import { describe, expect, it } from "vitest";

import { isContentEntry, isContentIndex } from "./contentIndex.js";

describe("isContentEntry", () => {
  it("accepts a minimal entry with only the required fields (docs shape — no date/summary)", () => {
    expect(
      isContentEntry({ id: "product-overview", title: "Overview", contentUrl: "/docs/product-overview.md" }),
    ).toBe(true);
  });

  it("accepts a full entry with date and summary (blog shape)", () => {
    expect(
      isContentEntry({
        id: "2024-01-01-hello",
        date: "2024-01-01",
        title: "Hello",
        summary: "First post.",
        contentUrl: "/blog/2024-01-01-hello.md",
      }),
    ).toBe(true);
  });

  it("rejects a value missing a required field", () => {
    expect(isContentEntry({ id: "x", contentUrl: "/blog/x.md" })).toBe(false);
  });

  it("rejects a value whose optional date is the wrong type", () => {
    expect(isContentEntry({ id: "x", title: "X", contentUrl: "/blog/x.md", date: 123 })).toBe(false);
  });

  it("rejects a value whose optional summary is the wrong type", () => {
    expect(isContentEntry({ id: "x", title: "X", contentUrl: "/blog/x.md", summary: 123 })).toBe(false);
  });

  it("rejects non-objects", () => {
    expect(isContentEntry(null)).toBe(false);
    expect(isContentEntry("entry")).toBe(false);
    expect(isContentEntry(undefined)).toBe(false);
  });
});

describe("isContentIndex", () => {
  it("accepts a well-formed index with zero entries", () => {
    expect(isContentIndex({ entries: [], generatedAt: new Date().toISOString() })).toBe(true);
  });

  it("accepts a well-formed index with one or more entries", () => {
    expect(
      isContentIndex({
        entries: [{ id: "a", title: "A", contentUrl: "/blog/a.md" }],
        generatedAt: new Date().toISOString(),
      }),
    ).toBe(true);
  });

  it("rejects an index whose entries array contains a malformed entry", () => {
    expect(
      isContentIndex({
        entries: [{ id: "a", title: "A", contentUrl: "/blog/a.md" }, { id: "b" }],
        generatedAt: new Date().toISOString(),
      }),
    ).toBe(false);
  });

  it("rejects an index missing generatedAt", () => {
    expect(isContentIndex({ entries: [] })).toBe(false);
  });

  it("rejects non-objects", () => {
    expect(isContentIndex(null)).toBe(false);
    expect(isContentIndex([])).toBe(false);
  });
});
