import { strings } from "./strings.js";

export interface KeyParityGaps {
  /** Keys absent or empty in English. */
  en: string[];
  /** Keys absent or empty in French. */
  fr: string[];
  /** Plain keys whose French text is byte-identical to the English one (usually an untranslated copy). */
  identical: string[];
}

const table = (lang: "en" | "fr") => strings[lang] as Record<string, unknown>;

/** Every key in the translation table starting with `prefix` (e.g. `"scene.build-set."`, `"preschool-flash-dots."`). */
export function keysWithPrefix(prefix: string): string[] {
  return Object.keys(table("en"))
    .concat(Object.keys(table("fr")))
    .filter((k, i, all) => k.startsWith(prefix) && all.indexOf(k) === i)
    .sort();
}

const isBlank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

/**
 * Shared en/fr parity check for scene and bank tests (051): reports the keys missing or empty in a
 * locale. Usage: `expect(keyParityGaps(keysWithPrefix("scene.build-set.")).fr).toEqual([])`.
 * `identical` flags likely untranslated copies; a test may allowlist legitimate cognates.
 */
export function keyParityGaps(keys: readonly string[]): KeyParityGaps {
  const en = table("en");
  const fr = table("fr");
  return {
    en: keys.filter((k) => isBlank(en[k])),
    fr: keys.filter((k) => isBlank(fr[k])),
    identical: keys.filter((k) => typeof en[k] === "string" && en[k] === fr[k]),
  };
}
