import type { Language } from "@learncoreskills/preferences";

import { SEA_WORLDS } from "../sea/seaWorlds.js";

type Localized = Record<Language, string>;

/** Visual identity of one world (= one Mathematics topic). */
export interface AtlasWorld {
  /** Topic id (`"ns"`, `"fr"`...). */
  id: string;
  /** Readable URL segment of `/atlas/:world`, the same in both languages (`"fractions"`). */
  slug: string;
  name: Localized;
  /** Small picture beside the name in the parent area. */
  emblem: string;
}

/** The islands of the Math Sea; the maths package describes them (spec 096). */
export const ATLAS_WORLDS: readonly AtlasWorld[] = SEA_WORLDS;

const WORLD_BY_ID = new Map(ATLAS_WORLDS.map((w) => [w.id, w]));
const WORLD_BY_SLUG = new Map(ATLAS_WORLDS.map((w) => [w.slug, w]));

export function atlasWorld(topicId: string): AtlasWorld | undefined {
  return WORLD_BY_ID.get(topicId);
}

/** A world from its URL segment; the old topic-id URLs (`/atlas/fr`) resolve too. */
export function atlasWorldBySlug(segment: string | undefined): AtlasWorld | undefined {
  return segment === undefined ? undefined : (WORLD_BY_SLUG.get(segment) ?? WORLD_BY_ID.get(segment));
}
