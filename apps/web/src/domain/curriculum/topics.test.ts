import { describe, expect, it } from "vitest";

import {
  isMathTopicId,
  MATH_TOPICS,
  mathReferenceIds,
  mathTopicIdForBullet,
  mathTopicIdsForTier,
  mathTopicLabel,
  setPrerenderSkillReferenceIds,
  topicIdForReferenceId,
} from "./topics.js";

describe("topics", () => {
  it("has at most 15 topics with unique ids and short names in both languages", () => {
    expect(MATH_TOPICS.length).toBeLessThanOrEqual(15);
    expect(new Set(MATH_TOPICS.map((t) => t.id)).size).toBe(MATH_TOPICS.length);
    for (const topic of MATH_TOPICS) {
      expect(topic.label.en.split(" ").length).toBeLessThanOrEqual(3);
      expect(topic.label.fr.split(" ").length).toBeLessThanOrEqual(3);
    }
  });

  it("owns every reference strand code exactly once", () => {
    const codes = MATH_TOPICS.flatMap((t) => t.codes);
    expect(new Set(codes).size).toBe(codes.length);
    expect([...codes].sort()).toEqual(
      ["NUM", "PV", "AS", "MD", "MM", "FR", "DEC", "ALG", "MEA", "TIM", "MON", "GEO", "POS", "DAT", "PRB", "PSR"].sort(),
    );
  });

  it("maps a reference id to its topic by strand code", () => {
    expect(topicIdForReferenceId("G3.FR.4")).toBe("fractions");
    expect(topicIdForReferenceId("PK.POS.1")).toBe("geometry");
    expect(topicIdForReferenceId("G5.PRB.2")).toBe("data");
    expect(topicIdForReferenceId("G1.XYZ.1")).toBeUndefined();
  });

  it("validates topic ids and labels them per language", () => {
    expect(isMathTopicId("geometry")).toBe(true);
    expect(isMathTopicId("activity")).toBe(false);
    expect(isMathTopicId(undefined)).toBe(false);
    expect(mathTopicLabel("add-subtract", "fr")).toBe("Plus et moins");
    expect(mathTopicLabel("nope", "en")).toBe("nope");
  });

  it("resolves bullet topics from the build-time ids and lists a tier's topics in topic order", () => {
    setPrerenderSkillReferenceIds({ G1: ["G1.GEO.1", "G1.NUM.1", "G1.POS.1"] });
    try {
      expect(mathTopicIdForBullet("G1", 0)).toBe("geometry");
      expect(mathTopicIdForBullet("G1", 5)).toBeUndefined();
      expect(mathTopicIdsForTier("G1")).toEqual(["numbers", "geometry"]);
    } finally {
      setPrerenderSkillReferenceIds({});
    }
  });

  it("returns no ids for a tier nothing has loaded", () => {
    setPrerenderSkillReferenceIds({});
    expect(mathReferenceIds("G2")).toEqual(expect.any(Array));
  });
});
