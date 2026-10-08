import type { Language } from "@learncoreskills/preferences";

export type IntroKind = "syllabus" | "activities" | "home";

const modules = import.meta.glob("./intro/*/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** 058-adsense-compliance (FR-012, spec "Resolved by default"): the original per-language text
 *  shown above the ad slot on the syllabus and activity-list screens, so those screens carry the
 *  same >= 300 readable words an article does. */
export function loadIntro(kind: IntroKind, lang: Language, topic?: string): string {
  // A topic may ship its own text (`<kind>.<topic>.md`, e.g. `syllabus.ns.md`) so topic pages do
  // not all repeat the same words; topics without one fall back to the generic text.
  const raw =
    (topic !== undefined ? modules[`./intro/${lang}/${kind}.${topic}.md`] : undefined) ??
    modules[`./intro/${lang}/${kind}.md`];
  if (raw === undefined) throw new Error(`loadIntro: missing ${lang}/${kind}.md`);
  return raw;
}
