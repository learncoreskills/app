import { describe, expect, it } from "vitest";

import { parseBlogFilename } from "./parseBlogFilename.js";

describe("parseBlogFilename", () => {
  it("parses a valid post filename", () => {
    expect(parseBlogFilename("2026-09-14-daily-practice-plan-and-implementation.md")).toEqual({
      date: "2026-09-14",
      id: "daily-practice-plan-and-implementation",
    });
  });

  it("returns null for README.md", () => {
    expect(parseBlogFilename("README.md")).toBeNull();
  });

  it("returns null for CLAUDE.md", () => {
    expect(parseBlogFilename("CLAUDE.md")).toBeNull();
  });

  it("returns null for a non-markdown file", () => {
    expect(parseBlogFilename("2026-09-14-not-a-post.txt")).toBeNull();
  });
});
