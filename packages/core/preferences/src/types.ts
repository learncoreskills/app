export type Language = "en" | "fr";

export interface PreferencesState {
  language: Language;
}

/** The subset of the DOM Storage API this package needs. window.localStorage satisfies it as-is. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
