import type { Language } from "@learncoreskills/preferences";
import { useParams } from "react-router-dom";

import { strings, type StringKey } from "./strings.js";

export interface UseTranslationResult {
  lang: Language;
  t: (key: StringKey) => string;
}

/** Reads `:lang` from the current route (falling back to "en" when no `:lang` param is in scope,
 *  e.g. a legacy bare route before its redirect fires) and returns a lookup against `strings`
 *  (contracts/language-routing.contract.md §1: URL is authoritative for rendered language). */
export function useTranslation(): UseTranslationResult {
  const { lang } = useParams<{ lang: Language }>();
  const resolvedLang: Language = lang === "fr" ? "fr" : "en";

  return {
    lang: resolvedLang,
    t: (key: StringKey) => strings[resolvedLang][key],
  };
}
