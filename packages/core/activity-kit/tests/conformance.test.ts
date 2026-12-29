import { describe, expect, it } from "vitest";

import { defineActivity, runConformance, type Activity } from "../src/index.js";
import {
  choiceActivity,
  choiceDefinition,
  numericActivity,
  numericDefinition,
  numericManifest,
  strings,
} from "./fixtures.js";

const fails = (result: { failures: string[] }, text: RegExp) => result.failures.some((f) => text.test(f));

describe("runConformance", () => {
  it("passes a well-formed numeric and choice activity", () => {
    expect(runConformance(numericActivity(), { folderName: "add-small" })).toEqual({ passed: true, failures: [] });
    expect(runConformance(choiceActivity())).toEqual({ passed: true, failures: [] });
  });

  it("checks 20 seeds per tier by default", () => {
    let calls = 0;
    const a = defineActivity(numericDefinition({ generate: () => (calls++, { correctValue: 1 }), present: () => ({ prompt: "p" }) }));
    runConformance(a);
    // 2 tiers x 20 seeds x 2 generations (determinism check) + 2 tiers x 20 seeds for validation reads
    expect(calls).toBeGreaterThanOrEqual(2 * 20 * 2);
    calls = 0;
    runConformance(a, { seeds: 3 });
    expect(calls).toBe(2 * 3 * 2);
  });

  it("fails when the id differs from the folder", () => {
    expect(fails(runConformance(numericActivity(), { folderName: "other" }), /does not equal folder "other"/)).toBe(true);
  });

  it("fails an invalid manifest", () => {
    const broken: Activity = { ...numericActivity(), manifest: { ...numericManifest, interfaceVersion: 9 } };
    expect(fails(runConformance(broken), /interfaceVersion 9 is not supported/)).toBe(true);
  });

  it("fails when the en and fr key sets differ, in either direction", () => {
    const a = defineActivity(
      numericDefinition({ strings: { en: { ...strings.en, extra: "x" }, fr: { ...strings.fr, autre: "y" } } }),
    );
    const r = runConformance(a);
    expect(fails(r, /strings.fr is missing key "extra"/)).toBe(true);
    expect(fails(r, /strings.en is missing key "autre"/)).toBe(true);
  });

  it("fails when a label key is missing", () => {
    const en: Record<string, string> = { ...strings.en };
    delete en.label;
    const fr: Record<string, string> = { ...strings.fr };
    delete fr.label;
    const r = runConformance(defineActivity(numericDefinition({ strings: { en, fr } })));
    expect(fails(r, /strings.en has no "label" key/)).toBe(true);
    expect(fails(r, /strings.fr has no "label" key/)).toBe(true);
  });

  it("fails non-deterministic generation", () => {
    let n = 0;
    const a = defineActivity(numericDefinition({ generate: () => ({ correctValue: n++ }), present: () => ({ prompt: "p" }) }));
    expect(fails(runConformance(a, { seeds: 1 }), /tier 1 seed 1: generation is not deterministic/)).toBe(true);
  });

  it("fails a missing translation key in presentation (fr only)", () => {
    const a = defineActivity(
      numericDefinition({
        strings: { en: { ...strings.en, only: "x" }, fr: { ...strings.fr } },
        present: (_q, t) => ({ prompt: t("only") }),
      }),
    );
    expect(fails(runConformance(a, { seeds: 1 }), /tier 1 seed 1: missing string key "only" in add-small strings.fr/)).toBe(true);
  });

  it("fails when the correct answer is rejected", () => {
    const a = defineActivity(numericDefinition({ check: () => false }));
    expect(fails(runConformance(a, { seeds: 1 }), /the correct answer is not accepted/)).toBe(true);
  });

  it("fails when a wrong answer is accepted (numeric)", () => {
    const a = defineActivity(numericDefinition({ check: () => true }));
    expect(fails(runConformance(a, { seeds: 1 }), /a wrong answer is accepted/)).toBe(true);
  });

  it("fails when a wrong option is accepted (choice)", () => {
    const a = defineActivity(choiceDefinition({ check: () => true }));
    expect(fails(runConformance(a, { seeds: 1 }), /a wrong answer is accepted/)).toBe(true);
  });

  it("skips the wrong-answer check when no wrong answer is known", () => {
    const a = defineActivity(
      choiceDefinition({
        generate: () => ({ correctId: "only", optionIds: ["only"] }),
        present: () => ({ prompt: "p", options: [{ id: "only", label: "only" }] }),
        check: () => true,
      }),
    );
    expect(runConformance(a, { seeds: 1 }).passed).toBe(true);
    const text = defineActivity(
      numericDefinition({ present: () => ({ prompt: "p", correctAnswer: "text" }), check: () => true }),
    );
    expect(runConformance(text, { seeds: 1 }).passed).toBe(true);
  });

  it("does not run the wrong-answer check for the scene format", () => {
    const sceneManifest = { ...numericManifest, id: "tap-scene", format: "scene" as const };
    const a = defineActivity(
      choiceDefinition({
        manifest: sceneManifest,
        check: () => true,
      }),
    );
    expect(runConformance(a, { seeds: 1 }).passed).toBe(true);
  });
});
