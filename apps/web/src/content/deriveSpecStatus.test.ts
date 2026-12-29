import { describe, expect, it } from "vitest";

import { deriveSpecStatus } from "./deriveSpecStatus.js";

describe("deriveSpecStatus", () => {
  it("reports planned when no tasks.md exists", () => {
    expect(deriveSpecStatus(null)).toBe("planned");
  });

  it("reports shipped when every task is checked", () => {
    const content = "- [x] T001 Do a thing\n- [x] T002 Do another thing\n";
    expect(deriveSpecStatus(content)).toBe("shipped");
  });

  it("reports in-progress when at least one task is unchecked", () => {
    const content = "- [x] T001 Do a thing\n- [ ] T002 Do another thing\n";
    expect(deriveSpecStatus(content)).toBe("in-progress");
  });

  it("does not mistake a partially-checked marker for unchecked", () => {
    const content = "- [x] T001 Done\n- [~] T002 Partially done\n";
    expect(deriveSpecStatus(content)).toBe("shipped");
  });
});
