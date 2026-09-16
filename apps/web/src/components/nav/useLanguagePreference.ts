import { getLanguagePreference, setLanguagePreference, type Language } from "@learncoreskills/preferences";
import { useState } from "react";

export interface UseLanguagePreferenceResult {
  language: Language;
  setLanguage: (language: Language) => void;
}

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
