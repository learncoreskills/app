export interface LocalizedText {
  en: string;
  fr: string;
}

/** One island (topic) of a subject's sea (spec 096). The subject describes it, the app draws it. */
export interface SeaIsland {
  /** Lower-case topic id, e.g. "ns". */
  id: string;
  /** Its part of the address, the same in both languages. */
  slug: string;
  name: LocalizedText;
  /** Small picture beside the name. */
  emblem: string;
  /** `#rrggbb`. */
  colour: string;
  /** Speed is the point here: the timer is always on. */
  speed?: boolean;
}

/** A subject as a sea of islands, with the creatures that live there and the stories that lead to them. */
export interface SubjectSea {
  /** The subject's part of the address and its published folder, e.g. "mathematics". */
  id: string;
  name: LocalizedText;
  /** In the suggested order. */
  islands: SeaIsland[];
  creatures: {
    id: string;
    power: string;
    home: string;
    /** The friend's name, the same in both languages. With `drawing`, the app needs to know nothing else about it. */
    name?: string;
    /** Young, middle and grown shapes, each a `data:image/svg+xml` picture in the box `-41 -61 82 66`, feet at 0,0. */
    drawing?: string[];
  }[];
  groups: { id: string; helpers: { world: string; islander: string }[]; keyWorld: string; creature: string }[];
}
