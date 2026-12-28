/**
 * The open seas (spec 096, W4): each subject describes its islands, creatures and stories in its own repo, and the
 * site learns them from the build (mathematics) or from the published list. Island and group ids are unique on the
 * site, so any screen can ask about an island without being told which sea it is in. What stays in the app is what it
 * draws and says: landmarks, creatures and islanders. A subject can open without any of them.
 */
import type { SeaIsland, SubjectSea } from "@learncoreskills/subject-contract";
import { useSyncExternalStore } from "react";

import { CREATURE_NAMES, ISLANDER_NAMES } from "../../i18n/seaNames.js";
import { ownId } from "../session/adoptSubject.js";
import { knownSubjects, subscribeToSubjects } from "../session/subjectDirectory.js";

export type CreatureId = keyof typeof CREATURE_NAMES;
export type IslanderId = keyof typeof ISLANDER_NAMES;
export type PowerId = "burn" | "rinse" | "sprout" | "boost";

export interface SeaWorld extends SeaIsland {
  /** The topic's id inside its own subject; `id` is unique on the site. The same for mathematics. */
  topic: string;
}

/** Three islands with someone to help, then the key island where a shy creature lives. */
export interface SeaGroup {
  id: string;
  /** Islands that each give one piece of the shell horn, in the suggested order. */
  helpers: readonly { world: string; islander: IslanderId }[];
  keyWorld: string;
  creature: CreatureId;
}

/** A creature as its sea declares it. */
export interface NativeCreature {
  id: CreatureId;
  power: PowerId;
  /** The island where it lives. */
  home: string;
}

export interface OpenSea {
  /** The subject's part of the address (`"mathematics"`). */
  id: string;
  subjectId: string;
  /** Where its map is, without the language. */
  path: string;
  name: SubjectSea["name"];
  /** In the suggested order. */
  worlds: readonly SeaWorld[];
  /** Islands without a group can be sailed to and played; their stories come later. */
  groups: readonly SeaGroup[];
  creatures: readonly NativeCreature[];
}

const POWERS: ReadonlySet<string> = new Set<PowerId>(["burn", "rinse", "sprout", "boost"]);

/** A creature or a story this version cannot draw or tell yet is left out; its islands stay open. */
function chartSea(subjectId: string, folder: string, { name, islands, creatures, groups }: SubjectSea): OpenSea {
  const own = (id: string) => ownId(subjectId, id);
  const worlds = islands.map((island): SeaWorld => ({ ...island, id: own(island.id), topic: island.id }));
  const here = new Set(worlds.map((w) => w.id));
  const drawn = creatures
    .filter((c) => Object.hasOwn(CREATURE_NAMES, c.id) && POWERS.has(c.power) && here.has(own(c.home)))
    .map((c) => ({ id: c.id, power: c.power, home: own(c.home) }) as NativeCreature);
  return {
    id: folder,
    subjectId,
    path: `/${folder}`,
    name,
    worlds,
    creatures: drawn,
    groups: groups
      .map((g) => ({ ...g, id: own(g.id), keyWorld: own(g.keyWorld), helpers: g.helpers.map((h) => ({ ...h, world: own(h.world) })) }))
      .filter((g) => here.has(g.keyWorld) && drawn.some((c) => c.id === g.creature) && g.helpers.every((h) => here.has(h.world) && Object.hasOwn(ISLANDER_NAMES, h.islander))) as SeaGroup[],
  };
}

const readSeas = (): readonly OpenSea[] => knownSubjects().flatMap(({ subjectId, folder, sea }) => (sea === undefined ? [] : [chartSea(subjectId, folder, sea)]));
let seas = readSeas();
subscribeToSubjects(() => {
  seas = readSeas();
});

/** Every subject a child can play; the first is mathematics. */
export const openSeas = (): readonly OpenSea[] => seas;
export const useOpenSeas = (): readonly OpenSea[] => useSyncExternalStore(subscribeToSubjects, openSeas, openSeas);
/** The sea to offer when nothing says which. */
export const firstSea = (): OpenSea => seas[0]!;
export const openSea = (id: string | undefined): OpenSea | undefined => seas.find((sea) => sea.id === id);

export const seaOf = (worldId: string): OpenSea | undefined => seas.find((sea) => sea.worlds.some((w) => w.id === worldId));

export function seaWorld(id: string): SeaWorld | undefined {
  for (const sea of seas) {
    const world = sea.worlds.find((w) => w.id === id);
    if (world !== undefined) return world;
  }
  return undefined;
}

/** An island from its part of the address; the old topic-id addresses (`/mathematics/fr`) resolve too. */
export function worldBySlug(sea: OpenSea, segment: string | undefined): SeaWorld | undefined {
  return segment === undefined ? undefined : (sea.worlds.find((w) => w.slug === segment) ?? sea.worlds.find((w) => w.topic === segment));
}

export function groupOfHelper(worldId: string): SeaGroup | undefined {
  return seas.flatMap((sea) => sea.groups).find((g) => g.helpers.some((h) => h.world === worldId));
}

export function groupOfKey(worldId: string): SeaGroup | undefined {
  return seas.flatMap((sea) => sea.groups).find((g) => g.keyWorld === worldId);
}

export function islanderOf(worldId: string): IslanderId | undefined {
  return groupOfHelper(worldId)?.helpers.find((h) => h.world === worldId)?.islander;
}

/** The island `step` places further in the suggested order (it wraps around, so there is always a neighbour). */
export function neighbour(worldId: string, step: 1 | -1): string {
  const { worlds } = seaOf(worldId)!;
  const at = worlds.findIndex((w) => w.id === worldId);
  return worlds[(at + step + worlds.length) % worlds.length]!.id;
}
