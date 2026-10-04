import { describe, expect, it } from "vitest";

import { progressPercent, summarizeRows } from "./progress.js";
import type { SyllabusRow } from "./subjectSyllabus.js";

function row(percentage?: number): SyllabusRow {
  return {
    id: "r",
    label: "r",
    statusLabel: "Not yet",
    statusIcon: "○",
    activities: [],
    allowRandom: false,
    ...(percentage !== undefined ? { score: { correct: 0, total: 0, percentage } } : {}),
  };
}

describe("progressPercent (054)", () => {
  it("averages skill percentages, counting unscored rows as 0", () => {
    expect(progressPercent(summarizeRows([row(100), row(50), row()]))).toBe(50);
  });

  it("is 0 for no rows", () => {
    expect(progressPercent(summarizeRows([]))).toBe(0);
  });
});
