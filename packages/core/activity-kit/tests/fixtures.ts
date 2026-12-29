import type { ActivityManifest } from "@learncoreskills/subject-contract";

import { defineActivity, randInt, type ActivityDefinition } from "../src/index.js";

export const numericManifest: ActivityManifest = {
  id: "add-small",
  version: "1.0.0",
  interfaceVersion: 1,
  format: "numeric",
  competencyIds: ["c-add", "c-add-2"],
  tiers: [1, 2],
  icon: "+",
  defaults: { questionCount: 4 },
};

export const choiceManifest: ActivityManifest = { ...numericManifest, id: "pick-one", format: "choice" };

export const strings = {
  en: { label: "Add", prompt: "{a} + {b}", pick: "Pick {n}" },
  fr: { label: "Additionner", prompt: "{a} + {b}", pick: "Choisis {n}" },
};

export function numericDefinition(over: Partial<ActivityDefinition> = {}): ActivityDefinition {
  return {
    manifest: numericManifest,
    strings,
    generate: (tier, rng) => {
      const a = randInt(rng, 1, 5 * tier);
      const b = randInt(rng, 1, 5 * tier);
      return { a, b, correctValue: a + b };
    },
    present: (q, t) => ({ prompt: t("prompt", { a: q.a as number, b: q.b as number }) }),
    ...over,
  };
}

export const numericActivity = () => defineActivity(numericDefinition());

export function choiceDefinition(over: Partial<ActivityDefinition> = {}): ActivityDefinition {
  return {
    manifest: choiceManifest,
    strings,
    generate: (tier, rng) => {
      const n = randInt(rng, 1, 3 * tier);
      return { n, correctId: "right", optionIds: ["right", "wrong1", "wrong2"] };
    },
    present: (q, t) => ({
      prompt: t("pick", { n: q.n as number }),
      options: (q.optionIds ?? []).map((id) => ({ id, label: id })),
    }),
    ...over,
  };
}

export const choiceActivity = () => defineActivity(choiceDefinition());
