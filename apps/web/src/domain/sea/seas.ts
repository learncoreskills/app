import { atlasWorld } from "../atlas/atlasContent.js";
import { skillsFrameworkDomains } from "../curriculum/skillsFramework.js";
import { subjectLabelFor } from "../curriculum/subjectSyllabus.js";
import type { CreatureId, NativeCreature } from "./creatures.js";
import { MATH_CREATURES, MATH_SEA_NAME } from "./seaWorlds.js";

/** One subject as the child sees it on the main page (spec 096): an open sea, or one still in the mist. */
export interface Sea<Id extends string = CreatureId> {
  /** The subject's id, as in its address (`"mathematics"`). */
  id: string;
  /** Where its map is, without the language; null while the sea is in the mist. */
  path: string | null;
  icon: string;
  /** What the child calls it. */
  name: Record<"en" | "fr", string>;
  /** The creatures that live there; they show in the common collection. */
  creatures: readonly NativeCreature<Id>[];
  /** An island's name and address (without the language). */
  island: (id: string) => { name: Record<"en" | "fr", string>; path: string } | null;
}

/** Presentational emoji per subject (decorative). */
export const SEA_ICONS: Record<string, string> = {
  mathematics: "🧮",
  "language-literacy": "📖",
  science: "🔬",
  geography: "🌍",
  history: "🏛️",
  "civics-ethics": "🤝",
  "money-financial-literacy": "💰",
  "digital-literacy": "💻",
  "physical-skills-sport": "⚽",
  "health-safety-first-aid": "🩹",
  music: "🎵",
  "visual-arts": "🎨",
  "dance-drama-performance": "🎭",
  "practical-life": "🧺",
  "outdoors-nature": "🌲",
  "social-emotional": "💛",
  "learning-how-to-learn": "🧠",
  "second-language": "🗣️",
  "games-logic-strategy": "♟️",
  "general-knowledge": "💡",
};

/** Subjects a child can play. Opening another one means adding its map, islands and creatures here. */
const OPEN: Record<string, Omit<Sea, "id" | "icon">> = {
  mathematics: {
    path: "/mathematics",
    name: MATH_SEA_NAME,
    creatures: MATH_CREATURES,
    island: (id) => {
      const world = atlasWorld(id);
      return world === undefined ? null : { name: world.name, path: `/mathematics/${world.slug}` };
    },
  },
};
const IN_THE_MIST: Pick<Sea, "path" | "creatures" | "island"> = { path: null, creatures: [], island: () => null };

export const SEAS: readonly Sea[] = skillsFrameworkDomains.map(({ domainKey }) => ({
  id: domainKey,
  icon: SEA_ICONS[domainKey] ?? "📖",
  ...(OPEN[domainKey] ?? { ...IN_THE_MIST, name: { en: subjectLabelFor(domainKey, "en"), fr: subjectLabelFor(domainKey, "fr") } }),
}));
