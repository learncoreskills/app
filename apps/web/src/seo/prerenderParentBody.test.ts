import { describe, expect, it } from "vitest";

import { mathTipsBodyHtml, parentBodyHtml } from "./prerenderParentBody.js";

const words = (html: string): number => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;

describe("static adult page bodies", () => {
  it.each(["en", "fr"] as const)("gives the %s parent page at least 300 words and one h1", (lang) => {
    const html = parentBodyHtml(lang);
    expect(words(html)).toBeGreaterThanOrEqual(300);
    expect(html.match(/<h1>/g)).toHaveLength(1);
  });

  it.each(["en", "fr"] as const)("links the %s math tips page within its language", (lang) => {
    expect(mathTipsBodyHtml(lang)).toContain(`href="/${lang}/mathematics"`);
  });
});
