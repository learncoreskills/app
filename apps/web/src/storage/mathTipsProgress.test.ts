import { describe, expect, it } from "vitest";

import {
  computeStars,
  emptyProgress,
  isLessonDone,
  isLessonUnlocked,
  loadMathTipsProgress,
  mathTipsKey,
  recordLessonResult,
  saveMathTipsProgress,
  starsByTechnique,
} from "./mathTipsProgress.js";
import { LESSON_SLOTS, TECHNIQUES } from "../domain/mentalMath/techniques/index.js";

const L1 = LESSON_SLOTS[0]!.id;
const L2 = LESSON_SLOTS[1]!.id;
const L3 = LESSON_SLOTS[2]!.id;
const REVIEW1 = "review-1";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  };
}

const broken = {
  getItem: () => {
    throw new Error("denied");
  },
  setItem: () => {
    throw new Error("quota");
  },
};

describe("stars rule", () => {
  it("awards 1/2/3 stars by accuracy and time", () => {
    expect(computeStars(0.79, 1, 6)).toBe(0);
    expect(computeStars(0.8, 99, 6)).toBe(1);
    expect(computeStars(0.9, 99, 6)).toBe(2);
    expect(computeStars(0.9, 5.9, 6)).toBe(3);
    expect(computeStars(0.9, 6, 6)).toBe(2);
    expect(computeStars(1, 3, 6)).toBe(3);
  });
});

describe("unlock rule", () => {
  it("opens lesson 1 and lessons whose predecessor reached 80 %", () => {
    let p = emptyProgress();
    expect(isLessonUnlocked(p, L1)).toBe(true);
    expect(isLessonUnlocked(p, L2)).toBe(false);
    p = recordLessonResult(p, L1, 0.7, 4, 6);
    expect(isLessonUnlocked(p, L2)).toBe(false);
    expect(isLessonDone(p, L1)).toBe(false);
    p = recordLessonResult(p, L1, 0.8, 5, 6);
    expect(isLessonUnlocked(p, L2)).toBe(true);
    expect(isLessonUnlocked(p, L3)).toBe(false);
    expect(isLessonDone(p, L1)).toBe(true);
  });

  it("keeps the best accuracy, time and stars across attempts", () => {
    let p = recordLessonResult(emptyProgress(), L3, 1, 4, 6);
    p = recordLessonResult(p, L3, 0.5, 2, 6);
    expect(p.lessons[L3]).toEqual({ bestAccuracy: 1, bestAvgSeconds: 4, stars: 3 });
    p = recordLessonResult(p, L3, 0.9, 3, 6);
    expect(p.lessons[L3]!.bestAvgSeconds).toBe(3);
    expect(p.lessons[L3]!.stars).toBe(3);
  });
});

describe("persistence", () => {
  it("round-trips per child", () => {
    const storage = memoryStorage();
    const p = recordLessonResult(emptyProgress(), L1, 0.9, 5, 6);
    expect(saveMathTipsProgress("kid-a", p, storage)).toBe(true);
    expect(storage.data.has("lcs.mathTips.kid-a")).toBe(true);
    expect(mathTipsKey("kid-a")).toBe("lcs.mathTips.kid-a");
    expect(loadMathTipsProgress("kid-a", storage)).toEqual(p);
    expect(loadMathTipsProgress("kid-b", storage)).toEqual(emptyProgress());
  });

  it("falls back to empty progress on corrupt, wrong-version or unreadable data", () => {
    expect(loadMathTipsProgress("k", memoryStorage({ "lcs.mathTips.k": "{nope" }))).toEqual(emptyProgress());
    expect(loadMathTipsProgress("k", memoryStorage({ "lcs.mathTips.k": '{"version":9,"lessons":{}}' }))).toEqual(emptyProgress());
    expect(loadMathTipsProgress("k", memoryStorage({ "lcs.mathTips.k": "null" }))).toEqual(emptyProgress());
    expect(loadMathTipsProgress("k", broken)).toEqual(emptyProgress());
    expect(isLessonUnlocked(loadMathTipsProgress("k", broken), L2)).toBe(false);
  });

  it("drops malformed lesson records but keeps valid ones", () => {
    const raw = JSON.stringify({
      version: 1,
      lessons: { [L1]: { bestAccuracy: 0.9, bestAvgSeconds: 4, stars: 2 }, [L2]: { bestAccuracy: "x", stars: 1 }, [L3]: 5 },
    });
    const p = loadMathTipsProgress("k", memoryStorage({ "lcs.mathTips.k": raw }));
    expect(Object.keys(p.lessons)).toEqual([L1]);
  });

  it("does not throw when storage is unavailable or full", () => {
    expect(saveMathTipsProgress("k", emptyProgress(), broken)).toBe(false);
    expect(saveMathTipsProgress("k", emptyProgress(), null)).toBe(false);
    expect(loadMathTipsProgress("k", null)).toEqual(emptyProgress());
  });
});

describe("starsByTechnique", () => {
  it("maps technique records to stars and skips reviews", () => {
    let p = recordLessonResult(emptyProgress(), L2, 0.95, 9, 6);
    p = recordLessonResult(p, REVIEW1, 1, 1, 6);
    expect(starsByTechnique(p)).toEqual({ [L2]: 2 });
  });
});

describe("lesson-id keys", () => {
  it("keys records by technique id and review id, never by slot number", () => {
    const p = recordLessonResult(recordLessonResult(emptyProgress(), L1, 1, 1, 6), REVIEW1, 0.9, 5, 9);
    expect(Object.keys(p.lessons).sort()).toEqual([L1, REVIEW1].sort());
  });

  it("ignores unknown ids on record and on load (slot-number keys from before are dropped)", () => {
    const p = recordLessonResult(emptyProgress(), "no-such-lesson", 1, 1, 6);
    expect(p).toEqual(emptyProgress());
    const raw = JSON.stringify({
      version: 1,
      lessons: { "1": { bestAccuracy: 1, bestAvgSeconds: 1, stars: 3 }, "review-9999": { bestAccuracy: 1, bestAvgSeconds: 1, stars: 3 }, [L1]: { bestAccuracy: 1, bestAvgSeconds: 1, stars: 3 } },
    });
    const loaded = loadMathTipsProgress("k", memoryStorage({ "lcs.mathTips.k": raw }));
    expect(Object.keys(loaded.lessons)).toEqual([L1]);
    expect(isLessonUnlocked(emptyProgress(), "no-such-lesson")).toBe(false);
  });

  it("technique progress survives a reorder: unlock follows the list, records follow the id", () => {
    // A technique's record is found by id wherever the catalogue places it.
    const t = TECHNIQUES[5]!;
    const p = recordLessonResult(emptyProgress(), t.id, 0.9, 3, 6);
    const saved = JSON.parse(JSON.stringify(p)) as typeof p;
    expect(saved.lessons[t.id]).toBeDefined();
    expect(isLessonDone(saved, t.id)).toBe(true);
    // the lesson right after it unlocks from that record, the one two places later does not
    const next = LESSON_SLOTS[t.slot]!.id;
    const after = LESSON_SLOTS[t.slot + 1]!.id;
    expect(isLessonUnlocked(saved, next)).toBe(true);
    expect(isLessonUnlocked(saved, after)).toBe(false);
  });
});
