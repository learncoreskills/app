/**
 * The scenes need chrome text (button names, announcements, art labels). Those strings live in the
 * host app's translation table, so the host injects its `useTranslation` hook once at start-up with
 * `setUiTranslation`. Until then keys are returned as they are.
 */

/** A scene string key. The host's table decides which keys exist (checked by its own parity tests). */
export type PlainStringKey = string;

export interface UiTranslation {
  lang: "en" | "fr";
  t(key: string, params?: Record<string, unknown>): string;
}

const fallback = (): UiTranslation => ({ lang: "en", t: (key) => key });

let current: () => UiTranslation = fallback;

/** Registers the host's translation hook (called with no arguments inside a component). */
export function setUiTranslation(hook: (() => UiTranslation) | null): void {
  current = hook ?? fallback;
}

/** Used by every scene; resolves to the host's hook. */
export function useTranslation(): UiTranslation {
  return current();
}
