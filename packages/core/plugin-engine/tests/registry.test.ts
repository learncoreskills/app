import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { createRegistry, validatePluginRegistry } from "../src/registry.js";
import type { Plugin, Question } from "../src/types.js";

const mentalAddition: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

const competencies: Competency[] = [mentalAddition];

interface EchoQuestion extends Question {
  value: number;
}

function makeEchoPlugin(id: string, competencyIds: string[] = [mentalAddition.id]): Plugin<EchoQuestion, number> {
  return {
    id,
    competencyIds,
    generateQuestion(grade, seed) {
      return { id: `${id}-${grade}-${seed}`, value: seed };
    },
    validateAnswer(question, answer) {
      return { correct: answer === question.value };
    },
  };
}

describe("validatePluginRegistry", () => {
  it("reports valid for unique plugin ids with known competency references", () => {
    const result = validatePluginRegistry([makeEchoPlugin("echo")], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("reports duplicate-plugin-id when two plugins share the same id", () => {
    const dup = makeEchoPlugin("echo");
    const result = validatePluginRegistry([makeEchoPlugin("echo"), dup], competencies);
    expect(result.valid).toBe(false);
    expect(result.errors).toContainEqual({ kind: "duplicate-plugin-id", id: "echo" });
  });

  it("reports unknown-competency-reference for an unrecognized competency id", () => {
    const result = validatePluginRegistry(
      [makeEchoPlugin("bad", ["does.not.exist"])],
      competencies,
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContainEqual({
      kind: "unknown-competency-reference",
      pluginId: "bad",
      competencyId: "does.not.exist",
    });
  });
});

describe("createRegistry", () => {
  it("returns a registry exposing getPlugin, getPluginsForCompetency, and all", () => {
    const echo = makeEchoPlugin("echo");
    const registry = createRegistry([echo], competencies);

    expect(registry.getPlugin("echo")).toBe(echo);
    expect(registry.getPlugin("missing")).toBeUndefined();
    expect(registry.getPluginsForCompetency(mentalAddition.id)).toEqual([echo]);
    expect(registry.getPluginsForCompetency("does.not.exist")).toEqual([]);
    expect(registry.all()).toEqual([echo]);
  });

  it("throws on duplicate plugin ids", () => {
    const dup = makeEchoPlugin("echo");
    expect(() => createRegistry([makeEchoPlugin("echo"), dup], competencies)).toThrow(/duplicate plugin id/);
  });

  it("throws on an unknown competency reference", () => {
    expect(() => createRegistry([makeEchoPlugin("bad", ["does.not.exist"])], competencies)).toThrow(
      /unknown competency id/,
    );
  });
});
