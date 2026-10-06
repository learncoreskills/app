import { describe, expect, it } from "vitest";

import { MIN_AD_CONTENT_WORDS } from "../ads/adPolicy.js";
import { readableWordCount } from "../ads/readableWords.js";
import { loadIntro } from "./loadIntro.js";

describe("loadIntro", () => {
  it.each([
    ["syllabus", "en"],
    ["syllabus", "fr"],
    ["activities", "en"],
    ["activities", "fr"],
  ] as const)("the %s intro in %s clears the ad-content threshold", (kind, lang) => {
    expect(readableWordCount(loadIntro(kind, lang))).toBeGreaterThanOrEqual(MIN_AD_CONTENT_WORDS);
  });

  it("is a different text in each language", () => {
    expect(loadIntro("syllabus", "en")).not.toBe(loadIntro("syllabus", "fr"));
  });
});
