import type { Language } from "@learncoreskills/preferences";

import type { AtlasTier } from "./atlasContinents.js";

type Localized = Record<Language, string>;

/**
 * Every activity is a fictive country. Its name is one stem from its world's list and one ending from
 * its land's list, so the world and the land both show in the name ("Tally Republic" is a Numeria
 * country in the Kindergarten land). Stems are unique across worlds and endings across lands, so a
 * name never repeats in the whole atlas.
 */
export const WORLD_COUNTRY_STEMS: Record<string, Localized[]> = {
  ns: [
    { en: "Tally", fr: "Tally" }, { en: "Counta", fr: "Counta" }, { en: "Digit", fr: "Digit" }, { en: "Tenner", fr: "Tenner" },
    { en: "Centor", fr: "Centor" }, { en: "Zeroth", fr: "Zeroth" }, { en: "Abacus", fr: "Abacus" }, { en: "Integra", fr: "Integra" },
    { en: "Ordin", fr: "Ordin" }, { en: "Quanta", fr: "Quanta" }, { en: "Dozen", fr: "Dozen" }, { en: "Totalis", fr: "Totalis" },
  ],
  pv: [
    { en: "Brick", fr: "Brick" }, { en: "Tower", fr: "Tower" }, { en: "Block", fr: "Block" }, { en: "Stack", fr: "Stack" },
    { en: "Column", fr: "Column" }, { en: "Girder", fr: "Girder" }, { en: "Bunker", fr: "Bunker" }, { en: "Mason", fr: "Mason" },
    { en: "Steeple", fr: "Steeple" }, { en: "Cornice", fr: "Cornice" }, { en: "Keystone", fr: "Keystone" }, { en: "Plinth", fr: "Plinth" },
  ],
  op: [
    { en: "Plus", fr: "Plus" }, { en: "Minus", fr: "Minus" }, { en: "Summa", fr: "Summa" }, { en: "Product", fr: "Product" },
    { en: "Ferry", fr: "Ferry" }, { en: "Harbour", fr: "Harbour" }, { en: "Lagoon", fr: "Lagoon" }, { en: "Sail", fr: "Sail" },
    { en: "Anchor", fr: "Anchor" }, { en: "Tide", fr: "Tide" }, { en: "Coral", fr: "Coral" }, { en: "Reef", fr: "Reef" },
  ],
  fl: [
    { en: "Turbo", fr: "Turbo" }, { en: "Rocket", fr: "Rocket" }, { en: "Speedway", fr: "Speedway" }, { en: "Dash", fr: "Dash" },
    { en: "Sprint", fr: "Sprint" }, { en: "Flash", fr: "Flash" }, { en: "Laps", fr: "Laps" }, { en: "Gearbox", fr: "Gearbox" },
    { en: "Racer", fr: "Racer" }, { en: "Pitstop", fr: "Pitstop" }, { en: "Streak", fr: "Streak" }, { en: "Nitro", fr: "Nitro" },
  ],
  nt: [
    { en: "Crystal", fr: "Crystal" }, { en: "Prime", fr: "Prime" }, { en: "Gem", fr: "Gem" }, { en: "Cavern", fr: "Cavern" },
    { en: "Geode", fr: "Geode" }, { en: "Quartz", fr: "Quartz" }, { en: "Shard", fr: "Shard" }, { en: "Lattice", fr: "Lattice" },
    { en: "Ore", fr: "Ore" }, { en: "Mine", fr: "Mine" }, { en: "Fossil", fr: "Fossil" }, { en: "Opal", fr: "Opal" },
  ],
  fr: [
    { en: "Crumb", fr: "Crumb" }, { en: "Slice", fr: "Slice" }, { en: "Pie", fr: "Pie" }, { en: "Crust", fr: "Crust" },
    { en: "Cream", fr: "Cream" }, { en: "Bun", fr: "Bun" }, { en: "Wafer", fr: "Wafer" }, { en: "Honey", fr: "Honey" },
    { en: "Dough", fr: "Dough" }, { en: "Cookie", fr: "Cookie" }, { en: "Sprinkle", fr: "Sprinkle" }, { en: "Pastry", fr: "Pastry" },
  ],
  rp: [
    { en: "Market", fr: "Market" }, { en: "Recipe", fr: "Recipe" }, { en: "Scale", fr: "Scale" }, { en: "Ratio", fr: "Ratio" },
    { en: "Spice", fr: "Spice" }, { en: "Price", fr: "Price" }, { en: "Dose", fr: "Dose" }, { en: "Mixer", fr: "Mixer" },
    { en: "Bazaar", fr: "Bazaar" }, { en: "Quota", fr: "Quota" }, { en: "Pinch", fr: "Pinch" }, { en: "Dye", fr: "Dye" },
  ],
  alg: [
    { en: "Melody", fr: "Melody" }, { en: "Rhythm", fr: "Rhythm" }, { en: "Motif", fr: "Motif" }, { en: "Cog", fr: "Cog" },
    { en: "Loom", fr: "Loom" }, { en: "Chord", fr: "Chord" }, { en: "Echo", fr: "Echo" }, { en: "Beat", fr: "Beat" },
    { en: "Spiral", fr: "Spiral" }, { en: "Mosaic", fr: "Mosaic" }, { en: "Cycle", fr: "Cycle" }, { en: "Harp", fr: "Harp" },
  ],
  mea: [
    { en: "Ruler", fr: "Ruler" }, { en: "Gauge", fr: "Gauge" }, { en: "Litre", fr: "Litre" }, { en: "Gram", fr: "Gram" },
    { en: "Metre", fr: "Metre" }, { en: "Jug", fr: "Jug" }, { en: "Tape", fr: "Tape" }, { en: "Inch", fr: "Inch" },
    { en: "Pint", fr: "Pint" }, { en: "Vessel", fr: "Vessel" }, { en: "Dock", fr: "Dock" }, { en: "Crane", fr: "Crane" },
  ],
  tim: [
    { en: "Clock", fr: "Clock" }, { en: "Sundial", fr: "Sundial" }, { en: "Hour", fr: "Hour" }, { en: "Minute", fr: "Minute" },
    { en: "Dawn", fr: "Dawn" }, { en: "Dusk", fr: "Dusk" }, { en: "Almanac", fr: "Almanac" }, { en: "Hourglass", fr: "Hourglass" },
    { en: "Chime", fr: "Chime" }, { en: "Season", fr: "Season" }, { en: "Noon", fr: "Noon" }, { en: "Moment", fr: "Moment" },
  ],
  mon: [
    { en: "Coin", fr: "Coin" }, { en: "Penny", fr: "Penny" }, { en: "Note", fr: "Note" }, { en: "Wallet", fr: "Wallet" },
    { en: "Till", fr: "Till" }, { en: "Purse", fr: "Purse" }, { en: "Treasure", fr: "Treasure" }, { en: "Change", fr: "Change" },
    { en: "Bargain", fr: "Bargain" }, { en: "Shop", fr: "Shop" }, { en: "Tip", fr: "Tip" }, { en: "Bank", fr: "Bank" },
  ],
  geo: [
    { en: "Triangle", fr: "Triangle" }, { en: "Cube", fr: "Cube" }, { en: "Square", fr: "Square" }, { en: "Prism", fr: "Prism" },
    { en: "Angle", fr: "Angle" }, { en: "Circle", fr: "Circle" }, { en: "Mirror", fr: "Mirror" }, { en: "Polygon", fr: "Polygon" },
    { en: "Corner", fr: "Corner" }, { en: "Sphere", fr: "Sphere" }, { en: "Vertex", fr: "Vertex" }, { en: "Facet", fr: "Facet" },
  ],
  pos: [
    { en: "Map", fr: "Map" }, { en: "Route", fr: "Route" }, { en: "Lighthouse", fr: "Lighthouse" }, { en: "Beacon", fr: "Beacon" },
    { en: "Trail", fr: "Trail" }, { en: "Path", fr: "Path" }, { en: "Landmark", fr: "Landmark" }, { en: "Grid", fr: "Grid" },
    { en: "Turn", fr: "Turn" }, { en: "Robot", fr: "Robot" }, { en: "Pilot", fr: "Pilot" }, { en: "Coordinate", fr: "Coordinate" },
  ],
  dat: [
    { en: "Survey", fr: "Survey" }, { en: "Census", fr: "Census" }, { en: "Chart", fr: "Chart" }, { en: "Histogram", fr: "Histogram" },
    { en: "Plot", fr: "Plot" }, { en: "Scatter", fr: "Scatter" }, { en: "Average", fr: "Average" }, { en: "Spread", fr: "Spread" },
    { en: "Tabular", fr: "Tabular" }, { en: "Ballot", fr: "Ballot" }, { en: "Record", fr: "Record" }, { en: "Archive", fr: "Archive" },
  ],
  prb: [
    { en: "Dice", fr: "Dice" }, { en: "Spinner", fr: "Spinner" }, { en: "Lottery", fr: "Lottery" }, { en: "Lucky", fr: "Lucky" },
    { en: "Odds", fr: "Odds" }, { en: "Gamble", fr: "Gamble" }, { en: "Jackpot", fr: "Jackpot" }, { en: "Raffle", fr: "Raffle" },
    { en: "Fortune", fr: "Fortune" }, { en: "Wheel", fr: "Wheel" }, { en: "Fairground", fr: "Fairground" }, { en: "Clover", fr: "Clover" },
  ],
  psr: [
    { en: "Clue", fr: "Clue" }, { en: "Riddle", fr: "Riddle" }, { en: "Puzzle", fr: "Puzzle" }, { en: "Mystery", fr: "Mystery" },
    { en: "Detective", fr: "Detective" }, { en: "Witness", fr: "Witness" }, { en: "Logic", fr: "Logic" }, { en: "Story", fr: "Story" },
    { en: "Suspect", fr: "Suspect" }, { en: "Alibi", fr: "Alibi" }, { en: "Lantern", fr: "Lantern" }, { en: "Cipher", fr: "Cipher" },
  ],
};

