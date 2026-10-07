import type { Language } from "@learncoreskills/preferences";

import { siteConfig } from "../config/siteConfig.js";

export const LEGAL_PAGE_IDS = ["privacy", "about", "contact", "terms"] as const;
export type LegalPageId = (typeof LEGAL_PAGE_IDS)[number];

const modules = import.meta.glob("./legal/*/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export function isLegalPageId(value: string): value is LegalPageId {
  return (LEGAL_PAGE_IDS as readonly string[]).includes(value);
}

/** Fills `{{region}}`/`{{contactEmail}}` from `siteConfig`. */
export function resolvePlaceholders(markdown: string): string {
  return markdown
    .replaceAll("{{region}}", siteConfig.region)
    .replaceAll("{{contactEmail}}", siteConfig.contactEmail);
}

/** Markdown for one trust page in one language, placeholders resolved. Throws for an unknown page
 *  or a missing language file (a build-time bug, never a runtime state). */
export function loadLegal(page: string, lang: Language): string {
  if (!isLegalPageId(page)) throw new Error(`loadLegal: unknown legal page "${page}"`);
  const raw = modules[`./legal/${lang}/${page}.md`];
  if (raw === undefined) throw new Error(`loadLegal: missing ${lang}/${page}.md`);
  return resolvePlaceholders(raw);
}

/** First `# ` heading of a legal page — used as page title. */
export function legalTitle(page: LegalPageId, lang: Language): string {
  const match = /^#\s+(.+)$/m.exec(loadLegal(page, lang));
  return match?.[1]?.trim() ?? page;
}
