import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { validateManifest } from "../src/index.js";
import { numericManifest } from "./fixtures.js";

const schema = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/manifest.schema.json"), "utf8"),
) as { required: string[]; properties: Record<string, unknown> };

const bad = (over: Record<string, unknown>) => validateManifest({ ...numericManifest, ...over });

describe("validateManifest", () => {
  it("accepts a valid manifest and optional settings", () => {
    expect(validateManifest(numericManifest)).toEqual([]);
    expect(bad({ settings: { type: "object" }, defaults: { questionCount: 30, timeLimitMs: 0 } })).toEqual([]);
    expect(bad({ version: "1.2.3-beta.1+build.5" })).toEqual([]);
  });

  it("rejects a non-object", () => {
    expect(validateManifest(null)).toEqual(["manifest must be an object"]);
    expect(validateManifest([])).toEqual(["manifest must be an object"]);
  });

  it.each([
    ["id not kebab-case", { id: "Add_Small" }, /id must be kebab-case/],
    ["id not a string", { id: 3 }, /id must be kebab-case/],
    ["version not semver", { version: "1.0" }, /semver/],
    ["interfaceVersion not an integer", { interfaceVersion: "1" }, /positive integer/],
    ["interfaceVersion below 1", { interfaceVersion: 0 }, /positive integer/],
    ["interfaceVersion unsupported", { interfaceVersion: 2 }, /not supported/],
    ["unknown format", { format: "drag" }, /format must be/],
    ["no competencyIds", { competencyIds: [] }, /competencyIds/],
    ["empty competency id", { competencyIds: [""] }, /competencyIds/],
    ["competencyIds not an array", { competencyIds: "x" }, /competencyIds/],
    ["no tiers", { tiers: [] }, /tiers/],
    ["tier not a positive integer", { tiers: [0] }, /tiers/],
    ["tier not an integer", { tiers: [1.5] }, /tiers/],
    ["tiers not an array", { tiers: 1 }, /tiers/],
    ["empty icon", { icon: "" }, /icon/],
    ["questionCount 0", { defaults: { questionCount: 0 } }, /questionCount/],
    ["questionCount 31", { defaults: { questionCount: 31 } }, /questionCount/],
    ["negative timeLimitMs", { defaults: { timeLimitMs: -1 } }, /timeLimitMs/],
    ["unknown defaults field", { defaults: { speed: 1 } }, /unknown defaults field/],
    ["defaults not an object", { defaults: 3 }, /defaults must be an object/],
    ["settings not an object", { settings: [] }, /settings must be an object/],
    ["unknown field", { colour: "red" }, /unknown field: colour/],
  ])("rejects %s", (_name, over, message) => {
    expect(bad(over).join("\n")).toMatch(message);
  });

  it("agrees with manifest.schema.json on required fields, formats and limits", () => {
    expect([...schema.required].sort()).toEqual(
      ["competencyIds", "format", "icon", "id", "interfaceVersion", "tiers", "version"],
    );
    const props = schema.properties as Record<string, Record<string, unknown>>;
    expect(props.format!.enum).toEqual(["choice", "numeric", "scene", "game"]);
    const defaults = props.defaults!.properties as Record<string, Record<string, unknown>>;
    expect(defaults.questionCount).toMatchObject({ minimum: 1, maximum: 30 });
    expect(defaults.timeLimitMs).toMatchObject({ minimum: 0 });
    expect(props.competencyIds).toMatchObject({ minItems: 1 });
    expect(props.tiers).toMatchObject({ minItems: 1 });
    expect(new RegExp(props.id!.pattern as string).test("add-small")).toBe(true);
    expect(new RegExp(props.id!.pattern as string).test("Add")).toBe(false);
  });
});

describe("preschool tier", () => {
  it("accepts \"P\" next to numeric tiers and rejects other strings", () => {
    const base = { ...numericManifest, tiers: ["P", 1] as unknown as number[] };
    expect(validateManifest(base)).toEqual([]);
    expect(validateManifest({ ...base, tiers: ["Q"] as unknown as number[] }).length).toBeGreaterThan(0);
  });
});

describe("one manifest for both kinds of activity", () => {
  const game = { protocol: 1, world: "chronia", variant: "noon", languages: ["en", "fr"] };

  it("accepts a game, a grade and an estimated time", () => {
    expect(bad({ format: "game", grade: "G2", estimatedMinutes: 6, game })).toEqual([]);
    expect(bad({ grade: "K" })).toEqual([]);
  });

  it.each([
    ["a game without its settings", { format: "game" }, /needs a "game" object/],
    ["game settings on questions", { game }, /only for the format "game"/],
    ["another protocol", { format: "game", game: { ...game, protocol: 2 } }, /protocol must be 1/],
    ["a game without a world", { format: "game", game: { ...game, world: "" } }, /world/],
    ["a variant that is not text", { format: "game", game: { ...game, variant: 1 } }, /variant/],
    ["a game in one language", { format: "game", game: { ...game, languages: ["en"] } }, /en and fr/],
    ["an unknown game field", { format: "game", game: { ...game, level: "G2" } }, /unknown game field: level/],
    ["a grade that is not a level", { grade: "2" }, /grade must be/],
    ["no estimated time", { estimatedMinutes: 0 }, /estimatedMinutes/],
  ])("rejects %s", (_name, over, message) => {
    expect(bad(over).join("\n")).toMatch(message);
  });
});

describe("exercise metadata fields", () => {
  it("accepts key, weight and competencyLabels and rejects bad values", () => {
    const ok = { ...numericManifest, key: "addition", weight: 0.5, competencyLabels: { "c-add": "Adding" } };
    expect(validateManifest(ok)).toEqual([]);
    expect(validateManifest({ ...ok, key: "Not Kebab" })).toContain("key must be kebab-case");
    expect(validateManifest({ ...ok, weight: 0 })).toContain("weight must be a number > 0");
    expect(validateManifest({ ...ok, competencyLabels: { a: 1 } })).toContain("competencyLabels must map competency ids to text");
    expect(validateManifest({ ...ok, competencyLabels: [] })).toContain("competencyLabels must map competency ids to text");
  });
});
