/**
 * Build guard (058-adsense-compliance FR-002, contracts/live-site-checks.md "Build guards"):
 * refuse to prerender a site whose published blog index has no articles in either language.
 * Reads the public distrib index (plan Decision 5) — no token, no blog checkout. Set
 * PRERENDER_ALLOW_NO_ARTICLES=1 only for local builds that have no network or no published index.
 */
const LANGS = ["en", "fr"] as const;

export type ArticleCounts = Record<(typeof LANGS)[number], number>;

/** Articles per language: entries with `kind: "article"` and a known `lang` (additive index
 *  fields from blog buildIndex.ts, 058 US2). Entries without those fields count as nothing. */
export function countArticles(index: unknown): ArticleCounts {
  const counts: ArticleCounts = { en: 0, fr: 0 };
  const entries = (index as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries)) return counts;
  for (const entry of entries) {
    const e = entry as { kind?: unknown; lang?: unknown } | null;
    if (e?.kind === "article" && (e.lang === "en" || e.lang === "fr")) counts[e.lang] += 1;
  }
  return counts;
}

/** Throws when either language has zero published articles. */
export function assertArticlesPublished(counts: ArticleCounts): void {
  const empty = LANGS.filter((lang) => counts[lang] === 0);
  if (empty.length > 0) {
    throw new Error(
      `prerender: no published articles for language(s): ${empty.join(", ")} (en=${counts.en}, fr=${counts.fr}) — refusing to build a zero-article site (FR-002)`,
    );
  }
}

/** Fetches `<origin>/blog/index.json` and returns per-language article counts; throws when the
 *  index is unreachable or not OK. */
export async function fetchArticleCounts(origin: string, fetchFn: typeof fetch = fetch): Promise<ArticleCounts> {
  let response: Response;
  try {
    response = await fetchFn(`${origin}/blog/index.json`);
  } catch (error) {
    throw new Error(`prerender: blog index unreachable at ${origin}/blog/index.json (${String(error)})`, { cause: error });
  }
  if (!response.ok) {
    throw new Error(`prerender: blog index returned HTTP ${response.status} at ${origin}/blog/index.json`);
  }
  return countArticles(await response.json());
}

/** Fetch, log counts per language, and assert. */
export async function guardArticles(origin: string, fetchFn: typeof fetch = fetch): Promise<ArticleCounts> {
  const counts = await fetchArticleCounts(origin, fetchFn);
  console.log(`prerender: published articles en=${counts.en} fr=${counts.fr}`);
  assertArticlesPublished(counts);
  return counts;
}
