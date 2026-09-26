import type { Language } from "@learncoreskills/preferences";
import { useContext } from "react";
import { UNSAFE_LocationContext, useParams } from "react-router-dom";

import { strings, type ParamKey, type ParamsByKey, type PlainStringKey } from "./strings.js";

export interface UseTranslationResult {
  lang: Language;
  t<K extends PlainStringKey>(key: K): string;
  t<K extends ParamKey>(key: K, params: ParamsByKey[K]): string;
}

/** Reads `:lang` from the current route (falling back to "en" when no `:lang` param is in scope,
 *  e.g. a legacy bare route before its redirect fires) and returns a lookup against `strings`
 *  (contracts/language-routing.contract.md §1: URL is authoritative for rendered language).
 *
 *  Runtime English-fallback guard (data-model.md row 2, contracts/translation-table.contract.md
 *  rule 4): every statically-known `StringKey` is already guaranteed to have both an `en` and `fr`
 *  entry by `tsc` (the `Record<PlainStringKey, ...>` type), so this guard only matters for a
 *  dynamic/computed key path (e.g. a key resolved from a variable rather than a literal) where a
 *  French entry could be resolvable-but-absent at runtime. In that case, fall back to the English
 *  value/function result rather than returning `undefined`, an empty string, or throwing. */
export function useTranslation(): UseTranslationResult {
  const { lang: paramLang } = useParams<{ lang: Language }>();
  // Read the location context directly (null outside a <Router>) instead of `useLocation()`, which
  // throws there — components rendered without a router fall back to English.
  const pathname = useContext(UNSAFE_LocationContext)?.location.pathname ?? "";
  // Components mounted outside <Routes> (e.g. AppNav) get no `:lang` param, so also read the
  // leading URL segment directly — otherwise they always render English on /fr/.
  const lang = paramLang ?? /^\/(en|fr)(\/|$)/.exec(pathname)?.[1];
  const resolvedLang: Language = lang === "fr" ? "fr" : "en";

  function t(key: StringKeyArg, params?: unknown): string {
    const table = strings[resolvedLang] as Record<string, unknown>;
    const englishTable = strings.en as Record<string, unknown>;
    const value = table[key] ?? englishTable[key];

    if (typeof value === "function") {
      return (value as (params: unknown) => string)(params);
    }
    return value as string;
  }

  return {
    lang: resolvedLang,
    t: t as UseTranslationResult["t"],
  };
}

type StringKeyArg = PlainStringKey | ParamKey;
