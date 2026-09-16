import { getLanguagePreference, setLanguagePreference, type Language } from "@learncoreskills/preferences";
import { useState } from "react";

export interface UseLanguagePreferenceResult {
  language: Language;
  setLanguage: (language: Language) => void;
}

/** 027-seo-optimization (research.md Decision 4): this hook only ever reads/writes the stored
 *  `localStorage` preference — it never reads the URL's `:lang` segment and is never the
 *  authoritative source for what language a page renders in (that's `useTranslation()`, which
 *  reads `:lang` directly). It exists purely as a *default-remembering* convenience for the next
 *  time someone lands on a bare/unprefixed URL (contracts/language-routing.contract.md §1) — its
 *  own state must never override an explicit `:lang` already in the current URL, which holds by
 *  construction since this hook doesn't look at the URL at all. */
export function useLanguagePreference(): UseLanguagePreferenceResult {
  const [language, setLanguageState] = useState<Language>(() =>
    getLanguagePreference(window.localStorage),
  );

  function setLanguage(next: Language): void {
    setLanguagePreference(window.localStorage, next);
    setLanguageState(next);
  }

  return { language, setLanguage };
}
