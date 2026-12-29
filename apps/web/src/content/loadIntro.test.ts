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

  it.each([
    ["syllabus", "en"],
    ["syllabus", "fr"],
    ["activities", "en"],
    ["activities", "fr"],
  ] as const)("the number-sense %s intro in %s is its own text that clears the ad threshold", (kind, lang) => {
    const text = loadIntro(kind, lang, "ns");
    expect(text).not.toBe(loadIntro(kind, lang));
    expect(readableWordCount(text)).toBeGreaterThanOrEqual(MIN_AD_CONTENT_WORDS);
  });

  it.each(["en", "fr"] as const)("the home text loads in %s", (lang) => {
    expect(loadIntro("home", lang).length).toBeGreaterThan(0);
  });

  it("falls back to the generic text for a topic without its own", () => {
    expect(loadIntro("syllabus", "en", "geo")).toBe(loadIntro("syllabus", "en"));
  });

  it("is a different text in each language", () => {
    expect(loadIntro("syllabus", "en")).not.toBe(loadIntro("syllabus", "fr"));
  });
});
