import { describe, expect, it } from "vitest";

import { CREATURE_DRAWINGS } from "../../components/sea/drawings/Creature.js";
import { CREATURE_NAMES, seaEn } from "../../i18n/seaStrings.js";
import { learnSubjects } from "../session/subjectDirectory.js";
import { creature, creatures, friendsFoundPercent, homeOf, shelves } from "./creatures.js";
import { firstSea, openSea, openSeas } from "./seaWorlds.js";

describe("friends found per sea (099 FR-022)", () => {
  const sea = [
    { id: "a:x", power: "sprout" as const, home: "i" },
    { id: "a:y", power: "sprout" as const, home: "i" },
    { id: "a:z", power: "sprout" as const, home: "i" },
  ];
  it("is the whole-percent share of the sea's friends, and 0 for an empty sea", () => {
    expect(friendsFoundPercent(["a:x"], sea)).toBe(33);
    expect(friendsFoundPercent(["a:x", "a:y"], sea)).toBe(67);
    expect(friendsFoundPercent(["b:other"], sea)).toBe(0);
    expect(friendsFoundPercent(["a:x"], [])).toBe(0);
  });
});

const island = (id: string) => ({ id, slug: `the-${id}`, name: { en: id, fr: id }, emblem: "x", colour: "#336699" });
const science = (creature: string) => ({
  subjectId: "science",
  displayName: "Science",
  competencyIds: [],
  folder: "science",
  sea: {
    id: "science",
    name: { en: "The Science Sea", fr: "La mer des sciences" },
    islands: [island("air"), island("ns")],
    creatures: [{ id: creature, power: "burn", home: "ns" }],
    groups: [{ id: "one", helpers: [{ world: "air", islander: "ana" }], keyWorld: "ns", creature }],
  },
});
const publish = (...subjects: Parameters<typeof learnSubjects>[0]["subjects"]) => learnSubjects({ subjects, generatedAt: "" });

describe("the crew belongs to the child, not to a subject (096)", () => {
  it("gives every mathematics island its own friend, in the order of the islands", () => {
    expect(shelves().map((s) => s.sea.id)).toEqual(["mathematics"]);
    expect(creatures().map((c) => c.home)).toEqual(firstSea().worlds.map((w) => w.id));
    expect(creatures().slice(0, 4).map((c) => c.id)).toEqual(["tizon", "plouf", "mossu", "zwip"]);
  });

  it("shows the creatures of a new subject as soon as its sea declares them", () => {
    publish(science("tizon"));
    expect(shelves().map((s) => s.sea.id)).toEqual(["mathematics", "science"]);
    expect(shelves().at(-1)!.creatures).toEqual([{ id: "tizon", power: "burn", home: "science:ns" }]);
  });

  it("opens the islands of a sea whose creature it cannot draw yet, without the creature", () => {
    publish(science("griffin"));
    expect(openSea("science")).toMatchObject({ path: "/science", creatures: [], worlds: [{ id: "science:air", topic: "air" }, { id: "science:ns", topic: "ns" }] });
    expect(shelves()).toHaveLength(1);
  });

  it("has one id per creature, and a real island for each one that lives in a sea", () => {
    expect(new Set(creatures().map((c) => c.id)).size).toBe(creatures().length);
    for (const c of creatures()) expect(homeOf(c), c.id).not.toBeNull();
    expect(homeOf(creature("zwip"))).toEqual({ name: { en: "Zoomia", fr: "Zoomia" }, path: "/mathematics/mental-fluency" });
  });

  it("can draw and name every creature", () => {
    expect([...CREATURE_DRAWINGS].sort()).toEqual(creatures().map((c) => c.id).sort());
    expect(Object.keys(CREATURE_NAMES).sort()).toEqual(creatures().map((c) => c.id).sort());
    for (const c of creatures()) for (const key of [`sea.element.${c.id}`, `sea.power.${c.power}`]) expect(seaEn, key).toHaveProperty([key]);
  });
});

describe("the published list of subjects (096 T016)", () => {
  it("keeps the Math Sea when the list is from before seas were published", () => {
    const before = openSeas();
    publish({ subjectId: "math", displayName: "Mathematics", competencyIds: [] });
    expect(openSeas()).toBe(before);
  });

  it("follows the Math Sea of the list: an island is renamed without publishing the app again", () => {
    publish({ ...science("zwip"), subjectId: "math", folder: "mathematics" });
    expect(openSeas().map((s) => s.id)).toEqual(["mathematics"]);
    expect(firstSea().worlds.map((w) => w.id)).toEqual(["air", "ns"]);
  });

  it("leaves in the mist a subject whose sea cannot be drawn", () => {
    const { sea, ...rest } = science("zwip");
    publish({ ...rest, sea: { ...sea, islands: [{ ...island("air"), colour: "blue" }] } });
    expect(openSea("science")).toBeUndefined();
    publish(rest);
    expect(openSeas()).toHaveLength(1);
  });
});
