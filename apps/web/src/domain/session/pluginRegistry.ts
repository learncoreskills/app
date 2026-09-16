import type { Plugin, PluginRegistry } from "@learncoreskills/plugin-engine";

import { getLoadedSubjectModule } from "./subjectLoader.js";

/** The only subject this feature introduces (FR-013). */
const MATH_SUBJECT_ID = "math";

/**
 * A live view over the currently-loaded mathematics subject's own plugins
 * (Constitution Principle V: createRegistry/validatePluginRegistry already ran once, inside the
 * subject's own register() — this is just a read-through lookup, not a second validation pass).
 * Empty (getPlugin always undefined, all() always []) until the subject finishes loading
 * (subjectLoader.ts) — every caller here (practiceSession.ts) only runs once a session is already
 * in progress, which is only reachable after mathematics is `ready`.
 */
export const pluginRegistry: PluginRegistry = {
  getPlugin(id: string): Plugin | undefined {
    const mod = getLoadedSubjectModule(MATH_SUBJECT_ID);
    return mod?.plugins.find((p) => p.id === id);
  },
  getPluginsForCompetency(competencyId: string): Plugin[] {
    const mod = getLoadedSubjectModule(MATH_SUBJECT_ID);
    return mod?.plugins.filter((p) => p.competencyIds.includes(competencyId)) ?? [];
  },
  all(): Plugin[] {
    const mod = getLoadedSubjectModule(MATH_SUBJECT_ID);
    return mod?.plugins ?? [];
  },
};
