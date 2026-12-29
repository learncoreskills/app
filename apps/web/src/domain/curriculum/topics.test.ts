import mathSubjectEntry from "@learncoreskills/subject-math";
import { afterEach, describe, expect, it } from "vitest";

import { seedSubjectForTests } from "../session/subjectLoader.js";

import {
  isMathTopicId,
  mathReferenceIds,
  mathTopicDescription,
  mathTopicIdForBullet,
  mathTopicIdForSkill,
  mathTopicIdsForTier,
  mathTopicLabel,
  mathTopics,
  setPrerenderSkillReferenceIds,
  setPrerenderSyllabus,
  type SyllabusData,
} from "./topics.js";

const CODES = ["NS", "PV", "OP", "FL", "NT", "FR", "RP", "ALG", "MEA", "TIM", "MON", "GEO", "POS", "DAT", "PRB", "PSR"];

const SYLLABUS: SyllabusData = {
  topics: CODES.map((code) => ({
    code,
    group: code === "GEO" ? "Other" : "Numbers",
    name: { en: `${code} en`, fr: `${code} fr` },
    description: { en: `${code} desc en`, fr: `${code} desc fr` },
  })),
  skills: [
    { id: "K-NS-1", level: "K", topic: "NS", referenceRows: ["K.NUM.1"] },
    { id: "K-GEO-1", level: "K", topic: "GEO", referenceRows: ["K.GEO.1"] },
    { id: "G3-OP-1", level: "G3", topic: "OP", referenceRows: ["G3.AS.1", "G3.MD.2"] },
    { id: "G3-FR-1", level: "G3", topic: "FR", referenceRows: ["G3.FR.4"] },
  ],
};

afterEach(() => {
  setPrerenderSyllabus(undefined);
  setPrerenderSkillReferenceIds({});
});

describe("topics", () => {
  it("is empty until a syllabus has loaded", async () => {
    // test-setup seeds the real module; an older published subject has no `syllabus` at all.
    const mod = await mathSubjectEntry();
    seedSubjectForTests("math", { ...mod, syllabus: undefined } as typeof mod);
    expect(mathTopics()).toEqual([]);
    expect(isMathTopicId("op")).toBe(false);
    expect(mathTopicIdsForTier("G3")).toEqual([]);
  });

  it("reads the 16 topics from the syllabus with the lower-cased code as id", () => {
    setPrerenderSyllabus(SYLLABUS);
    const topics = mathTopics();
    expect(topics).toHaveLength(16);
    expect(new Set(topics.map((t) => t.id)).size).toBe(16);
    expect(topics[2]).toMatchObject({ id: "op", code: "OP", label: { en: "OP en", fr: "OP fr" } });
  });

  it("validates topic ids and labels them per language", () => {
    setPrerenderSyllabus(SYLLABUS);
    expect(isMathTopicId("geo")).toBe(true);
    expect(isMathTopicId("activity")).toBe(false);
    expect(isMathTopicId(undefined)).toBe(false);
    expect(mathTopicLabel("fr", "fr")).toBe("FR fr");
    expect(mathTopicDescription("fr", "en")).toBe("FR desc en");
    expect(mathTopicLabel("nope", "en")).toBe("nope");
  });

  it("looks a topic up by skill id", () => {
    setPrerenderSyllabus(SYLLABUS);
    expect(mathTopicIdForSkill("G3-OP-1")).toBe("op");
    expect(mathTopicIdForSkill("nope")).toBeUndefined();
  });

  it("omits empty topics per level, in syllabus topic order ", () => {
    setPrerenderSyllabus(SYLLABUS);
    expect(mathTopicIdsForTier("G3")).toEqual(["op", "fr"]);
    expect(mathTopicIdsForTier("K")).toEqual(["ns", "geo"]);
    expect(mathTopicIdsForTier("G1")).toEqual([]);
  });

  it("resolves a legacy bullet's topic through the skill covering its reference row", () => {
    setPrerenderSyllabus(SYLLABUS);
    setPrerenderSkillReferenceIds({ G3: ["G3.MD.2", "G3.FR.4"] });
    expect(mathTopicIdForBullet("G3", 0)).toBe("op");
    expect(mathTopicIdForBullet("G3", 1)).toBe("fr");
    expect(mathTopicIdForBullet("G3", 5)).toBeUndefined();
  });

  it("returns no reference ids for a tier nothing has loaded", () => {
    expect(mathReferenceIds("G2")).toEqual(expect.any(Array));
  });
});
