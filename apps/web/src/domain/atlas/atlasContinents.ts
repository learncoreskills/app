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
    c("Counting Creek", "Ruisseau du Compte", "🌱"), c("Tally Bridge", "Pont des Bâtons", "🌉"), c("Hundred Hills", "Collines des Cent", "⛰️"),
    c("Thousand Falls", "Chutes des Mille", "💧"), c("Million Mesa", "Mesa du Million", "🏜️"), c("Negative Narrows", "Détroit des Négatifs", "🌊"), c("Infinity Isles", "Îles de l'Infini", "♾️"),
  ],
  pv: [
    c("Ones Alley", "Ruelle des Unités", "🧱"), c("Tens Terrace", "Terrasse des Dizaines", "🏘️"), c("Hundreds Heights", "Hauteurs des Centaines", "🏢"),
    c("Thousands Tower", "Tour des Milliers", "🗼"), c("Million Metropolis", "Métropole du Million", "🏙️"), c("Decimal District", "Quartier Décimal", "🚏"), c("Power Plaza", "Place des Puissances", "⚡"),
  ],
  op: [
    c("Plus Pier", "Quai du Plus", "⛵"), c("Minus Marina", "Marina du Moins", "🛶"), c("Carry Cove", "Crique de la Retenue", "🐚"),
    c("Times Table Tide", "Marée des Tables", "🌊"), c("Division Dunes", "Dunes du Partage", "🏝️"), c("Long Lagoon", "Lagune des Longs Calculs", "🐙"), c("Order Archipelago", "Archipel des Priorités", "🧭"),
  ],
  fl: [
    c("Starting Grid", "Ligne de Départ", "🏁"), c("Bond Boulevard", "Boulevard des Complices", "🤝"), c("Speedway Springs", "Source du Circuit", "💨"),
    c("Times Tables Turbo", "Turbo des Tables", "🚀"), c("Mental Motorway", "Autoroute du Calcul Mental", "🧠"), c("Estimate Expressway", "Voie Rapide de l'Estimation", "🎯"), c("Finish Line Flats", "Plaines de l'Arrivée", "🏆"),
  ],
  nt: [
    c("Pebble Pit", "Fosse aux Cailloux", "🪨"), c("Odd & Even Grotto", "Grotte Pair-Impair", "🕳️"), c("Skip Stalactites", "Stalactites des Sauts", "🦇"),
    c("Multiple Mines", "Mines des Multiples", "⛏️"), c("Factor Falls", "Chutes des Facteurs", "💎"), c("Prime Peaks", "Pics Premiers", "🔮"), c("Power Depths", "Abysses des Puissances", "🌋"),
  ],
  fr: [
    c("Crumb Meadow", "Prairie des Miettes", "🍪"), c("Slice Shore", "Rivage des Parts", "🍕"), c("Pie Pastures", "Pâturages de la Tarte", "🥧"),
    c("Cupcake Canyon", "Canyon des Cupcakes", "🧁"), c("Wafer Wall Highlands", "Hautes Terres du Mur Gaufré", "🧇"), c("Frosting Peaks", "Pics du Glaçage", "🍰"), c("Sugar Summit", "Sommet du Sucre", "🍭"),
  ],
  rp: [
    c("Tasting Tent", "Tente de Dégustation", "🥄"), c("Mix Market", "Marché des Mélanges", "🥣"), c("Scale Stalls", "Étals de la Balance", "⚖️"),
    c("Decimal Delta", "Delta des Décimaux", "🧪"), c("Percent Port", "Port des Pourcentages", "🏷️"), c("Ratio Rapids", "Rapides des Rapports", "🛶"), c("Rate Ridge", "Crête des Taux", "📈"),
  ],
  alg: [
    c("Bead Beach", "Plage des Perles", "📿"), c("Rhythm Reef", "Récif du Rythme", "🥁"), c("Pattern Prairie", "Prairie des Motifs", "🌼"),
    c("Gear Glen", "Vallon des Engrenages", "⚙️"), c("Function Forge", "Forge des Fonctions", "🔨"), c("Equation Estuary", "Estuaire des Équations", "⚖️"), c("Variable Vista", "Belvédère des Variables", "🔭"),
  ],
  mea: [
    c("Big & Small Bay", "Baie du Grand et du Petit", "🐘"), c("Ruler Reef", "Récif de la Règle", "📏"), c("Centimetre Cove", "Crique du Centimètre", "📐"),
    c("Litre Lagoon", "Lagune du Litre", "🧴"), c("Gram Gulf", "Golfe du Gramme", "⚖️"), c("Volume Verge", "Rive du Volume", "🧊"), c("Conversion Cliffs", "Falaises des Conversions", "🔁"),
  ],
  tim: [
    c("Day & Night Dunes", "Dunes du Jour et de la Nuit", "🌙"), c("O'Clock Orchard", "Verger de l'Heure Pile", "🕐"), c("Quarter-Hour Quarry", "Carrière du Quart d'Heure", "🕒"),
    c("Calendar Canyon", "Canyon du Calendrier", "📅"), c("Elapsed Estuary", "Estuaire du Temps Écoulé", "⌛"), c("Timetable Tundra", "Toundra des Horaires", "🚉"), c("Time Zone Terraces", "Terrasses des Fuseaux", "🌍"),
  ],
  mon: [
    c("Penny Pond", "Mare des Sous", "🪙"), c("Coin Cove", "Crique des Pièces", "💰"), c("Note Nook", "Recoin des Billets", "💵"),
    c("Change Chasm", "Gouffre de la Monnaie", "🛒"), c("Budget Bazaar", "Bazar du Budget", "🏪"), c("Discount District", "Quartier des Soldes", "🏷️"), c("Profit Peak", "Pic du Profit", "📊"),
  ],
  geo: [
    c("Shape Shore", "Rivage des Formes", "🔷"), c("Corner Cliffs", "Falaises des Coins", "📐"), c("Polygon Plains", "Plaines des Polygones", "⬡"),
    c("Symmetry Springs", "Sources de la Symétrie", "🪞"), c("Angle Alps", "Alpes des Angles", "🗻"), c("Solid Summit", "Sommet des Solides", "🧊"), c("Proof Peaks", "Pics des Preuves", "🔺"),
  ],
  pos: [
    c("Left & Right Lane", "Chemin Gauche-Droite", "↔️"), c("Landmark Lookout", "Belvédère des Repères", "🗼"), c("Grid Grove", "Bosquet du Quadrillage", "🌳"),
    c("Compass Cove", "Crique de la Boussole", "🧭"), c("Turn Trail", "Piste des Virages", "🔄"), c("Coordinate Canyon", "Canyon des Coordonnées", "📍"), c("Transformation Terrace", "Terrasse des Transformations", "🪄"),
  ],
  dat: [
    c("Sorting Square", "Place du Tri", "🧺"), c("Tally Town", "Ville du Pointage", "✏️"), c("Pictogram Port", "Port des Pictogrammes", "🖼️"),
    c("Bar Chart Bluff", "Falaise des Diagrammes", "📊"), c("Line Graph Lane", "Allée des Courbes", "📈"), c("Average Alley", "Ruelle des Moyennes", "⚖️"), c("Spread Summit", "Sommet de la Dispersion", "🔍"),
  ],
  prb: [
    c("Lucky Lawn", "Pelouse Chanceuse", "🍀"), c("Spinner Square", "Place des Roulettes", "🎡"), c("Dice Docks", "Quais des Dés", "🎲"),
    c("Marble Maze", "Labyrinthe des Billes", "🔮"), c("Fair Fairway", "Allée du Fair-Play", "🎪"), c("Odds Orchard", "Verger des Chances", "🃏"), c("Outcome Observatory", "Observatoire des Issues", "🔭"),
  ],
  psr: [
    c("Clue Corner", "Coin des Indices", "🔎"), c("Story Street", "Rue des Histoires", "📖"), c("Mystery Mews", "Ruelle du Mystère", "🕯️"),
    c("Riddle Row", "Rangée des Énigmes", "🧩"), c("Detective Drive", "Avenue du Détective", "🕵️"), c("Logic Lane", "Allée de la Logique", "🧠"), c("Case Closed Court", "Cour de l'Affaire Classée", "🗝️"),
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
