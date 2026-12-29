import { describe, expect, it } from "vitest";

import { extractSummary } from "./extractSummary.js";

describe("extractSummary", () => {
  it("returns the first paragraph after the title, collapsed to one line", () => {
    const markdown = `# Day 1: kicking off\n\nThis is the first\nparagraph, spanning lines.\n\nA second paragraph.`;
    expect(extractSummary(markdown)).toBe("This is the first paragraph, spanning lines.");
  });

  it("truncates long paragraphs at a word boundary with an ellipsis", () => {
    const longParagraph = "word ".repeat(60).trim();
    const markdown = `# Title\n\n${longParagraph}`;
    const summary = extractSummary(markdown);
    expect(summary.endsWith("…")).toBe(true);
    expect(summary.length).toBeLessThanOrEqual(201);
  });

  it("returns an empty string when there is no paragraph after the title", () => {
    expect(extractSummary("# Title only")).toBe("");
  });
});
