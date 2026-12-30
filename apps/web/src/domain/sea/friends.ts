/**
 * The friend of each mathematics island (097 §7). A sea that declares a creature for an island wins over this table;
 * it stands in until `sea.json` declares all sixteen (097 T012). The table is JSON so that the site assembly can
 * publish the same ids as community cards (099 US6).
 */
import friends from "./mathsFriends.json";

export const MATHS_FRIENDS = friends as readonly { id: string; power: "burn" | "rinse" | "sprout" | "boost"; home: string }[];
