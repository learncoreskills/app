import { atlasWorldBySlug } from "../atlas/atlasContent.js";

/** Screens of the sea next to the islands: `/mathematics/crew`, `/mathematics/captain`. */
export const SEA_SCREENS: ReadonlySet<string> = new Set(["crew", "captain"]);

/** Whether the segment after `/mathematics` (or its absence: the map) belongs to the Math Sea (spec 095). */
export const isSeaSegment = (segment: string | undefined): boolean =>
  segment === undefined || SEA_SCREENS.has(segment) || atlasWorldBySlug(segment) !== undefined;
