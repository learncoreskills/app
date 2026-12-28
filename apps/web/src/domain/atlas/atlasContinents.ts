import type { Language } from "@learncoreskills/preferences";

type Localized = Record<Language, string>;

/** The seven grades, in the order a child climbs them (K first). */
export const ATLAS_TIERS = ["K", "G1", "G2", "G3", "G4", "G5", "G6"] as const;
export type AtlasTier = (typeof ATLAS_TIERS)[number];

export const GRADE_NAME: Record<AtlasTier, Localized> = {
  K: { en: "Kindergarten", fr: "Maternelle" },
  G1: { en: "Grade 1", fr: "1re année" },
  G2: { en: "Grade 2", fr: "2e année" },
  G3: { en: "Grade 3", fr: "3e année" },
  G4: { en: "Grade 4", fr: "4e année" },
  G5: { en: "Grade 5", fr: "5e année" },
  G6: { en: "Grade 6", fr: "6e année" },
};

/** `"g1"` -> `"G1"`; undefined for anything that is not a grade segment. */
export function tierFromSegment(segment: string | undefined): AtlasTier | undefined {
  const upper = segment?.toUpperCase();
  return ATLAS_TIERS.find((t) => t === upper);
}
