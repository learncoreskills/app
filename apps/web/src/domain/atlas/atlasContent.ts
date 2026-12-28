import type { Language } from "@learncoreskills/preferences";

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

export const ATLAS_WORLDS: AtlasWorld[] = [
  { id: "ns", slug: "number-sense", name: { en: "Numeria", fr: "Numeria" }, emblem: "🔢" },
  { id: "pv", slug: "place-value", name: { en: "Blockopolis", fr: "Blockopolis" }, emblem: "🧱" },
  { id: "op", slug: "operations", name: { en: "Operon Isles", fr: "Operon Isles" }, emblem: "➕" },
  { id: "fl", slug: "mental-fluency", name: { en: "Zoomia", fr: "Zoomia" }, emblem: "⚡" },
  { id: "nt", slug: "number-theory", name: { en: "Primoria", fr: "Primoria" }, emblem: "💎" },
  { id: "fr", slug: "fractions", name: { en: "Fractopia", fr: "Fractopia" }, emblem: "🍕" },
  { id: "rp", slug: "decimals-percent-ratio", name: { en: "Proportia", fr: "Proportia" }, emblem: "🥣" },
  { id: "alg", slug: "patterns-algebra", name: { en: "Patternia", fr: "Patternia" }, emblem: "🎵" },
  { id: "mea", slug: "measurement", name: { en: "Metrovia", fr: "Metrovia" }, emblem: "📏" },
  { id: "tim", slug: "time", name: { en: "Chronia", fr: "Chronia" }, emblem: "⏰" },
  { id: "mon", slug: "money", name: { en: "Mintopia", fr: "Mintopia" }, emblem: "🪙" },
  { id: "geo", slug: "shapes-angles", name: { en: "Geomeria", fr: "Geomeria" }, emblem: "🔷" },
  { id: "pos", slug: "position-movement", name: { en: "Wayfinder Reach", fr: "Wayfinder Reach" }, emblem: "🧭" },
  { id: "dat", slug: "data", name: { en: "Chartlands", fr: "Chartlands" }, emblem: "📊" },
  { id: "prb", slug: "chance", name: { en: "Chancery", fr: "Chancery" }, emblem: "🎲" },
  { id: "psr", slug: "problem-solving", name: { en: "Puzzleton", fr: "Puzzleton" }, emblem: "🕵️" },
];

const WORLD_BY_ID = new Map(ATLAS_WORLDS.map((w) => [w.id, w]));
const WORLD_BY_SLUG = new Map(ATLAS_WORLDS.map((w) => [w.slug, w]));

export function atlasWorld(topicId: string): AtlasWorld | undefined {
  return WORLD_BY_ID.get(topicId);
}

/** A world from its URL segment; the old topic-id URLs (`/atlas/fr`) resolve too. */
export function atlasWorldBySlug(segment: string | undefined): AtlasWorld | undefined {
  return segment === undefined ? undefined : (WORLD_BY_SLUG.get(segment) ?? WORLD_BY_ID.get(segment));
}
