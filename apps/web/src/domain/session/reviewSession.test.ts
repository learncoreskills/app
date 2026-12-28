import { beforeEach, describe, expect, it } from "vitest";

import { deriveAtlas, type Atlas } from "../../report/atlasModel.js";
import { allCompetencies } from "../curriculum/curriculum.js";
import { stopsAt } from "../sea/questLogic.js";
import { exercises } from "./exerciseRegistry.js";
import { sayableAnswer } from "./help.js";
import { composeReview } from "./reviewSession.js";

describe("mixed review (095 QUEST-3)", () => {
  let atlas: Atlas;
  beforeEach(() => {
    atlas = deriveAtlas([], allCompetencies, "en");
  });
  const compose = (tier: "K" | "G2" | "G5", seed: number, worlds = ["ns", "pv", "op", "fl"]) =>
    composeReview(worlds.map((world) => ({ world, activities: stopsAt(atlas, world, tier).map((s) => s.key) })), tier, seed, 2);

  it.each(["K", "G2", "G5"] as const)("asks two questions from each of the four islands, taking turns, at %s", (tier) => {
    for (const seed of [1, 77, 4242]) {
      const review = compose(tier, seed)!;
      expect(review.session.questions).toHaveLength(8);
      expect(review.worlds).toEqual(["ns", "pv", "op", "fl", "ns", "pv", "op", "fl"]);
    }
  });

  it("asks the same questions for the same seed", () => {
    expect(compose("G2", 5)!.session.questions.map((q) => q.id)).toEqual(compose("G2", 5)!.session.questions.map((q) => q.id));
  });

  it("leaves out standalone games and islands with nothing to ask", () => {
    const review = composeReview([{ world: "ns", activities: ["no-such-game"] }, { world: "op", activities: stopsAt(atlas, "op", "G2").map((s) => s.key) }], "G2", 1, 2)!;
    expect(new Set(review.worlds)).toEqual(new Set(["op"]));
    expect(composeReview([{ world: "ns", activities: [] }], "G2", 1, 2)).toBeNull();
    for (const { exerciseKey } of review.selections) expect(exercises.find((e) => e.key === exerciseKey)?.game).toBeUndefined();
  });
});

describe("answers a child can be told", () => {
  const choice = (options: { id: string; label: string }[], scene?: object) => ({ kind: "choice", prompt: "?", options, ...(scene && { scene }) }) as never;

  it("names numbers and words, and never an internal code", () => {
    expect(sayableAnswer(choice([{ id: "a", label: "Circle" }]), "a")).toBe("Circle");
    expect(sayableAnswer(choice([{ id: "12", label: "12" }]), "12")).toBe("12");
    expect(sayableAnswer(choice([{ id: "1,000", label: "1,000" }]), "1,000")).toBe("1,000");
    for (const code of ["eq", "f41,f42", "_,_,lander", "2,1,3"]) expect(sayableAnswer(choice([{ id: code, label: code }]), code), code).toBeUndefined();
  });
});
