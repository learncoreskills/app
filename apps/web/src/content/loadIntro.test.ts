import { describe, expect, it } from "vitest";

import { loadIntro } from "./loadIntro.js";

describe("loadIntro", () => {
  it.each([
    ["syllabus", "en"],
    ["syllabus", "fr"],
    ["activities", "en"],
    ["activities", "fr"],
  ] as const)("the number-sense %s intro in %s is its own text", (kind, lang) => {
    const text = loadIntro(kind, lang, "ns");
    expect(text).not.toBe(loadIntro(kind, lang));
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
