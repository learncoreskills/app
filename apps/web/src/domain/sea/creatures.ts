/**
 * The child's crew (spec 096). It belongs to the child, not to a subject: each sea declares the creatures that live
 * in it, and this file gathers them all. A subject may bring its own friends' names and drawings (099 US5).
 */
import { CREATURE_NAMES } from "../../i18n/seaNames.js";
import type { Look } from "./growth.js";
import { openSeas, seaOf, seaWorld, type CreatureId, type NativeCreature, type OpenSea, type PowerId } from "./seaWorlds.js";

export type { CreatureId, PowerId } from "./seaWorlds.js";

export interface SeaCreature {
  id: CreatureId;
  power: PowerId;
  /** The island where it lives. */
  home: string;
  own?: NativeCreature["own"];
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

/** Whether to keep it as a friend, even while the list of its sea is still on its way: a subject's own are
 *  always written with their subject in front. */
export const isCreatureId = (id: string): id is CreatureId => Object.hasOwn(CREATURE_NAMES, id) || id.includes(":");

/** Share of one sea's friends the child has found, in whole percent (099 FR-022). Empty sea: 0. */
export function friendsFoundPercent(friends: readonly CreatureId[], seaCreatures: readonly SeaCreature[]): number {
  if (seaCreatures.length === 0) return 0;
  const found = seaCreatures.filter((c) => friends.includes(c.id)).length;
  return Math.round((found / seaCreatures.length) * 100);
}

export function creature(id: CreatureId): SeaCreature {
  return creatures().find((c) => c.id === id) ?? { id, power: "sprout", home: "" };
}

export const creatureName = (id: CreatureId): string =>
  (CREATURE_NAMES as Record<string, string>)[id] ?? creature(id).own?.name ?? "";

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
