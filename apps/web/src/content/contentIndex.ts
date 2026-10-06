/** Shared runtime contract for blog/docs content, fetched over HTTP from each unit's own
 *  independent deploy (contracts/content-index-contract.md §1). Published at
 *  distrib/blog/index.json or distrib/docs/index.json. */
export interface ContentIndex {
  entries: ContentEntry[];
  /** ISO date this index was published; diagnostic only. */
  generatedAt: string;
}

export interface ContentEntry {
  /** Stable slug; matches the existing /blog/:id or /docs/:id URL segment (FR-012). */
  id: string;
  /** ISO date; blog only (sort key for listing order). Absent for docs entries. */
  date?: string;
  /** Computed the same way today's extractTitle() computes it, now at publish time. */
  title: string;
  /** Computed the same way today's extractSummary() computes it; blog only. */
  summary?: string;
  /** URL the framework fetches on demand for the detail view's full markdown body. */
  contentUrl: string;
  /** 058-adsense-compliance (additive; readers that predate it ignore these). Blog entries only. */
  slug?: string;
  lang?: "en" | "fr";
  kind?: "article" | "news";
  grade?: string;
  topics?: string[];
  words?: number;
  reviewed?: boolean;
}

/** Narrows an unknown value to a well-formed ContentEntry (contracts/content-index-contract.md
 *  §1: `id`, `title`, `contentUrl` are required; `date`/`summary` are optional and, when present,
 *  must be strings). */
export function isContentEntry(value: unknown): value is ContentEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.contentUrl === "string" &&
    (candidate.date === undefined || typeof candidate.date === "string") &&
    (candidate.summary === undefined || typeof candidate.summary === "string") &&
    (candidate.slug === undefined || typeof candidate.slug === "string") &&
    (candidate.lang === undefined || candidate.lang === "en" || candidate.lang === "fr") &&
    (candidate.kind === undefined || candidate.kind === "article" || candidate.kind === "news") &&
    (candidate.grade === undefined || typeof candidate.grade === "string") &&
    (candidate.topics === undefined || (Array.isArray(candidate.topics) && candidate.topics.every((t) => typeof t === "string"))) &&
    (candidate.words === undefined || typeof candidate.words === "number") &&
    (candidate.reviewed === undefined || typeof candidate.reviewed === "boolean")
  );
}

/** Narrows an unknown value to a well-formed ContentIndex — every entry in `entries` must itself
 *  be a well-formed ContentEntry (contracts/content-index-contract.md §1). */
export function isContentIndex(value: unknown): value is ContentIndex {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.generatedAt === "string" &&
    Array.isArray(candidate.entries) &&
    candidate.entries.every(isContentEntry)
  );
}
