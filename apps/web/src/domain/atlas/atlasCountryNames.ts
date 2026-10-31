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
    { en: "Tally", fr: "Tally" }, { en: "Counta", fr: "Comptélie" }, { en: "Digit", fr: "Chiffrie" }, { en: "Tenner", fr: "Dizanie" },
    { en: "Centor", fr: "Centorie" }, { en: "Zeroth", fr: "Zérolie" }, { en: "Abacus", fr: "Abaquie" }, { en: "Integra", fr: "Entièrie" },
    { en: "Ordin", fr: "Ordinie" }, { en: "Quanta", fr: "Quantie" }, { en: "Dozen", fr: "Douzanie" }, { en: "Totalis", fr: "Sommelie" },
  ],
  pv: [
    { en: "Brick", fr: "Brique" }, { en: "Tower", fr: "Tour" }, { en: "Block", fr: "Bloc" }, { en: "Stack", fr: "Pile" },
    { en: "Column", fr: "Colonne" }, { en: "Girder", fr: "Poutrelle" }, { en: "Bunker", fr: "Bunker" }, { en: "Mason", fr: "Maçonne" },
    { en: "Steeple", fr: "Clocher" }, { en: "Cornice", fr: "Corniche" }, { en: "Keystone", fr: "Clé-de-voûte" }, { en: "Plinth", fr: "Socle" },
  ],
  op: [
    { en: "Plus", fr: "Plus" }, { en: "Minus", fr: "Moins" }, { en: "Summa", fr: "Somme" }, { en: "Product", fr: "Produit" },
    { en: "Ferry", fr: "Bac" }, { en: "Harbour", fr: "Port" }, { en: "Lagoon", fr: "Lagune" }, { en: "Sail", fr: "Voile" },
    { en: "Anchor", fr: "Ancre" }, { en: "Tide", fr: "Marée" }, { en: "Coral", fr: "Corail" }, { en: "Reef", fr: "Récif" },
  ],
  fl: [
    { en: "Turbo", fr: "Turbo" }, { en: "Rocket", fr: "Fusée" }, { en: "Speedway", fr: "Circuit" }, { en: "Dash", fr: "Élan" },
    { en: "Sprint", fr: "Sprint" }, { en: "Flash", fr: "Éclair" }, { en: "Laps", fr: "Tour-de-piste" }, { en: "Gearbox", fr: "Boîte-vitesse" },
    { en: "Racer", fr: "Pilote" }, { en: "Pitstop", fr: "Stand" }, { en: "Streak", fr: "Série" }, { en: "Nitro", fr: "Nitro" },
  ],
  nt: [
    { en: "Crystal", fr: "Cristal" }, { en: "Prime", fr: "Premier" }, { en: "Gem", fr: "Gemme" }, { en: "Cavern", fr: "Caverne" },
    { en: "Geode", fr: "Géode" }, { en: "Quartz", fr: "Quartz" }, { en: "Shard", fr: "Éclat" }, { en: "Lattice", fr: "Treillis" },
    { en: "Ore", fr: "Minerai" }, { en: "Mine", fr: "Mine" }, { en: "Fossil", fr: "Fossile" }, { en: "Opal", fr: "Opale" },
  ],
  fr: [
    { en: "Crumb", fr: "Miette" }, { en: "Slice", fr: "Tranche" }, { en: "Pie", fr: "Tarte" }, { en: "Crust", fr: "Croûte" },
    { en: "Cream", fr: "Crème" }, { en: "Bun", fr: "Brioche" }, { en: "Wafer", fr: "Gaufre" }, { en: "Honey", fr: "Miel" },
    { en: "Dough", fr: "Pâte" }, { en: "Cookie", fr: "Biscuit" }, { en: "Sprinkle", fr: "Pépite" }, { en: "Pastry", fr: "Pâtisserie" },
  ],
  rp: [
    { en: "Market", fr: "Marché" }, { en: "Recipe", fr: "Recette" }, { en: "Scale", fr: "Balance" }, { en: "Ratio", fr: "Rapport" },
    { en: "Spice", fr: "Épice" }, { en: "Price", fr: "Prix" }, { en: "Dose", fr: "Dose" }, { en: "Mixer", fr: "Mélangeur" },
    { en: "Bazaar", fr: "Bazar" }, { en: "Quota", fr: "Quota" }, { en: "Pinch", fr: "Pincée" }, { en: "Dye", fr: "Teinture" },
  ],
  alg: [
    { en: "Melody", fr: "Mélodie" }, { en: "Rhythm", fr: "Rythme" }, { en: "Motif", fr: "Motif" }, { en: "Cog", fr: "Rouage" },
    { en: "Loom", fr: "Métier" }, { en: "Chord", fr: "Accord" }, { en: "Echo", fr: "Écho" }, { en: "Beat", fr: "Battement" },
    { en: "Spiral", fr: "Spirale" }, { en: "Mosaic", fr: "Mosaïque" }, { en: "Cycle", fr: "Cycle" }, { en: "Harp", fr: "Harpe" },
  ],
  mea: [
    { en: "Ruler", fr: "Règle" }, { en: "Gauge", fr: "Jauge" }, { en: "Litre", fr: "Litre" }, { en: "Gram", fr: "Gramme" },
    { en: "Metre", fr: "Mètre" }, { en: "Jug", fr: "Pichet" }, { en: "Tape", fr: "Ruban" }, { en: "Inch", fr: "Pouce" },
    { en: "Pint", fr: "Pinte" }, { en: "Vessel", fr: "Récipient" }, { en: "Dock", fr: "Quai" }, { en: "Crane", fr: "Grue" },
  ],
  tim: [
    { en: "Clock", fr: "Horloge" }, { en: "Sundial", fr: "Cadran" }, { en: "Hour", fr: "Heure" }, { en: "Minute", fr: "Minute" },
    { en: "Dawn", fr: "Aube" }, { en: "Dusk", fr: "Crépuscule" }, { en: "Almanac", fr: "Almanach" }, { en: "Hourglass", fr: "Sablier" },
    { en: "Chime", fr: "Carillon" }, { en: "Season", fr: "Saison" }, { en: "Noon", fr: "Midi" }, { en: "Moment", fr: "Instant" },
  ],
  mon: [
    { en: "Coin", fr: "Pièce" }, { en: "Penny", fr: "Sou" }, { en: "Note", fr: "Billet" }, { en: "Wallet", fr: "Portefeuille" },
    { en: "Till", fr: "Caisse" }, { en: "Purse", fr: "Bourse" }, { en: "Treasure", fr: "Trésor" }, { en: "Change", fr: "Monnaie" },
    { en: "Bargain", fr: "Affaire" }, { en: "Shop", fr: "Boutique" }, { en: "Tip", fr: "Pourboire" }, { en: "Bank", fr: "Banque" },
  ],
  geo: [
    { en: "Triangle", fr: "Triangle" }, { en: "Cube", fr: "Cube" }, { en: "Square", fr: "Carré" }, { en: "Prism", fr: "Prisme" },
    { en: "Angle", fr: "Angle" }, { en: "Circle", fr: "Cercle" }, { en: "Mirror", fr: "Miroir" }, { en: "Polygon", fr: "Polygone" },
    { en: "Corner", fr: "Coin" }, { en: "Sphere", fr: "Sphère" }, { en: "Vertex", fr: "Sommet" }, { en: "Facet", fr: "Facette" },
  ],
  pos: [
    { en: "Map", fr: "Carte" }, { en: "Route", fr: "Itinéraire" }, { en: "Lighthouse", fr: "Phare" }, { en: "Beacon", fr: "Balise" },
    { en: "Trail", fr: "Sentier" }, { en: "Path", fr: "Chemin" }, { en: "Landmark", fr: "Repère" }, { en: "Grid", fr: "Quadrillage" },
    { en: "Turn", fr: "Virage" }, { en: "Robot", fr: "Robot" }, { en: "Pilot", fr: "Éclaireur" }, { en: "Coordinate", fr: "Coordonnée" },
  ],
  dat: [
    { en: "Survey", fr: "Sondage" }, { en: "Census", fr: "Recensement" }, { en: "Chart", fr: "Graphique" }, { en: "Histogram", fr: "Histogramme" },
    { en: "Plot", fr: "Courbe" }, { en: "Scatter", fr: "Nuage" }, { en: "Average", fr: "Moyenne" }, { en: "Spread", fr: "Étendue" },
    { en: "Tabular", fr: "Tableau" }, { en: "Ballot", fr: "Scrutin" }, { en: "Record", fr: "Relevé" }, { en: "Archive", fr: "Archive" },
  ],
  prb: [
    { en: "Dice", fr: "Dés" }, { en: "Spinner", fr: "Roulette" }, { en: "Lottery", fr: "Loterie" }, { en: "Lucky", fr: "Chance" },
    { en: "Odds", fr: "Cotes" }, { en: "Gamble", fr: "Pari" }, { en: "Jackpot", fr: "Gros-lot" }, { en: "Raffle", fr: "Tombola" },
    { en: "Fortune", fr: "Fortune" }, { en: "Wheel", fr: "Roue" }, { en: "Fairground", fr: "Fête-foraine" }, { en: "Clover", fr: "Trèfle" },
  ],
  psr: [
    { en: "Clue", fr: "Indice" }, { en: "Riddle", fr: "Énigme" }, { en: "Puzzle", fr: "Puzzle" }, { en: "Mystery", fr: "Mystère" },
    { en: "Detective", fr: "Détective" }, { en: "Witness", fr: "Témoin" }, { en: "Logic", fr: "Logique" }, { en: "Story", fr: "Histoire" },
    { en: "Suspect", fr: "Suspect" }, { en: "Alibi", fr: "Alibi" }, { en: "Lantern", fr: "Lanterne" }, { en: "Cipher", fr: "Code" },
  ],
};

