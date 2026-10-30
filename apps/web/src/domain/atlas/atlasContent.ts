import type { Language } from "@learncoreskills/preferences";

type Localized = Record<Language, string>;

/** Background pattern drawn behind a world's page; each world uses a different one (AtlasPage.css). */
export type AtlasPattern = "stars" | "waves" | "grid" | "dots" | "stripes" | "clouds" | "zigzag" | "bubbles";

/** Visual identity of one world (= one Mathematics topic). */
export interface AtlasWorld {
  /** Topic id (`"ns"`, `"fr"`...). */
  id: string;
  /** Readable URL segment of `/atlas/:world`, the same in both languages (`"fractions"`). */
  slug: string;
  name: Localized;
  /** One kid-friendly line about what the world feels like. */
  tagline: Localized;
  emblem: string;
  /** The character who greets the child in this world. */
  mascot: string;
  /** Primary and soft colours of the world's theme. */
  c1: string;
  c2: string;
  pattern: AtlasPattern;
  /** Scenery sprinkled on the world page. */
  scenery: string[];
  /** Syllables that give a country in this world its name. */
  stems: string[];
}

export const ATLAS_WORLDS: AtlasWorld[] = [
  { id: "ns", slug: "number-sense", name: { en: "Numeria", fr: "Numéria" }, tagline: { en: "Rivers and bridges that are number lines", fr: "Des rivières et des ponts qui sont des droites numériques" }, emblem: "🔢", mascot: "🦉", c1: "#4f8cff", c2: "#cfe1ff", pattern: "stars", scenery: ["⭐", "🌉", "☁️", "🌙"], stems: ["Num", "Ordin", "Tally", "Zer", "Digit", "Cardi", "Quant", "Count"] },
  { id: "pv", slug: "place-value", name: { en: "Blockopolis", fr: "Blocopolis" }, tagline: { en: "A city built from ones, tens and hundreds", fr: "Une ville bâtie avec des unités, des dizaines et des centaines" }, emblem: "🧱", mascot: "🐻", c1: "#e08a00", c2: "#ffe6b3", pattern: "grid", scenery: ["🏗️", "🧱", "🏙️", "🚧"], stems: ["Unit", "Ten", "Hundr", "Thous", "Dig", "Stack", "Brick", "Colum"] },
  { id: "op", slug: "operations", name: { en: "Operon Isles", fr: "Îles Opéron" }, tagline: { en: "Islands joined by plus, minus, times and share ferries", fr: "Des îles reliées par les bacs plus, moins, fois et partage" }, emblem: "➕", mascot: "🐙", c1: "#e5484d", c2: "#ffd4d6", pattern: "waves", scenery: ["⛵", "🏝️", "🐚", "🌊"], stems: ["Sum", "Diffe", "Prod", "Quoti", "Carry", "Regrou", "Plus", "Tota"] },
  { id: "fl", slug: "mental-fluency", name: { en: "Zoomia", fr: "Zoomia" }, tagline: { en: "A racing world of speed and streaks", fr: "Un monde de courses, de vitesse et de séries" }, emblem: "⚡", mascot: "🐆", c1: "#0aa5c0", c2: "#c4f1f9", pattern: "stripes", scenery: ["🏁", "⚡", "🚀", "💨"], stems: ["Zip", "Dash", "Blitz", "Swift", "Flash", "Turbo", "Quick", "Rapi"] },
  { id: "nt", slug: "number-theory", name: { en: "Primoria", fr: "Primoria" }, tagline: { en: "Crystal caves of primes, factors and multiples", fr: "Des grottes de cristal peuplées de nombres premiers, de facteurs et de multiples" }, emblem: "💎", mascot: "🦎", c1: "#7c5cff", c2: "#e1d9ff", pattern: "zigzag", scenery: ["💎", "🔮", "🕳️", "✨"], stems: ["Prim", "Facto", "Multi", "Crysta", "Sieve", "Squar", "Cubo", "Divis"] },
  { id: "fr", slug: "fractions", name: { en: "Fractopia", fr: "Fractopia" }, tagline: { en: "A bakery world where everything is shared in parts", fr: "Un monde de boulangerie où tout se partage en parts" }, emblem: "🍕", mascot: "🐰", c1: "#b8651f", c2: "#ffe3c2", pattern: "dots", scenery: ["🍕", "🥧", "🧁", "🍰"], stems: ["Halv", "Quart", "Thir", "Slice", "Denom", "Mixed", "Whol", "Crumb"] },
  { id: "rp", slug: "decimals-percent-ratio", name: { en: "Proportia", fr: "Proportia" }, tagline: { en: "Markets and recipes where everything scales", fr: "Des marchés et des recettes où tout change d'échelle" }, emblem: "🥣", mascot: "🦦", c1: "#0f9d8a", c2: "#c7f3ea", pattern: "bubbles", scenery: ["🥣", "🧪", "🏷️", "⚖️"], stems: ["Perc", "Ratio", "Dec", "Scal", "Mix", "Tent", "Sale", "Rate"] },
  { id: "alg", slug: "patterns-algebra", name: { en: "Patternia", fr: "Motifia" }, tagline: { en: "A land of music, machines and balance", fr: "Un pays de musique, de machines et d'équilibre" }, emblem: "🎵", mascot: "🤖", c1: "#2fa84f", c2: "#cdf3d6", pattern: "zigzag", scenery: ["🎵", "⚙️", "🔁", "🎹"], stems: ["Rule", "Beat", "Cogs", "Equa", "Unkno", "Seque", "Funct", "Tile"] },
  { id: "mea", slug: "measurement", name: { en: "Metrovia", fr: "Métrovia" }, tagline: { en: "A harbour workshop of rulers, scales and jugs", fr: "Un port-atelier plein de règles, de balances et de pichets" }, emblem: "📏", mascot: "🐘", c1: "#1a8fd6", c2: "#cbe8fb", pattern: "waves", scenery: ["📏", "⚖️", "🧪", "⚓"], stems: ["Metr", "Gram", "Lit", "Ruler", "Weigh", "Pour", "Inch", "Tape"] },
  { id: "tim", slug: "time", name: { en: "Chronia", fr: "Chronia" }, tagline: { en: "Clock towers, calendars and sundials", fr: "Des tours d'horloge, des calendriers et des cadrans solaires" }, emblem: "⏰", mascot: "🐢", c1: "#5b5fe0", c2: "#d9dafc", pattern: "clouds", scenery: ["⏰", "🌅", "📅", "⌛"], stems: ["Chron", "Tick", "Hour", "Minu", "Dial", "Sun", "Epoch", "Almana"] },
  { id: "mon", slug: "money", name: { en: "Mintopia", fr: "Monnaïa" }, tagline: { en: "Markets, tills and treasure coins", fr: "Des marchés, des caisses et des pièces au trésor" }, emblem: "🪙", mascot: "🐿️", c1: "#c99700", c2: "#fff0a8", pattern: "dots", scenery: ["🪙", "🛒", "💰", "🏪"], stems: ["Coin", "Mint", "Till", "Pennyw", "Bazaa", "Ledge", "Wallet", "Purse"] },
  { id: "geo", slug: "shapes-angles", name: { en: "Geomeria", fr: "Géoméria" }, tagline: { en: "Lands of triangles, cubes, mirrors and angles", fr: "Des terres de triangles, de cubes, de miroirs et d'angles" }, emblem: "🔷", mascot: "🦜", c1: "#ee7410", c2: "#ffdcbe", pattern: "grid", scenery: ["🔷", "🔺", "🟦", "🪞"], stems: ["Tri", "Poly", "Cube", "Sphe", "Angul", "Vertex", "Prism", "Symme"] },
  { id: "pos", slug: "position-movement", name: { en: "Wayfinder Reach", fr: "Terres des Éclaireurs" }, tagline: { en: "Maps, compasses and robot routes", fr: "Des cartes, des boussoles et des trajets de robots" }, emblem: "🧭", mascot: "🦊", c1: "#0f9e6e", c2: "#c6f2e1", pattern: "grid", scenery: ["🧭", "🗺️", "🤖", "🏴‍☠️"], stems: ["Nort", "Grid", "Compa", "Route", "Coord", "Turn", "Lefto", "Trail"] },
  { id: "dat", slug: "data", name: { en: "Chartlands", fr: "Terres des Graphiques" }, tagline: { en: "Survey towns that collect, chart and compare", fr: "Des villes-sondages qui récoltent, tracent et comparent" }, emblem: "📊", mascot: "🦫", c1: "#3b7be0", c2: "#d3e3fb", pattern: "stripes", scenery: ["📊", "📈", "🗂️", "🔍"], stems: ["Tall", "Graph", "Bar", "Pict", "Mode", "Survey", "Plot", "Table"] },
  { id: "prb", slug: "chance", name: { en: "Chancery", fr: "Hasardie" }, tagline: { en: "A fairground of dice, spinners and lucky bags", fr: "Une fête foraine de dés, de roulettes et de sacs chanceux" }, emblem: "🎲", mascot: "🦄", c1: "#c43bd0", c2: "#f4d3f8", pattern: "bubbles", scenery: ["🎲", "🎡", "🎪", "🍀"], stems: ["Dice", "Spin", "Lucky", "Odds", "Toss", "Marb", "Rando", "Fair"] },
  { id: "psr", slug: "problem-solving", name: { en: "Puzzleton", fr: "Énigmaville" }, tagline: { en: "A detective city of stories, clues and slips", fr: "Une ville de détectives pleine d'histoires, d'indices et d'erreurs à débusquer" }, emblem: "🕵️", mascot: "🦝", c1: "#5d6b82", c2: "#d9dee8", pattern: "stars", scenery: ["🔎", "🧩", "🗝️", "🌃"], stems: ["Clue", "Sleuth", "Riddl", "Story", "Case", "Hint", "Whod", "Plot"] },
];

