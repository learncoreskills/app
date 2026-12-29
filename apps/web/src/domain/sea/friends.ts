/**
 * The friend of each mathematics island (097 §7). A sea that declares a creature for an island wins over this table;
 * it stands in until `sea.json` declares all sixteen (097 T012).
 */
export const MATHS_FRIENDS = [
  { id: "tizon", power: "burn", home: "ns" },
  { id: "plouf", power: "rinse", home: "pv" },
  { id: "mossu", power: "sprout", home: "op" },
  { id: "zwip", power: "boost", home: "fl" },
  { id: "krista", power: "burn", home: "nt" },
  { id: "miettou", power: "sprout", home: "fr" },
  { id: "loupiot", power: "rinse", home: "rp" },
  { id: "trilli", power: "boost", home: "alg" },
  { id: "metro", power: "sprout", home: "mea" },
  { id: "tictac", power: "boost", home: "tim" },
  { id: "piecette", power: "burn", home: "mon" },
  { id: "kubo", power: "rinse", home: "geo" },
  { id: "bousso", power: "sprout", home: "pos" },
  { id: "barbu", power: "rinse", home: "dat" },
  { id: "dede", power: "boost", home: "prb" },
  { id: "nouk", power: "burn", home: "psr" },
] as const;
