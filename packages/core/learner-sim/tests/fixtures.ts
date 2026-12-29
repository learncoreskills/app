import { createRng, type SimItem, type SimSkill, type SimSlice } from "../src/index.js";

/** A 4-option skill whose content depends on the seed, with an optional misconception decoy. */
export function skill(id: string, prereqs: string[] = [], over: Partial<SimSkill> = {}): SimSkill {
  return {
    id,
    prereqs,
    tiers: 3,
    generate(tier, seed): SimItem {
      const rng = createRng(seed * 31 + tier);
      const a = 1 + Math.floor(rng() * 50);
      const right = String(a * 2);
      return {
        id: `${id}-${tier}-${seed}`,
        skillId: id,
        tier,
        options: [right, String(a * 2 + 1), String(a * 2 + 2), String(a)],
        correctId: right,
        misconceptions: { [String(a)]: "forgot-to-double" },
        key: `${id}:${a}`,
      };
    },
    ...over,
  };
}

export const SLICE: SimSlice = {
  id: "fixture:G2",
  competencyId: "fx",
  grade: 2,
  skills: [skill("a"), skill("b", ["a"]), skill("c", ["b"])],
};
