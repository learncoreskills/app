import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { keyParityGaps, keysWithPrefix } from "./keyParity.js";
import { strings } from "./strings.js";

// 051 T111: every key this feature adds (scene.<type>.*, and the <pluginId>-style activity namespaces
// such as whereIsBall.*) exists, non-empty, in both languages; French text wraps and grows instead of clipping.

const SCENE_TYPES = [
  "build-set",
  "slot-order",
  "shape-board",
  "grid-moves",
  "measure-compare",
  "clock-face",
  "number-chart",
  "button",
  "flaw",
  "announce",
  "aria",
] as const;

const enKeys = Object.keys(strings.en);
const frKeys = Object.keys(strings.fr);

/** Namespaces of the plain activity keys (everything before the first dot) that are not UI chrome. */
const ACTIVITY_NAMESPACES = [
  ...new Set(enKeys.map((k) => k.split(".")[0]!).filter((ns) => !/^(nav|site|blog|docs|docPage|app|house|subject|storage|birth|end|ad|switch|home|syllabus|topic|language|parent|delete|export|import|skill|math|whole|radar|advancement|progress|markdown|notFound|practice|activity|art)/.test(ns))),
];

describe("051 key parity", () => {
  it("has exactly the same keys in en and fr, none blank (repo-wide)", () => {
    expect(enKeys.filter((k) => !frKeys.includes(k))).toEqual([]);
    expect(frKeys.filter((k) => !enKeys.includes(k))).toEqual([]);
    const gaps = keyParityGaps(enKeys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });

  for (const type of SCENE_TYPES) {
    it(`covers every scene.${type}.* key in both languages`, () => {
      const keys = keysWithPrefix(`scene.${type}.`);
      expect(keys.length).toBeGreaterThan(0);
      const gaps = keyParityGaps(keys);
      expect(gaps.en).toEqual([]);
      expect(gaps.fr).toEqual([]);
    });
  }

  it("covers every activity key namespace (<pluginId>.* / redesigned-bank keys) in both languages", () => {
    expect(ACTIVITY_NAMESPACES).toEqual(expect.arrayContaining(["whereIsBall", "robotSays", "copyBuild", "routes", "slotOrder", "shapeBoard"]));
    for (const ns of ACTIVITY_NAMESPACES) {
      const gaps = keyParityGaps(keysWithPrefix(`${ns}.`));
      expect(gaps.en, ns).toEqual([]);
      expect(gaps.fr, ns).toEqual([]);
    }
  });

  it("keeps placeholders identical in both languages", () => {
    const en = strings.en as Record<string, unknown>;
    const fr = strings.fr as Record<string, unknown>;
    const slots = (s: unknown) => (typeof s === "string" ? (s.match(/\{\w+\}/g) ?? []).sort().join() : "");
    for (const k of enKeys) expect(slots(fr[k]), k).toBe(slots(en[k]));
  });
});

describe("French text grows and wraps instead of clipping", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../../../packages/core/activity-ui/src/activityEngine.css"), "utf8");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim(), body: m[2]! }));

  it("never truncates text with an ellipsis", () => {
    expect(css).not.toMatch(/text-overflow\s*:\s*ellipsis/);
  });

  it("only the screen-reader live region is allowed to be nowrap", () => {
    const offenders = rules.filter((r) => /white-space\s*:\s*nowrap/.test(r.body)).map((r) => r.selector);
    expect(offenders).toEqual([".sk-live"]);
  });

  it("lets the main text carriers break long words (overflow-wrap) and have no fixed height", () => {
    const wraps = rules.filter((r) => /overflow-wrap\s*:\s*anywhere/.test(r.body)).map((r) => r.selector).join(" ");
    for (const cls of [".sk-done", ".sk-tray", ".sk-slot", ".sb-caption"]) expect(wraps).toContain(cls);
    const flawRules = rules.filter((r) => /-flaw\b|-label\b|-caption\b/.test(r.selector));
    for (const r of flawRules) expect(r.body, r.selector).not.toMatch(/(^|[;\s])height\s*:/);
  });
});
