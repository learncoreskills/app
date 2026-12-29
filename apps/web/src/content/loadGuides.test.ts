import { describe, expect, it } from "vitest";

import {
  buildGuides,
  filterGuides,
  getGuide,
  getGuideOrFallback,
  listGuides,
  neighbours,
  parseFrontmatter,
  readingMinutes,
} from "./loadGuides.js";

const mk = (slug: string, lang: string, category: string, order: number, title = slug) =>
  `---\ntitle: "${title}"\nsummary: "About ${title}"\nlang: ${lang}\nslug: ${slug}\ncategory: ${category}\norder: ${order}\n---\nBody of ${slug} here.\n`;

const guides = buildGuides({
  a: mk("b-help", "en", "help", 1),
  b: mk("a-start-2", "en", "start", 2),
  c: mk("a-start-1", "en", "start", 1, "Say \\\"hi\\\""),
  d: mk("a-start-1", "fr", "start", 1),
  e: "no frontmatter",
  f: mk("bad", "en", "nope", 1),
});

describe("parseFrontmatter", () => {
  it("reads quoted and plain values and the body", () => {
    const { data, body } = parseFrontmatter('---\ntitle: "A: b"\nlang: en\norder: 3\n---\nHello');
    expect(data).toEqual({ title: "A: b", lang: "en", order: "3" });
    expect(body).toBe("Hello");
  });
  it("returns the whole text when there is no frontmatter", () => {
    expect(parseFrontmatter("x").data).toEqual({});
  });
});

describe("guides", () => {
  it("skips invalid files and unescapes quotes", () => {
    expect(guides).toHaveLength(4);
    expect(getGuide("a-start-1", "en", guides)?.title).toBe('Say "hi"');
  });
  it("sorts by category then order", () => {
    expect(listGuides("en", guides).map((g) => g.slug)).toEqual(["a-start-1", "a-start-2", "b-help"]);
  });
  it("returns undefined for a missing guide or a wrong language", () => {
    expect(getGuide("nope", "en", guides)).toBeUndefined();
    expect(getGuideOrFallback("b-help", "fr", guides)).toBeUndefined();
    expect(getGuideOrFallback("a-start-1", "fr", guides)?.lang).toBe("fr");
  });
  it("finds neighbours", () => {
    const n = neighbours("a-start-2", "en", guides);
    expect(n.prev?.slug).toBe("a-start-1");
    expect(n.next?.slug).toBe("b-help");
    expect(neighbours("zzz", "en", guides)).toEqual({});
  });
  it("filters by title and summary, case-insensitively", () => {
    const en = listGuides("en", guides);
    expect(filterGuides(en, "HELP")).toHaveLength(1);
    expect(filterGuides(en, "  ")).toHaveLength(3);
    expect(filterGuides(en, "xyz")).toHaveLength(0);
  });
  it("estimates reading time at 200 wpm, minimum 1", () => {
    expect(readingMinutes(10)).toBe(1);
    expect(readingMinutes(900)).toBe(5);
  });
});
