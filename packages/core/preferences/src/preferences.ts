import type { KeyValueStore, Language, PreferencesState } from "./types.js";

const STORAGE_KEY = "learncoreskills.preferences";

function readState(store: KeyValueStore): PreferencesState {
  const raw = store.getItem(STORAGE_KEY);
  if (!raw) return { language: "en" };
  return JSON.parse(raw) as PreferencesState;
}

function writeState(store: KeyValueStore, state: PreferencesState): void {
  store.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Returns the app-wide language preference, defaulting to "en" when none has been set yet. */
export function getLanguagePreference(store: KeyValueStore): Language {
  return readState(store).language;
}

/** Sets (or changes) the app-wide language preference. Not tied to any child profile. */
export function setLanguagePreference(store: KeyValueStore, language: Language): void {
  writeState(store, { language });
}
