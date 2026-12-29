/**
 * The child's crew (spec 096). It belongs to the child, not to a subject: each sea declares the creatures that live
 * in it, and this file gathers them all.
 */
import { CREATURE_NAMES } from "../../i18n/seaNames.js";
import type { Look } from "./growth.js";
import { openSeas, seaOf, seaWorld, type CreatureId, type OpenSea, type PowerId } from "./seaWorlds.js";

export type { CreatureId, PowerId } from "./seaWorlds.js";

export interface SeaCreature {
  id: CreatureId;
  power: PowerId;
  /** The island where it lives. */
  home: string;
}

export const MAX_CREW = 5;

/** One shelf of the collection: a sea that has creatures. */
export interface CreatureShelf {
  sea: OpenSea;
  creatures: readonly SeaCreature[];
}

export const shelves = (): CreatureShelf[] =>
  openSeas().flatMap((sea) => (sea.creatures.length === 0 ? [] : [{ sea, creatures: sea.creatures }]));

export const creatures = (): SeaCreature[] => shelves().flatMap((shelf) => shelf.creatures);

/** Whether the app can show it, even while the list of its sea is still on its way. */
export const isCreatureId = (id: string): id is CreatureId => Object.hasOwn(CREATURE_NAMES, id);

export function creature(id: CreatureId): SeaCreature {
  return creatures().find((c) => c.id === id) ?? { id, power: "sprout", home: "" };
}

export const worldOf = (one: SeaCreature): string => one.home;
export const friendOfWorld = (world: string): SeaCreature | undefined => creatures().find((c) => c.home === world);

/** How far a creature has grown: its own step, never below what a creature won before 097 had. */
export function lookOf(quest: { friends: readonly CreatureId[]; friendLooks: Partial<Record<CreatureId, Look>>; look: Look }, id: CreatureId): Look {
  return Math.max(quest.friendLooks[id] ?? 1, quest.friends.includes(id) ? quest.look : 1) as Look;
}

export const looksOf = (quest: Parameters<typeof lookOf>[0]): Partial<Record<CreatureId, Look>> =>
  Object.fromEntries(quest.friends.map((id) => [id, lookOf(quest, id)]));

/** The name and address of the island where a creature lives. */
export function homeOf({ home }: SeaCreature): { name: Record<"en" | "fr", string>; path: string } | null {
  const world = seaWorld(home);
  return world === undefined ? null : { name: world.name, path: `${seaOf(world.id)!.path}/${world.slug}` };
}
