import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { TONES } from "../src/scenes/ShapeBoardScene.js";

// 051 T113: WCAG AA for the colours the new scenes and art use. Text >= 4.5:1; drawn shapes need their
// outline (>= 3:1) against both the fill and the white card they sit on.

const here = dirname(fileURLToPath(import.meta.url));
const read = (p: string) => readFileSync(join(here, p), "utf8");
const css = read("../src/activityEngine.css");
const appCss = read("../../../../apps/web/src/App.css");
const art = read("../src/art/Art.tsx");

type Rgb = [number, number, number];

function parseHex(hex: string): Rgb {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(parseHex(a)), luminance(parseHex(b))].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const vars: Record<string, string> = Object.fromEntries(
  [...appCss.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g)].map((m) => [m[1]!, m[2]!]),
);

/** A solid colour value (#hex or var(--x) that resolves to one), else null (gradients, rgba, inherit...). */
function solid(value: string): string | null {
  const v = value.trim();
  if (/^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$/.test(v)) return v;
  const ref = /^var\((--[\w-]+)\)$/.exec(v);
  return ref ? (vars[ref[1]!] ?? null) : null;
}

const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selector: m[1]!.trim().replace(/\s+/g, " "),
  body: m[2]!,
}));
const decl = (body: string, prop: string): string | null => new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`).exec(body)?.[1] ?? null;

describe("AA contrast: scene text colours", () => {
  it("parses the app colour tokens", () => {
    expect(vars["--color-ink"]).toBe("#12304a");
    expect(rules.length).toBeGreaterThan(200);
  });

  it("every solid text colour on a solid background in activityEngine.css is at least 4.5:1", () => {
    const failures: string[] = [];
    let checked = 0;
    for (const r of rules) {
      const fg = solid(decl(r.body, "color") ?? "");
      const bg = solid(decl(r.body, "background(?:-color)?") ?? "");
      if (fg === null || bg === null) continue;
      checked++;
      const ratio = contrast(fg, bg);
      if (ratio < 4.5) failures.push(`${r.selector}: ${fg} on ${bg} = ${ratio.toFixed(2)}`);
    }
    expect(checked).toBeGreaterThan(3);
    expect(failures).toEqual([]);
  });

  it("text on an opaque gradient is at least 4.5:1 against every colour stop", () => {
    const failures: string[] = [];
    let checked = 0;
    for (const r of rules) {
      const fg = solid(decl(r.body, "color") ?? "");
      const bg = decl(r.body, "background") ?? "";
      if (fg === null || !bg.includes("gradient") || bg.includes("rgba")) continue;
      for (const stop of bg.match(/#[0-9a-fA-F]{6}\b/g) ?? []) {
        checked++;
        const ratio = contrast(fg, stop);
        if (ratio < 4.5) failures.push(`${r.selector}: ${fg} on ${stop} = ${ratio.toFixed(2)}`);
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(failures).toEqual([]);
  });

  it("every solid text colour set alone is at least 4.5:1 on the white card and the lilac scene wash", () => {
    const failures: string[] = [];
    for (const r of rules) {
      const fg = solid(decl(r.body, "color") ?? "");
      // A state variant (:disabled, :hover) inherits the background of its base rule, checked below.
      if (fg === null || decl(r.body, "background(?:-color)?") !== null || /:(disabled|hover|active|focus)/.test(r.selector)) continue;
      for (const bg of ["#ffffff", "#f4f0ff", "#fff6d6"]) {
        const ratio = contrast(fg, bg);
        if (ratio < 4.5) failures.push(`${r.selector}: ${fg} on ${bg} = ${ratio.toFixed(2)}`);
      }
    }
    expect(failures).toEqual([]);
  });
});

describe("AA contrast: art outline and tones", () => {
  const ink = /const INK = "(#[0-9a-fA-F]{6})"/.exec(art)![1]!;
  const fills = [...new Set([...art.matchAll(/fill="(#[0-9a-fA-F]{6})"/g)].map((m) => m[1]!))];

  it("the outline colour reads on white at text level", () => {
    expect(contrast(ink, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("the outline stands out (>= 3:1) from every solid fill used in art", () => {
    expect(fills.length).toBeGreaterThan(3);
    for (const fill of fills) expect(contrast(ink, fill), fill).toBeGreaterThanOrEqual(3);
  });

  it("the character colours and the shape-board tones keep the outline visible (>= 3:1)", () => {
    const chars = [...art.matchAll(/CHAR_COLORS = \{([^}]*)\}/g)][0]![1]!.match(/#[0-9a-fA-F]{6}/g)!;
    for (const c of [...chars, ...TONES]) expect(contrast(ink, c), c).toBeGreaterThanOrEqual(3);
  });
});