const WORLD_BY_ID = new Map(ATLAS_WORLDS.map((w) => [w.id, w]));
const WORLD_BY_SLUG = new Map(ATLAS_WORLDS.map((w) => [w.slug, w]));

export function atlasWorld(topicId: string): AtlasWorld | undefined {
  return WORLD_BY_ID.get(topicId);
}

/** A world from its URL segment; the old topic-id URLs (`/atlas/fr`) resolve too. */
export function atlasWorldBySlug(segment: string | undefined): AtlasWorld | undefined {
  return segment === undefined ? undefined : (WORLD_BY_SLUG.get(segment) ?? WORLD_BY_ID.get(segment));
}

/** Explorer ranks by total stars earned; `from` is the first star count at that rank. */
export const ATLAS_RANKS: { from: number; emblem: string; name: Localized }[] = [
  { from: 0, emblem: "🥾", name: { en: "Trail Starter", fr: "Apprenti Explorateur" } },
  { from: 10, emblem: "🧭", name: { en: "Scout", fr: "Éclaireur" } },
  { from: 40, emblem: "🗺️", name: { en: "Ranger", fr: "Ranger" } },
  { from: 100, emblem: "⛵", name: { en: "Navigator", fr: "Navigateur" } },
  { from: 220, emblem: "🏔️", name: { en: "Trailblazer", fr: "Ouvreur de Pistes" } },
  { from: 400, emblem: "🚀", name: { en: "Star Voyager", fr: "Voyageur des Étoiles" } },
  { from: 700, emblem: "👑", name: { en: "Grand Explorer", fr: "Grand Explorateur" } },
];

/** Same world + continent, different mood: neighbouring countries take different twists. */
export const ATLAS_TWISTS = ["🌅", "🏮", "🌙", "🌧️", "🎉", "❄️", "🍂", "🏛️"];

const SUFFIXES = ["ia", "land", "ora", "stan", "mere", "dale", "heim", "via"];

/** Fictional country name for the `index`-th activity of a world's continent. Unique within it (8 × 8). */
export function countryName(world: AtlasWorld, index: number): string {
  const stem = world.stems[index % world.stems.length]!;
  const suffix = SUFFIXES[Math.floor(index / world.stems.length) % SUFFIXES.length]!;
  return stem + (/[aeiou]$/i.test(stem) && /^[aeiou]/.test(suffix) ? suffix.slice(1) : suffix);
}
