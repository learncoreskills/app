import { openSea, worldBySlug, type OpenSea } from "./seaWorlds.js";

/** First segment of the collection (`/collection`, `/collection/zwip`, `/collection/captain`), shared by every sea (spec 096). */
export const COLLECTION_SEGMENT = "collection";

/** Screens that were under `/mathematics` in 095 and now live in the collection: those addresses redirect. */
export const MOVED_SEA_SCREENS: ReadonlySet<string> = new Set(["crew", "captain"]);

/** Whether the segment after a sea's address (or its absence: the map) belongs to the child's game (spec 095). */
export const isSeaSegment = (sea: OpenSea, segment: string | undefined): boolean =>
  segment === undefined || MOVED_SEA_SCREENS.has(segment) || worldBySlug(sea, segment) !== undefined;

/** Whether a path (its first two segments, without the language) is a child's screen, whoever is playing. */
export function isChildScreen(first: string | undefined, second: string | undefined): boolean {
  const sea = openSea(first);
  return first === COLLECTION_SEGMENT || (sea !== undefined && isSeaSegment(sea, second));
}
