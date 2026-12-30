/** The child's own character, stored as one index per layer. No choice asks "boy or girl?". */
export interface Captain {
  size: number;
  skin: number;
  hair: number;
  hairColour: number;
  clothes: number;
  glasses: number;
  eyes: number;
  mouth: number;
}

export const SKINS = ["#ffdcc2", "#f0bd94", "#cf9264", "#9c623e", "#6b4129"] as const;
export const HAIR_COLOURS = ["#2b2230", "#7a4527", "#d98b45", "#b4442f", "#8d6bd1"] as const;
export const CLOTHES = ["#e0503f", "#2f7fc4", "#3f9a50", "#8a5fc9", "#ef7fa9", "#12304a"] as const;

export const EYE_COLOURS = ["#7a4a26", "#2f7fc4", "#2f9a5a", "#8a5fc9", "#d9771e"] as const;

/** How many choices each layer has. */
export const CAPTAIN_LAYERS: Record<keyof Captain, number> = {
  size: 3,
  skin: SKINS.length,
  hair: 8,
  hairColour: HAIR_COLOURS.length,
  clothes: CLOTHES.length,
  glasses: 2,
  eyes: EYE_COLOURS.length,
  mouth: 3,
};

/** A hairstyle that was withdrawn: its number stays unused, so saved captains keep their other styles. */
export const RETIRED_HAIR = 4;

export const DEFAULT_CAPTAIN: Captain = { size: 1, skin: 2, hair: 2, hairColour: 0, clothes: 0, glasses: 0, eyes: 0, mouth: 0 };

/** A captain from untrusted data: any layer that is not a known choice falls back to the default look. */
export function sanitizeCaptain(raw: unknown): Captain | null {
  if (typeof raw !== "object" || raw === null) return null;
  const source = raw as Record<string, unknown>;
  const out = { ...DEFAULT_CAPTAIN };
  for (const layer of Object.keys(CAPTAIN_LAYERS) as (keyof Captain)[]) {
    const value = source[layer];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < CAPTAIN_LAYERS[layer]) out[layer] = value;
  }
  if (out.hair === RETIRED_HAIR) out.hair = 1;
  return out;
}
