import { describe, expect, it } from "vitest";

import { CREATURE_DRAWINGS } from "../../components/sea/drawings/Creature.js";
import { CREATURE_NAMES, ISLANDER_NAMES, seaEn } from "../../i18n/seaStrings.js";
import { CREATURES, SHELVES, creature, homeOf, shelvesOf } from "./creatures.js";
import { SEAS, type Sea } from "./seas.js";
import { SEA_GROUPS } from "./seaWorlds.js";

describe("the crew belongs to the child, not to a subject (096)", () => {
  it("gathers the first friends and the creatures of every sea", () => {
    expect(SHELVES.map((s) => [s.sea?.id ?? null, s.creatures.map((c) => c.id)])).toEqual([
      [null, ["tizon", "plouf", "mossu"]],
      ["mathematics", ["zwip"]],
    ]);
  });

  it("shows the creatures of a new subject as soon as its sea declares them", () => {
    const science: Sea<string> = {
      id: "science",
      path: "/science",
      icon: "x",
      name: { en: "The Science Sea", fr: "La mer des sciences" },
      creatures: [{ id: "griffin", power: "burn", home: "plants" }],
      island: () => null,
    };
    const shelves = shelvesOf<string>([...SEAS, science]);
    expect(shelves).toHaveLength(SHELVES.length + 1);
    expect(shelves.at(-1)).toEqual({ sea: science, creatures: [{ id: "griffin", power: "burn", lives: { sea: "science", island: "plants" } }] });
  });

  it("has one id per creature, and a real island for each one that lives in a sea", () => {
    expect(new Set(CREATURES.map((c) => c.id)).size).toBe(CREATURES.length);
    for (const c of CREATURES) expect(homeOf(c) === null, c.id).toBe(c.lives === null);
    expect(homeOf(creature("zwip"))).toEqual({ name: { en: "Zoomia", fr: "Zoomia" }, path: "/mathematics/mental-fluency" });
  });

  it("can draw and name every creature and islander the maths package declares", () => {
    expect([...CREATURE_DRAWINGS].sort()).toEqual(CREATURES.map((c) => c.id).sort());
    expect(Object.keys(CREATURE_NAMES).sort()).toEqual(CREATURES.map((c) => c.id).sort());
    for (const c of CREATURES) for (const key of [`sea.element.${c.id}`, `sea.power.${c.power}`]) expect(seaEn, key).toHaveProperty([key]);
    for (const group of SEA_GROUPS) for (const { islander } of group.helpers) expect(ISLANDER_NAMES).toHaveProperty(islander);
  });
});
