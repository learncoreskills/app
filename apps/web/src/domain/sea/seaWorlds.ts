/**
 * The Math Sea as data (spec 095): sixteen islands in groups of four. Adding a world means adding a row here,
 * a landmark drawing and its strings; no page layout knows an island by name.
 * Names, slugs and topic ids stay in `domain/atlas/atlasContent.ts`.
 */
export interface SeaWorld {
  /** Mathematics topic id (`"ns"`). */
  id: string;
  /** The one colour the island owns: land, bar edges, question card edge and answer buttons. */
  colour: string;
}

export const SEA_WORLDS: readonly SeaWorld[] = [
  { id: "ns", colour: "#4c8df0" },
  { id: "pv", colour: "#e8912d" },
  { id: "op", colour: "#ec5d57" },
  { id: "fl", colour: "#1fb5d6" },
  { id: "nt", colour: "#9a6bf0" },
  { id: "fr", colour: "#c9693f" },
  { id: "rp", colour: "#17a58b" },
  { id: "alg", colour: "#45ad52" },
  { id: "mea", colour: "#3a9ad9" },
  { id: "tim", colour: "#7480ec" },
  { id: "mon", colour: "#b8a03a" },
  { id: "geo", colour: "#ef7a3c" },
  { id: "pos", colour: "#2fa673" },
  { id: "dat", colour: "#5b7fe0" },
  { id: "prb", colour: "#cf5bc4" },
  { id: "psr", colour: "#6f8296" },
];

/** Islands where speed is the point: the 30-second timer is always on there, and Boost works. */
export const SPEED_WORLDS: ReadonlySet<string> = new Set(["fl"]);

export type IslanderId = "ana" | "bilal" | "mina";

/** Three islands with someone to help, then the key island where a shy creature lives. */
export interface SeaGroup {
  id: string;
  /** Islands that each give one piece of the shell horn, in the suggested order. */
  helpers: readonly { world: string; islander: IslanderId }[];
  keyWorld: string;
  creature: CreatureId;
}

export type CreatureId = "tizon" | "plouf" | "mossu" | "zwip";
export type PowerId = "burn" | "rinse" | "sprout" | "boost";

export interface SeaCreature {
  id: CreatureId;
  power: PowerId;
  /** The key island where it lives, or null for a starter. */
  home: string | null;
}

export const CREATURES: readonly SeaCreature[] = [
  { id: "tizon", power: "burn", home: null },
  { id: "plouf", power: "rinse", home: null },
  { id: "mossu", power: "sprout", home: null },
  { id: "zwip", power: "boost", home: "fl" },
];

export const STARTERS: readonly CreatureId[] = CREATURES.filter((c) => c.home === null).map((c) => c.id);
export const MAX_CREW = 5;

/** The groups whose quest is built. The other twelve islands can be sailed to and played; their stories come later. */
export const SEA_GROUPS: readonly SeaGroup[] = [
  {
    id: "math-1",
    helpers: [
      { world: "ns", islander: "ana" },
      { world: "pv", islander: "bilal" },
      { world: "op", islander: "mina" },
    ],
    keyWorld: "fl",
    creature: "zwip",
  },
];

const BY_ID = new Map(SEA_WORLDS.map((w) => [w.id, w]));

export function seaWorld(id: string): SeaWorld | undefined {
  return BY_ID.get(id);
}

export function creature(id: CreatureId): SeaCreature {
  return CREATURES.find((c) => c.id === id)!;
}

export function groupOfHelper(worldId: string): SeaGroup | undefined {
  return SEA_GROUPS.find((g) => g.helpers.some((h) => h.world === worldId));
}

export function groupOfKey(worldId: string): SeaGroup | undefined {
  return SEA_GROUPS.find((g) => g.keyWorld === worldId);
}

export function islanderOf(worldId: string): IslanderId | undefined {
  return groupOfHelper(worldId)?.helpers.find((h) => h.world === worldId)?.islander;
}

/** The island `step` places further in the suggested order (it wraps around, so there is always a neighbour). */
export function neighbour(worldId: string, step: 1 | -1): string {
  const at = SEA_WORLDS.findIndex((w) => w.id === worldId);
  return SEA_WORLDS[(at + step + SEA_WORLDS.length) % SEA_WORLDS.length]!.id;
}
