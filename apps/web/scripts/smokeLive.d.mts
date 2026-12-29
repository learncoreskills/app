export const DEFAULT_BASE_URL: string;
export const MIN_ARTICLES_PER_LANGUAGE: number;
export const MIN_RAW_WORDS: number;
export function rawHtmlWordCount(html: string): number;
export function sitemapUrls(xml: string): string[];
export function robotsProblems(text: string): string[];
export function englishStopwordShare(html: string): number;
export function counterpartHref(html: string, lang: "en" | "fr"): string | undefined;
export function runChecks(base: string): Promise<{ id: string; ok: boolean; detail: string }[]>;
