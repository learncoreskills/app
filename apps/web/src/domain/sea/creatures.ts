/**
 * The child's crew (spec 096). It belongs to the child, not to a subject: each sea declares the creatures that live
 * in it, and this file gathers them all.
 */
import { CREATURE_NAMES } from "../../i18n/seaNames.js";
import { openSeas, seaOf, seaWorld, type CreatureId, type OpenSea, type PowerId } from "./seaWorlds.js";

export type { CreatureId, PowerId } from "./seaWorlds.js";

export interface SeaCreature {
  id: CreatureId;
  power: PowerId;
  /** The island where it lives, or null for a first friend, who comes from no sea. */
  home: string | null;
}

/** The first friends: the child picks one before any sea is open. */
const FIRST_FRIENDS: readonly SeaCreature[] = [
  { id: "tizon", power: "burn", home: null },
  { id: "plouf", power: "rinse", home: null },
  { id: "mossu", power: "sprout", home: null },
];
export const STARTERS: readonly CreatureId[] = FIRST_FRIENDS.map((c) => c.id);
export const MAX_CREW = 5;

/** One shelf of the collection: the first friends (`sea` null), then every sea that has creatures. */
export interface CreatureShelf {
  sea: OpenSea | null;
  creatures: readonly SeaCreature[];
}

export const shelves = (): CreatureShelf[] => [
  { sea: null, creatures: FIRST_FRIENDS },
  ...openSeas().flatMap((sea) => (sea.creatures.length === 0 ? [] : [{ sea, creatures: sea.creatures }])),
];

export const creatures = (): SeaCreature[] => shelves().flatMap((shelf) => shelf.creatures);

/** Whether the app can show it, even while the list of its sea is still on its way. */
export const isCreatureId = (id: string): id is CreatureId => Object.hasOwn(CREATURE_NAMES, id);

export function creature(id: CreatureId): SeaCreature {
  return creatures().find((c) => c.id === id) ?? { id, power: "sprout", home: null };
}

/** The name and address of the island where a creature lives. */
export function homeOf({ home }: SeaCreature): { name: Record<"en" | "fr", string>; path: string } | null {
  const world = home === null ? undefined : seaWorld(home);
  return world === undefined ? null : { name: world.name, path: `${seaOf(world.id)!.path}/${world.slug}` };
}
