import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ensureBlogPostsLoaded } from "../content/index.js";
import { resetMathExercisesForTests } from "../content/prerenderMathExercises.js";
import { allRoutes } from "../seo/routes.js";
import { seedMathSyllabusForTests } from "../seo/seedTopicsForTests.js";
import {
  AD_POLICY,
  MIN_AD_CONTENT_WORDS,
  ROUTE_KIND_AD_KIND,
  adRouteKindForDescriptor,
  adRouteKindForPath,
  adSlotMode,
  type AdRouteKind,
} from "./adPolicy.js";

const KINDS = Object.keys(AD_POLICY) as AdRouteKind[];
const ENABLED = { adsEnabled: true };
const DISABLED = { adsEnabled: false };

describe("adSlotMode matrix (route kind x text length x ads on/off)", () => {
  it.each(KINDS)("%s", (kind) => {
    const eligible = AD_POLICY[kind] !== "none";
    // Long text, ads on: only article / syllabusList get a slot.
    expect(adSlotMode(kind, MIN_AD_CONTENT_WORDS, ENABLED)).toBe(eligible ? AD_POLICY[kind] : "none");
    // Short text: never a slot.
    expect(adSlotMode(kind, MIN_AD_CONTENT_WORDS - 1, ENABLED)).toBe("none");
    // Kill-switch: never a slot, whatever the text.
    expect(adSlotMode(kind, 5000, DISABLED)).toBe("none");
  });

  it("allows an ad on exactly three kinds", () => {
    expect(KINDS.filter((k) => AD_POLICY[k] !== "none").sort()).toEqual(["article", "home", "syllabusList"]);
  });

  it("allows a list-mode ad on home only with enough text and ads on", () => {
    expect(adSlotMode("home", 300, ENABLED)).toBe("list");
    expect(adSlotMode("home", 299, ENABLED)).toBe("none");
    expect(adSlotMode("home", 500, DISABLED)).toBe("none");
  });

  it("never allows an ad inside an activity, the parent area, docs, legal pages, news or error screens", () => {
    for (const kind of ["activity", "parent", "docs", "legal", "news", "notFound", "redirect", "loading"] as const) {
      expect(adSlotMode(kind, 5000, ENABLED)).toBe("none");
    }
  });
});

describe("route classification", () => {
  it("resolves a blog post to article or news", () => {
    expect(adRouteKindForDescriptor("blogPost", "article")).toBe("article");
    expect(adRouteKindForDescriptor("blogPost", "news")).toBe("news");
    expect(adRouteKindForDescriptor("blogPost")).toBe("article");
  });

  it.each([
    ["/en/", "home"],
    ["/fr", "home"],
    ["/en/parent", "parent"],
    ["/fr/docs/some-doc", "docs"],
    ["/en/privacy", "legal"],
    ["/fr/contact", "legal"],
    ["/en/blog", "docs"],
    ["/en/blog/2026-10-20-place-value.en", "article"],
    // The Math Sea is a child's game from its first screen (095); the syllabus pages (grade first) are not.
    ["/en/mathematics", "syllabusDeep"],
    ["/en/collection", "syllabusDeep"],
    ["/fr/collection/zwip", "syllabusDeep"],
    ["/fr/mathematics/number-sense", "syllabusDeep"],
    ["/en/mathematics/crew", "syllabusDeep"],
    ["/en/history", "syllabusList"],
    ["/en/mathematics/g1", "syllabusList"],
    ["/en/mathematics/g1/syllabus", "syllabusList"],
    ["/en/mathematics/g1/activity", "syllabusDeep"],
    ["/en/mathematics/k/pos", "syllabusDeep"],
    ["/en/mathematics/k/pos/syllabus", "syllabusDeep"],
    ["/en/mathematics/g1/num/count-to-10/activities/counting-game", "activity"],
    ["/en/mathematics/g1/activity/counting-game.html", "activity"],
  ] as const)("classifies %s as %s", (path, kind) => {
    expect(adRouteKindForPath(path)).toBe(kind);
  });

  it("classifies a news post by its id", () => {
    expect(adRouteKindForPath("/en/blog/2026-09-12-kicking-off.en", new Set(["2026-09-12-kicking-off.en"]))).toBe("news");
  });
});

describe("policy-drift guard", () => {
  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ entries: [], generatedAt: "x" }) })),
    );
    await ensureBlogPostsLoaded();
    resetMathExercisesForTests();
    seedMathSyllabusForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetMathExercisesForTests();
  });

  it("classifies every route kind that routes.ts can emit", () => {
    const emitted = new Set(allRoutes().map((r) => r.kind));
    for (const kind of emitted) {
      expect(ROUTE_KIND_AD_KIND, `route kind "${kind}" has no AdPolicy classification`).toHaveProperty(kind);
    }
  });

  it("maps every classification onto a known policy kind", () => {
    for (const [descriptorKind, adKind] of Object.entries(ROUTE_KIND_AD_KIND)) {
      if (adKind === "blogPost") continue;
      expect(KINDS, `descriptor kind "${descriptorKind}"`).toContain(adKind);
    }
  });
});
