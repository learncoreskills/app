/**
 * The island path, one topic at a time (spec 097 ISL). A topic is one skill heading; the next one opens when every
 * game of the current one has a star. Pure.
 */
import type { AtlasCountry } from "../../report/atlasModel.js";

export interface Topic {
  title: string;
  stops: AtlasCountry[];
}

/** The stops under their headings, in teaching order. */
export function topicsOf(stops: readonly AtlasCountry[]): Topic[] {
  const topics: Topic[] = [];
  for (const stop of stops) {
    let topic = topics.find((t) => t.title === stop.skillTitle);
    if (topic === undefined) topics.push((topic = { title: stop.skillTitle, stops: [] }));
    topic.stops.push(stop);
  }
  return topics;
}

/** The first topic with a game that has no star; -1 when every game has one. */
export function currentTopic(topics: readonly Topic[]): number {
  return topics.findIndex((t) => t.stops.some((s) => s.stars === 0));
}

/**
 * The games a child can see and play from the path: every topic up to the current one, and any game that already
 * has a star, so saved progress never disappears.
 */
export function openStops(stops: readonly AtlasCountry[]): AtlasCountry[] {
  const topics = topicsOf(stops);
  const current = currentTopic(topics);
  if (current === -1) return [...stops];
  return topics.flatMap((t, i) => (i <= current ? t.stops : t.stops.filter((s) => s.stars > 0)));
}
