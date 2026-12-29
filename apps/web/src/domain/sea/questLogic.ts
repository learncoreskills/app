import type { SkillsFrameworkTier } from "../curriculum/skillsFrameworkSkills.js";
import type { Atlas, AtlasCountry } from "../../report/atlasModel.js";
import type { Quest } from "../../storage/quest.js";
import { TRIES_BEFORE_MOVING_ON, huntStop, stopsAt } from "./friendQuest.js";
import { openStops } from "./topicPath.js";

export { stopsAt } from "./friendQuest.js";

/** Pure quest rules: what to offer next (spec 097). */

/** Where the boat waits on a path: the first stop never played, else the first not mastered, else the first. */
export function recommendedStop(stops: readonly AtlasCountry[]): AtlasCountry | undefined {
  return stops.find((s) => s.stars === 0) ?? stops.find((s) => s.stars < 3) ?? stops[0];
}

export interface NextStep {
  world: string;
  stop: AtlasCountry;
}

/** The games of a grade tried three times in vain. */
export function stuckGames(tries: Quest["tries"], tier: SkillsFrameworkTier): Set<string> {
  const prefix = `${tier}/`;
  return new Set(Object.entries(tries).flatMap(([key, n]) => (n >= TRIES_BEFORE_MOVING_ON && key.startsWith(prefix) ? [key.slice(prefix.length)] : [])));
}

/**
 * The owl's suggestion from anywhere: finish the island where the boat is (new games first, then the missing
 * stars), then the islands after it. Null when every star is won.
 */
export function nextStep(atlas: Atlas, quest: Pick<Quest, "boat" | "tries">, tier: SkillsFrameworkTier): NextStep | null {
  const at = Math.max(0, atlas.worlds.findIndex((w) => w.id === quest.boat));
  const stuck = stuckGames(quest.tries, tier);
  for (const world of [...atlas.worlds.slice(at), ...atlas.worlds.slice(0, at)]) {
    const stops = stopsAt(atlas, world.id, tier);
    const stop = openStops(stops).find((s) => s.stars === 0) ?? huntStop(stops, stuck);
    if (stop !== undefined) return { world: world.id, stop };
  }
  return null;
}

/** After a round: the next new game of the island, else its next star, else on to another island. */
export function stepAfterRound(
  atlas: Atlas,
  quest: Pick<Quest, "tries">,
  here: { world: string; tier: SkillsFrameworkTier; key: string },
): NextStep | null {
  const stops = stopsAt(atlas, here.world, here.tier);
  const at = stops.findIndex((s) => s.key === here.key);
  // Only games out of the mist (097 ISL-6).
  const open = new Set(openStops(stops).map((s) => s.key));
  const ahead = [...stops.slice(at + 1), ...stops.slice(0, Math.max(0, at))];
  const stop = ahead.find((s) => open.has(s.key) && s.stars === 0) ?? huntStop(stops, stuckGames(quest.tries, here.tier), here.key);
  if (stop !== undefined) return { world: here.world, stop };
  const elsewhere = nextStep(atlas, { boat: here.world, tries: quest.tries }, here.tier);
  return elsewhere?.stop.key === here.key ? null : elsewhere;
}