/** One ending per land, four per land: the four activities of one row of a land never share an ending. */
export const LAND_COUNTRY_ENDINGS: Record<AtlasTier, Localized[]> = {
  K: [{ en: "Republic", fr: "Republic" }, { en: "Commonwealth", fr: "Commonwealth" }, { en: "Union", fr: "Union" }, { en: "Sultanate", fr: "Sultanate" }],
  G1: [{ en: "Kingdom", fr: "Kingdom" }, { en: "Crown", fr: "Crown" }, { en: "Monarchy", fr: "Monarchy" }, { en: "Domain", fr: "Domain" }],
  G2: [{ en: "Duchy", fr: "Duchy" }, { en: "Marches", fr: "Marches" }, { en: "Margravate", fr: "Margravate" }, { en: "County", fr: "County" }],
  G3: [{ en: "Emirate", fr: "Emirate" }, { en: "Caliphate", fr: "Caliphate" }, { en: "Khanate", fr: "Khanate" }, { en: "Principality", fr: "Principality" }],
  G4: [{ en: "Empire", fr: "Empire" }, { en: "Dominion", fr: "Dominion" }, { en: "Federation", fr: "Federation" }, { en: "Confederacy", fr: "Confederacy" }],
  G5: [{ en: "Grand Duchy", fr: "Grand Duchy" }, { en: "Archipelago", fr: "Archipelago" }, { en: "Protectorate", fr: "Protectorate" }, { en: "League", fr: "League" }],
  G6: [{ en: "Dynasty", fr: "Dynasty" }, { en: "Hegemony", fr: "Hegemony" }, { en: "Syndicate", fr: "Syndicate" }, { en: "Council", fr: "Council" }],
};

/**
 * The fictive country of the `index`-th activity (in syllabus order) of a land. Walks the stems in
 * steps of four endings, so neighbouring countries differ in both parts. Past 48 countries in one land
 * the caller adds a number to keep names unique.
 */
export function countryName(worldId: string, tier: AtlasTier, index: number): string {
  const stems = WORLD_COUNTRY_STEMS[worldId] ?? WORLD_COUNTRY_STEMS.ns!;
  const endings = LAND_COUNTRY_ENDINGS[tier];
  const stem = stems[Math.floor(index / endings.length) % stems.length]!;
  const ending = endings[index % endings.length]!;
  return `${stem.en} ${ending.en}`;
}
