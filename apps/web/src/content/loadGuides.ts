import type { Language } from "@learncoreskills/preferences";

export const GUIDE_CATEGORIES = ["start", "practise", "family", "privacy", "help"] as const;
export type GuideCategory = (typeof GUIDE_CATEGORIES)[number];

export interface Guide {
  slug: string;
  lang: Language;
  title: string;
  summary: string;
  category: GuideCategory;
  order: number;
  /** Markdown body (frontmatter removed). */
  body: string;
  /** Words in the body, for the reading-time estimate. */
  words: number;
}

const modules = import.meta.glob("./guides/*/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** Parses a `key: value` frontmatter block (quoted strings or plain tokens, no nesting). */
export function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (match === null) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (kv === null) continue;
    let value = (kv[2] ?? "").trim();
    if (value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.endsWith(value[0] ?? "")) {
      const quote = value[0];
      value = value.slice(1, -1);
      if (quote === '"') value = value.replace(/\\"/g, '"').replace(/\\/g, "\\");
    }
    data[kv[1] as string] = value;
  }
  return { data, body: match[2] ?? "" };
}

function isCategory(value: string | undefined): value is GuideCategory {
  return (GUIDE_CATEGORIES as readonly string[]).includes(value ?? "");
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter((w) => w.length > 0).length;
}

/** Whole minutes (at least 1) to read `words` words at ~200 words per minute. */
export function readingMinutes(words: number): number {
  return Number.isFinite(words) ? Math.max(1, Math.round(words / 200)) : 1;
}

/** Builds guides from a path→raw map; entries with missing/invalid frontmatter are skipped. */
export function buildGuides(files: Record<string, string>): Guide[] {
  const guides: Guide[] = [];
  for (const raw of Object.values(files)) {
    const { data, body } = parseFrontmatter(raw);
    const { title, summary, lang, slug, category } = data;
    if (!title || !slug || (lang !== "en" && lang !== "fr") || !isCategory(category)) continue;
    const order = Number(data.order);
    guides.push({
      slug,
      lang,
      title,
      summary: summary ?? "",
      category,
      order: Number.isFinite(order) ? order : 0,
      body,
      words: countWords(body),
    });
  }
  return guides;
}

export function sortGuides(guides: Guide[]): Guide[] {
  return [...guides].sort(
    (a, b) =>
      GUIDE_CATEGORIES.indexOf(a.category) - GUIDE_CATEGORIES.indexOf(b.category) ||
      a.order - b.order ||
      a.slug.localeCompare(b.slug),
  );
}

const allGuides = buildGuides(modules);

export function listGuides(lang: Language, source: Guide[] = allGuides): Guide[] {
  return sortGuides(source.filter((g) => g.lang === lang));
}

export function getGuide(slug: string, lang: Language, source: Guide[] = allGuides): Guide | undefined {
  return source.find((g) => g.slug === slug && g.lang === lang);
}

/** Only returns the guide when both lang and slug match (no cross-language fallback). */
export function getGuideOrFallback(slug: string, lang: Language, source: Guide[] = allGuides): Guide | undefined {
  const guide = getGuide(slug, lang, source);
  return guide !== undefined && guide.lang === lang && guide.slug === slug ? guide : undefined;
}

/** Previous/next guide in the sorted language list (crossing categories). */
export function neighbours(slug: string, lang: Language, source: Guide[] = allGuides): { prev?: Guide | undefined; next?: Guide | undefined } {
  const list = listGuides(lang, source);
  const i = list.findIndex((g) => g.slug === slug);
  if (i < 0) return {};
  return { prev: list[i - 1], next: list[i + 1] };
}

/** Case-insensitive match on title and summary. */
export function filterGuides(guides: Guide[], query: string): Guide[] {
  const q = query.trim().toLowerCase();
  if (q === "") return guides;
  return guides.filter((g) => `${g.title} ${g.summary}`.toLowerCase().includes(q));
}
