import { atlasWorldBySlug } from "../atlas/atlasContent.js";

/** First segment of the collection (`/collection`, `/collection/zwip`, `/collection/captain`), shared by every sea (spec 096). */
export const COLLECTION_SEGMENT = "collection";

/** Screens that were under `/mathematics` in 095 and now live in the collection: those addresses redirect. */
export const MOVED_SEA_SCREENS: ReadonlySet<string> = new Set(["crew", "captain"]);

/** Whether the segment after `/mathematics` (or its absence: the map) belongs to the Math Sea (spec 095). */
export const isSeaSegment = (segment: string | undefined): boolean =>
  segment === undefined || MOVED_SEA_SCREENS.has(segment) || atlasWorldBySlug(segment) !== undefined;

/** Whether a path (its first two segments, without the language) is a child's screen, whoever is playing. */
export const isChildScreen = (first: string | undefined, second: string | undefined): boolean =>
  first === COLLECTION_SEGMENT || (first === "mathematics" && isSeaSegment(second));
