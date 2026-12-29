/**
 * Art keys (051 R4): language-neutral strings naming one drawing, `family:name[:modifier...]`.
 *
 *   shape:<circle|oval|square|rect|triangle|diamond|pentagon|hexagon|star>[:wide|:tall|:near][:r<deg>]
 *   solid:<sphere|cube|cone|cylinder|pyramid|cuboid>
 *   vessel:<tall|short|wide|narrow>[:f<0-100>]      (f = how full, percent)
 *   balance:<level|left|right>                       (the heavier side dips)
 *   char:<bear|rabbit|cat|dog|robot>
 *   thing:<feather|mouse|apple|cat|bike|car|elephant|ship|balloon|rock|blink|clap|wash|brush|snack|story|bath|walk|film|school|sleep>   (an everyday object, drawn as its emoji)
 *   bar:<pencil|ribbon|snake|tower>:<2-9>[:o<0-3>]   (length in units; o = start offset in units; tower is vertical)
 *
 * Modifiers: `wide`/`tall` stretch; `near` is a near-miss variant (a shape that almost, but not quite,
 * is the named one); `r<deg>` rotates (e.g. `shape:triangle:r180`).
 */
export const SHAPE_NAMES = ["circle", "oval", "square", "rect", "triangle", "diamond", "pentagon", "hexagon", "star"] as const;
export const SOLID_NAMES = ["sphere", "cube", "cone", "cylinder", "pyramid", "cuboid"] as const;
export const VESSEL_NAMES = ["tall", "short", "wide", "narrow"] as const;
export const BALANCE_NAMES = ["level", "left", "right"] as const;
export const CHAR_NAMES = ["bear", "rabbit", "cat", "dog", "robot"] as const;
export const THING_NAMES = ["feather", "mouse", "apple", "cat", "bike", "car", "elephant", "ship", "balloon", "rock", "blink", "clap", "wash", "brush", "snack", "story", "bath", "walk", "film", "school", "sleep"] as const;
export const BAR_NAMES = ["pencil", "ribbon", "snake", "tower"] as const;

export type ShapeName = (typeof SHAPE_NAMES)[number];
export type SolidName = (typeof SOLID_NAMES)[number];
export type VesselName = (typeof VESSEL_NAMES)[number];
export type BalanceName = (typeof BALANCE_NAMES)[number];
export type CharName = (typeof CHAR_NAMES)[number];
export type ThingName = (typeof THING_NAMES)[number];
export type BarName = (typeof BAR_NAMES)[number];

export type ParsedArt =
  | { family: "shape"; name: ShapeName; stretch?: "wide" | "tall"; near: boolean; rotation: number }
  | { family: "solid"; name: SolidName }
  | { family: "vessel"; name: VesselName; fill: number }
  | { family: "balance"; name: BalanceName }
  | { family: "char"; name: CharName }
  | { family: "thing"; name: ThingName }
  | { family: "bar"; name: BarName; length: number; offset: number };

const has = (list: readonly string[], v: string | undefined): v is string => v !== undefined && list.includes(v);

/** Parses an art key; null for an unknown key (callers render nothing rather than crash). */
export function parseArtKey(key: string): ParsedArt | null {
  const [family, name, ...mods] = key.split(":");
  if (family === "shape" && has(SHAPE_NAMES, name)) {
    let stretch: "wide" | "tall" | undefined;
    let near = false;
    let rotation = 0;
    for (const m of mods) {
      if (m === "wide" || m === "tall") stretch = m;
      else if (m === "near") near = true;
      else if (/^r-?\d+$/.test(m)) rotation = Number(m.slice(1));
      else return null;
    }
    return { family, name: name as ShapeName, ...(stretch && { stretch }), near, rotation };
  }
  if (family === "solid" && has(SOLID_NAMES, name)) return { family, name: name as SolidName };
  if (family === "vessel" && has(VESSEL_NAMES, name)) {
    const f = mods.find((m) => /^f\d+$/.test(m));
    return { family, name: name as VesselName, fill: f ? Math.min(100, Number(f.slice(1))) : 0 };
  }
  if (family === "balance" && has(BALANCE_NAMES, name)) return { family, name: name as BalanceName };
  if (family === "char" && has(CHAR_NAMES, name)) return { family, name: name as CharName };
  if (family === "thing" && has(THING_NAMES, name) && mods.length === 0) return { family, name: name as ThingName };
  if (family === "bar" && has(BAR_NAMES, name)) {
    const length = Number(mods[0]);
    const o = mods[1] === undefined ? 0 : /^o[0-3]$/.test(mods[1]) ? Number(mods[1].slice(1)) : -1;
    if (!Number.isInteger(length) || length < 2 || length > 9 || o < 0 || length + o > 11) return null;
    return { family, name: name as BarName, length, offset: o };
  }
  return null;
}

/** i18n key (in `strings.ts`, namespace `art.*`) of the accessible name for an art key. Orientation,
 *  stretch, fill level and rotation are not named: only what a child must identify. */
export function artLabelKey(key: string): string | null {
  const p = parseArtKey(key);
  if (!p) return null;
  if (p.family === "shape") return `art.shape.${p.name}${p.near ? ".near" : ""}`;
  return `art.${p.family}.${p.name}`;
}
