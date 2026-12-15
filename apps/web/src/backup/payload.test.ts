import { createChildProfile } from "@learncoreskills/profiles";
import { beforeEach, describe, expect, it } from "vitest";

import { mathTipsKey } from "../storage/mathTipsProgress.js";
import { buildBackupPayload, restoreMathTips, splitBackupPayload } from "./payload.js";

beforeEach(() => window.localStorage.clear());

describe("backup payload", () => {
  it("builds all children with math-tips progress and splits them back", async () => {
    const a = createChildProfile(window.localStorage, "Alex");
    createChildProfile(window.localStorage, "Sam");
    const tips = { version: 1, lessons: { "count-on": { bestAccuracy: 0.9, bestAvgSeconds: 3, stars: 2 }, "review-1": { bestAccuracy: 1, bestAvgSeconds: 5, stars: 3 } } };
    window.localStorage.setItem(mathTipsKey(a.id), JSON.stringify(tips));

    const text = await buildBackupPayload(window.localStorage);
    const result = splitBackupPayload(text);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.children).toHaveLength(2);
    const alex = result.children.find((c) => c.parsed.profile.id === a.id)!;
    expect(JSON.parse(alex.mathTips!)).toEqual(tips);
    expect(result.children.filter((c) => c.mathTips === null)).toHaveLength(1);

    window.localStorage.clear();
    restoreMathTips(window.localStorage, a.id, alex.mathTips);
    expect(JSON.parse(window.localStorage.getItem(mathTipsKey(a.id))!)).toEqual(tips);
  });

  it("rejects malformed payloads", () => {
    for (const bad of ["not json", "null", '{"v":2,"children":[]}', '{"v":1}', '{"v":1,"children":[{"export":{}}]}']) {
      expect(splitBackupPayload(bad)).toEqual({ ok: false, reason: "invalid-shape" });
    }
  });
});