/** One ending per land, four per land: the four activities of one row of a land never share an ending. */
export const LAND_COUNTRY_ENDINGS: Record<AtlasTier, Localized[]> = {
  K: [{ en: "Republic", fr: "République" }, { en: "Commonwealth", fr: "Confédération" }, { en: "Union", fr: "Union" }, { en: "Sultanate", fr: "Sultanat" }],
  G1: [{ en: "Kingdom", fr: "Royaume" }, { en: "Crown", fr: "Couronne" }, { en: "Monarchy", fr: "Monarchie" }, { en: "Domain", fr: "Domaine" }],
  G2: [{ en: "Duchy", fr: "Duché" }, { en: "Marches", fr: "Marches" }, { en: "Margravate", fr: "Margraviat" }, { en: "County", fr: "Comté" }],
  G3: [{ en: "Emirate", fr: "Émirat" }, { en: "Caliphate", fr: "Califat" }, { en: "Khanate", fr: "Khanat" }, { en: "Principality", fr: "Principauté" }],
  G4: [{ en: "Empire", fr: "Empire" }, { en: "Dominion", fr: "Dominion" }, { en: "Federation", fr: "Fédération" }, { en: "Confederacy", fr: "Confédérés" }],
  G5: [{ en: "Grand Duchy", fr: "Grand-Duché" }, { en: "Archipelago", fr: "Archipel" }, { en: "Protectorate", fr: "Protectorat" }, { en: "League", fr: "Ligue" }],
  G6: [{ en: "Dynasty", fr: "Dynastie" }, { en: "Hegemony", fr: "Hégémonie" }, { en: "Syndicate", fr: "Syndicat" }, { en: "Council", fr: "Conseil" }],
};

/**
 * The fictive country of the `index`-th activity (in syllabus order) of a land. Walks the stems in
 * steps of four endings, so neighbouring countries differ in both parts. Past 48 countries in one land
 * the caller adds a number to keep names unique.
 */
export function countryName(worldId: string, tier: AtlasTier, index: number, lang: Language): string {
  const stems = WORLD_COUNTRY_STEMS[worldId] ?? WORLD_COUNTRY_STEMS.ns!;
  const endings = LAND_COUNTRY_ENDINGS[tier];
  const stem = stems[Math.floor(index / endings.length) % stems.length]!;
  const ending = endings[index % endings.length]!;
  return `${stem[lang]} ${ending[lang]}`;
}
