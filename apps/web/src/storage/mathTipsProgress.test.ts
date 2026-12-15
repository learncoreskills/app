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
    expect(isLessonUnlocked(p, 1)).toBe(true);
    expect(isLessonUnlocked(p, 2)).toBe(false);
    p = recordLessonResult(p, 1, 0.7, 4, 6);
    expect(isLessonUnlocked(p, 2)).toBe(false);
    expect(isLessonDone(p, 1)).toBe(false);
    p = recordLessonResult(p, 1, 0.8, 5, 6);
    expect(isLessonUnlocked(p, 2)).toBe(true);
    expect(isLessonUnlocked(p, 3)).toBe(false);
    expect(isLessonDone(p, 1)).toBe(true);
  });

  it("keeps the best accuracy, time and stars across attempts", () => {
    let p = recordLessonResult(emptyProgress(), 3, 1, 4, 6);
    p = recordLessonResult(p, 3, 0.5, 2, 6);
    expect(p.lessons["3"]).toEqual({ bestAccuracy: 1, bestAvgSeconds: 4, stars: 3 });
    p = recordLessonResult(p, 3, 0.9, 3, 6);
    expect(p.lessons["3"]!.bestAvgSeconds).toBe(3);
    expect(p.lessons["3"]!.stars).toBe(3);
  });
});

describe("persistence", () => {
  it("round-trips per child", () => {
    const storage = memoryStorage();
    const p = recordLessonResult(emptyProgress(), 1, 0.9, 5, 6);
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
    expect(isLessonUnlocked(loadMathTipsProgress("k", broken), 2)).toBe(false);
  });

  it("drops malformed lesson records but keeps valid ones", () => {
    const raw = JSON.stringify({
      version: 1,
      lessons: { "1": { bestAccuracy: 0.9, bestAvgSeconds: 4, stars: 2 }, "2": { bestAccuracy: "x", stars: 1 }, "3": 5 },
    });
    const p = loadMathTipsProgress("k", memoryStorage({ "lcs.mathTips.k": raw }));
    expect(Object.keys(p.lessons)).toEqual(["1"]);
  });

  it("does not throw when storage is unavailable or full", () => {
    expect(saveMathTipsProgress("k", emptyProgress(), broken)).toBe(false);
    expect(saveMathTipsProgress("k", emptyProgress(), null)).toBe(false);
    expect(loadMathTipsProgress("k", null)).toEqual(emptyProgress());
  });
});

describe("starsByTechnique", () => {
  it("maps slot records to technique stars", () => {
    const p = recordLessonResult(emptyProgress(), 2, 0.95, 9, 6);
    expect(starsByTechnique(p, (slot) => (slot === 2 ? "doubles" : undefined))).toEqual({ doubles: 2 });
  });
});
