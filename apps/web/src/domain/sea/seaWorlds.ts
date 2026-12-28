/**
 * The Math Sea, read from the mathematics package (spec 096, W4): `sea.json` is written there from
 * `islands/<island>/island.json`, so an island is added, renamed or recoloured in that repo. What stays here is what the
 * app draws and says: a landmark, a drawing per creature and their strings. `sea.test.ts` fails when one is missing.
 */
import sea from "@learncoreskills/subject-math/sea.json";

import type { NativeCreature } from "./creatures.js";

export interface SeaWorld {
  /** Mathematics topic id (`"ns"`). */
  id: string;
  /** The one colour the island owns: land, bar edges, question card edge and answer buttons. */
  colour: string;
}

export const MATH_SEA_NAME: Record<"en" | "fr", string> = sea.name;

/** One island as the maths package describes it. */
export interface MathIsland extends SeaWorld {
  /** Its part of the address, the same in both languages (`"fractions"`). */
  slug: string;
  name: Record<"en" | "fr", string>;
  /** Small picture beside the name in the parent area. */
  emblem: string;
  speed?: boolean;
}

/** In the suggested order. */
export const SEA_WORLDS: readonly MathIsland[] = sea.islands;

/** Islands where speed is the point: the 30-second timer is always on there, and Boost works. */
export const SPEED_WORLDS: ReadonlySet<string> = new Set(SEA_WORLDS.filter((w) => w.speed).map((w) => w.id));

export type IslanderId = "ana" | "bilal" | "mina";

/** Three islands with someone to help, then the key island where a shy creature lives. */
export interface SeaGroup {
  id: string;
  /** Islands that each give one piece of the shell horn, in the suggested order. */
  helpers: readonly { world: string; islander: IslanderId }[];
  keyWorld: string;
  creature: MathCreatureId;
}

export type MathCreatureId = "zwip";

/** The creatures that live in the Math Sea. Once met, they join the child's one crew (`creatures.ts`). */
export const MATH_CREATURES: readonly NativeCreature<MathCreatureId>[] = sea.creatures as NativeCreature<MathCreatureId>[];

/** The groups whose quest is built. The other twelve islands can be sailed to and played; their stories come later. */
export const SEA_GROUPS = sea.groups as readonly SeaGroup[];

const BY_ID = new Map(SEA_WORLDS.map((w) => [w.id, w]));

export function seaWorld(id: string): SeaWorld | undefined {
  return BY_ID.get(id);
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
