import type { Language } from "@learncoreskills/preferences";

type Localized = Record<Language, string>;

/** The seven grades, in the order a child climbs them (K first). */
export const ATLAS_TIERS = ["K", "G1", "G2", "G3", "G4", "G5", "G6"] as const;
export type AtlasTier = (typeof ATLAS_TIERS)[number];

export interface AtlasContinentInfo {
  name: Localized;
  emblem: string;
}

const c = (en: string, fr: string, emblem: string): AtlasContinentInfo => ({ name: { en, fr }, emblem });

/**
 * The continents of every world, K to G6. Each world names its places after its own theme, so a child
 * who knows Fractopia's "Slice Shore" never mistakes it for Chronia's "O'Clock Orchard".
 */
export const WORLD_CONTINENTS: Record<string, AtlasContinentInfo[]> = {
  ns: [
    c("Tally Creek", "Tally Creek", "🌱"), c("Tally Bridge", "Tally Bridge", "🌉"), c("Hundred Hills", "Hundred Hills", "⛰️"),
    c("Thousand Falls", "Thousand Falls", "💧"), c("Million Mesa", "Million Mesa", "🏜️"), c("Negative Narrows", "Negative Narrows", "🌊"), c("Infinity Isles", "Infinity Isles", "♾️"),
  ],
  pv: [
    c("Ones Alley", "Ones Alley", "🧱"), c("Tens Terrace", "Tens Terrace", "🏘️"), c("Hundreds Heights", "Hundreds Heights", "🏢"),
    c("Thousands Tower", "Thousands Tower", "🗼"), c("Million Metropolis", "Million Metropolis", "🏙️"), c("Decimal District", "Decimal District", "🚏"), c("Power Plaza", "Power Plaza", "⚡"),
  ],
  op: [
    c("Plus Pier", "Plus Pier", "⛵"), c("Minus Marina", "Minus Marina", "🛶"), c("Carry Cove", "Carry Cove", "🐚"),
    c("Times Tide", "Times Tide", "🌊"), c("Division Dunes", "Division Dunes", "🏝️"), c("Long Lagoon", "Long Lagoon", "🐙"), c("Order Isles", "Order Isles", "🧭"),
  ],
  fl: [
    c("Starting Grid", "Starting Grid", "🏁"), c("Bond Boulevard", "Bond Boulevard", "🤝"), c("Speedway Springs", "Speedway Springs", "💨"),
    c("Turbo Track", "Turbo Track", "🚀"), c("Mental Motorway", "Mental Motorway", "🧠"), c("Estimate Expressway", "Estimate Expressway", "🎯"), c("Finish Flats", "Finish Flats", "🏆"),
  ],
  nt: [
    c("Pebble Pit", "Pebble Pit", "🪨"), c("Odd Grotto", "Odd Grotto", "🕳️"), c("Skip Caves", "Skip Caves", "🦇"),
    c("Multiple Mines", "Multiple Mines", "⛏️"), c("Factor Falls", "Factor Falls", "💎"), c("Prime Peaks", "Prime Peaks", "🔮"), c("Power Depths", "Power Depths", "🌋"),
  ],
  fr: [
    c("Crumb Meadow", "Crumb Meadow", "🍪"), c("Slice Shore", "Slice Shore", "🍕"), c("Pie Pastures", "Pie Pastures", "🥧"),
    c("Cupcake Canyon", "Cupcake Canyon", "🧁"), c("Wafer Highlands", "Wafer Highlands", "🧇"), c("Frosting Peaks", "Frosting Peaks", "🍰"), c("Sugar Summit", "Sugar Summit", "🍭"),
  ],
  rp: [
    c("Tasting Tent", "Tasting Tent", "🥄"), c("Mix Market", "Mix Market", "🥣"), c("Scale Stalls", "Scale Stalls", "⚖️"),
    c("Decimal Delta", "Decimal Delta", "🧪"), c("Percent Port", "Percent Port", "🏷️"), c("Ratio Rapids", "Ratio Rapids", "🛶"), c("Rate Ridge", "Rate Ridge", "📈"),
  ],
  alg: [
    c("Bead Beach", "Bead Beach", "📿"), c("Rhythm Reef", "Rhythm Reef", "🥁"), c("Pattern Prairie", "Pattern Prairie", "🌼"),
    c("Gear Glen", "Gear Glen", "⚙️"), c("Function Forge", "Function Forge", "🔨"), c("Equation Estuary", "Equation Estuary", "⚖️"), c("Variable Vista", "Variable Vista", "🔭"),
  ],
  mea: [
    c("Big Bay", "Big Bay", "🐘"), c("Ruler Reef", "Ruler Reef", "📏"), c("Centimetre Cove", "Centimetre Cove", "📐"),
    c("Litre Lagoon", "Litre Lagoon", "🧴"), c("Gram Gulf", "Gram Gulf", "⚖️"), c("Volume Verge", "Volume Verge", "🧊"), c("Conversion Cliffs", "Conversion Cliffs", "🔁"),
  ],
  tim: [
    c("Day Dunes", "Day Dunes", "🌙"), c("O'Clock Orchard", "O'Clock Orchard", "🕐"), c("Quarter Quarry", "Quarter Quarry", "🕒"),
    c("Calendar Canyon", "Calendar Canyon", "📅"), c("Elapsed Estuary", "Elapsed Estuary", "⌛"), c("Timetable Tundra", "Timetable Tundra", "🚉"), c("Zone Terraces", "Zone Terraces", "🌍"),
  ],
  mon: [
    c("Penny Pond", "Penny Pond", "🪙"), c("Coin Cove", "Coin Cove", "💰"), c("Note Nook", "Note Nook", "💵"),
    c("Change Chasm", "Change Chasm", "🛒"), c("Budget Bazaar", "Budget Bazaar", "🏪"), c("Discount District", "Discount District", "🏷️"), c("Profit Peak", "Profit Peak", "📊"),
  ],
  geo: [
    c("Shape Shore", "Shape Shore", "🔷"), c("Corner Cliffs", "Corner Cliffs", "📐"), c("Polygon Plains", "Polygon Plains", "⬡"),
    c("Symmetry Springs", "Symmetry Springs", "🪞"), c("Angle Alps", "Angle Alps", "🗻"), c("Solid Summit", "Solid Summit", "🧊"), c("Proof Peaks", "Proof Peaks", "🔺"),
  ],
  pos: [
    c("Left Lane", "Left Lane", "↔️"), c("Landmark Lookout", "Landmark Lookout", "🗼"), c("Grid Grove", "Grid Grove", "🌳"),
    c("Compass Cove", "Compass Cove", "🧭"), c("Turn Trail", "Turn Trail", "🔄"), c("Coordinate Canyon", "Coordinate Canyon", "📍"), c("Transform Terrace", "Transform Terrace", "🪄"),
  ],
  dat: [
    c("Sorting Square", "Sorting Square", "🧺"), c("Tally Town", "Tally Town", "✏️"), c("Pictogram Port", "Pictogram Port", "🖼️"),
    c("Bar Bluff", "Bar Bluff", "📊"), c("Graph Lane", "Graph Lane", "📈"), c("Average Alley", "Average Alley", "⚖️"), c("Spread Summit", "Spread Summit", "🔍"),
  ],
  prb: [
    c("Lucky Lawn", "Lucky Lawn", "🍀"), c("Spinner Square", "Spinner Square", "🎡"), c("Dice Docks", "Dice Docks", "🎲"),
    c("Marble Maze", "Marble Maze", "🔮"), c("Fair Fairway", "Fair Fairway", "🎪"), c("Odds Orchard", "Odds Orchard", "🃏"), c("Outcome Observatory", "Outcome Observatory", "🔭"),
  ],
  psr: [
    c("Clue Corner", "Clue Corner", "🔎"), c("Story Street", "Story Street", "📖"), c("Mystery Mews", "Mystery Mews", "🕯️"),
    c("Riddle Row", "Riddle Row", "🧩"), c("Detective Drive", "Detective Drive", "🕵️"), c("Logic Lane", "Logic Lane", "🧠"), c("Case Court", "Case Court", "🗝️"),
  ],
};

/** The continent of `tier` in a world; a neutral fallback keeps an unknown world from crashing the page. */
export function continentOf(worldId: string, tier: string): AtlasContinentInfo {
  const index = ATLAS_TIERS.indexOf(tier as AtlasTier);
  return WORLD_CONTINENTS[worldId]?.[index] ?? { name: { en: tier, fr: tier }, emblem: "🏝️" };
}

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
