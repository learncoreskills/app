/**
 * The open seas (spec 096, W4): each subject describes its islands, creatures and stories in its own repo, and the
 * site learns them from the build (mathematics) or from the published list. Island and group ids are unique on the
 * site, so any screen can ask about an island without being told which sea it is in. What stays in the app is what it
 * draws and says: landmarks, creatures and islanders. A subject can open without any of them.
 */
import type { SeaIsland, SubjectSea } from "@learncoreskills/subject-contract";
import { useSyncExternalStore } from "react";

import { CREATURE_NAMES } from "../../i18n/seaNames.js";
import { ownId } from "../session/adoptSubject.js";
import { knownSubjects, subscribeToSubjects } from "../session/subjectDirectory.js";
import { MATHS_FRIENDS } from "./friends.js";

/** A friend the app draws itself, or one its subject draws (`"french:coco"`). */
export type CreatureId = keyof typeof CREATURE_NAMES | (string & {});
export type PowerId = "burn" | "rinse" | "sprout" | "boost";

export interface SeaWorld extends SeaIsland {
  /** The topic's id inside its own subject; `id` is unique on the site. The same for mathematics. */
  topic: string;
}

/** A creature as its sea declares it. */
export interface NativeCreature {
  id: CreatureId;
  power: PowerId;
  /** The island where it lives. */
  home: string;
  /** Set when the subject draws its own friend. */
  own?: { name: string; drawing: readonly [string, string, string] };
}

export interface OpenSea {
  /** The subject's part of the address (`"mathematics"`). */
  id: string;
  subjectId: string;
  /** Where its map is, without the language. */
  path: string;
  name: SubjectSea["name"];
  /** Still being built, with only a few games: the child's screens say so. */
  preview: boolean;
  /** In the suggested order. */
  worlds: readonly SeaWorld[];
  creatures: readonly NativeCreature[];
}

const POWERS: ReadonlySet<string> = new Set<PowerId>(["burn", "rinse", "sprout", "boost"]);

/** A picture and nothing else: an image never runs code or asks another site for anything. */
const isPicture = (source: unknown): boolean => typeof source === "string" && source.startsWith("data:image/svg+xml");

/** The subject's own name and three shapes, when it gives all of them. */
function ownFriend({ name, drawing }: SubjectSea["creatures"][number]): NativeCreature["own"] {
  if (!name || drawing?.length !== 3 || !drawing.every(isPicture)) return undefined;
  return { name, drawing: drawing as [string, string, string] };
}

/** A creature this version cannot draw yet is left out; its island stays open. */
function chartSea(subjectId: string, folder: string, { name, islands, creatures }: SubjectSea): OpenSea {
  const own = (id: string) => ownId(subjectId, id);
  const worlds = islands.map((island): SeaWorld => ({ ...island, id: own(island.id), topic: island.id }));
  const here = new Set(worlds.map((w) => w.id));
  const declared = creatures.flatMap((c): NativeCreature[] => {
    const drawn = ownFriend(c);
    if ((drawn === undefined && !Object.hasOwn(CREATURE_NAMES, c.id)) || !POWERS.has(c.power) || !here.has(own(c.home))) return [];
    const at = { power: c.power as PowerId, home: own(c.home) };
    return [drawn === undefined ? { id: c.id, ...at } : { id: own(c.id), ...at, own: drawn }];
  });
  // Mathematics islands the sea gives no friend yet (097).
  const missing = (subjectId === "math" ? MATHS_FRIENDS : []).filter(
    (f) => here.has(f.home) && !declared.some((c) => c.home === f.home || c.id === f.id),
  );
  const all = [...declared, ...missing];
  const order = (c: NativeCreature) => worlds.findIndex((w) => w.id === c.home);
  return { id: folder, subjectId, path: `/${folder}`, name, preview: subjectId !== "math", worlds, creatures: all.sort((a, b) => order(a) - order(b)) };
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

/** The island `step` places further in the suggested order (it wraps around, so there is always a neighbour). */
export function neighbour(worldId: string, step: 1 | -1): string {
  const { worlds } = seaOf(worldId)!;
  const at = worlds.findIndex((w) => w.id === worldId);
  return worlds[(at + step + worlds.length) % worlds.length]!.id;
}
