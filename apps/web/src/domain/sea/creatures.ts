/**
 * The child's crew (spec 096). It belongs to the child, not to a subject: each sea declares the creatures that live
 * in it, and this file gathers them all. A new subject brings its creatures with it; nothing changes here but the type.
 */
import type { MathCreatureId } from "./seaWorlds.js";
import { SEAS, type Sea } from "./seas.js";

type StarterId = "tizon" | "plouf" | "mossu";
export type CreatureId = StarterId | MathCreatureId;
export type PowerId = "burn" | "rinse" | "sprout" | "boost";

/** A creature as its sea declares it. */
export interface NativeCreature<Id extends string = string> {
  id: Id;
  power: PowerId;
  /** The island where it lives. */
  home: string;
}

export interface SeaCreature<Id extends string = CreatureId> {
  id: Id;
  power: PowerId;
  /** Where it lives, or null for a first friend, who comes from no sea. */
  lives: { sea: string; island: string } | null;
}

/** The first friends: the child picks one before any sea is open. */
const FIRST_FRIENDS: readonly SeaCreature<StarterId>[] = [
  { id: "tizon", power: "burn", lives: null },
  { id: "plouf", power: "rinse", lives: null },
  { id: "mossu", power: "sprout", lives: null },
];
export const STARTERS: readonly CreatureId[] = FIRST_FRIENDS.map((c) => c.id);
export const MAX_CREW = 5;

/** One shelf of the collection: the first friends (`sea` null), then every sea that has creatures. */
export interface CreatureShelf<Id extends string = CreatureId> {
  sea: Sea<Id> | null;
  creatures: readonly SeaCreature<Id>[];
}

export function shelvesOf<Id extends string>(seas: readonly Sea<Id>[]): CreatureShelf<Id | StarterId>[] {
  return [
    { sea: null, creatures: FIRST_FRIENDS },
    ...seas
      .filter((sea) => sea.creatures.length > 0)
      .map((sea) => ({ sea, creatures: sea.creatures.map(({ id, power, home }) => ({ id, power, lives: { sea: sea.id, island: home } })) })),
  ];
}

export const SHELVES: readonly CreatureShelf[] = shelvesOf(SEAS);
export const CREATURES: readonly SeaCreature[] = SHELVES.flatMap((shelf) => shelf.creatures);

export function creature(id: CreatureId): SeaCreature {
  return CREATURES.find((c) => c.id === id)!;
}

/** The name and address of the place where a creature lives, asked from its own sea. */
export function homeOf({ lives }: SeaCreature): { name: Record<"en" | "fr", string>; path: string } | null {
  return lives === null ? null : (SEAS.find((sea) => sea.id === lives.sea)?.island(lives.island) ?? null);
}
