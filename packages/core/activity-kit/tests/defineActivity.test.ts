import type { Scene } from "@learncoreskills/plugin-engine";

import { describe, expect, it } from "vitest";

import { defineActivity } from "../src/index.js";
import {
  choiceActivity,
  choiceDefinition,
  numericActivity,
  numericDefinition,
  numericManifest,
  strings,
} from "./fixtures.js";

describe("defineActivity (base activity)", () => {
  it("is a Plugin carrying the manifest id and competency ids", () => {
    const a = numericActivity();
    expect(a.id).toBe("add-small");
    expect(a.competencyIds).toEqual(["c-add", "c-add-2"]);
    expect(a.manifest.format).toBe("numeric");
  });

  it("generates deterministic questions and stamps id, grade and competencyId", () => {
    const a = numericActivity();
    const q = a.generateQuestion(2, 17);
    expect(a.generateQuestion(2, 17)).toEqual(q);
    expect(q).toMatchObject({ id: "add-small-2-17", grade: 2, competencyId: "c-add" });
    expect(a.generateQuestion(2, 18)).not.toEqual(q);
  });

  it("lets generate pick one of the declared competencies, and ignores an unknown one", () => {
    const pick = defineActivity(numericDefinition({ generate: () => ({ correctValue: 1, competencyId: "c-add-2" }) }));
    expect(pick.generateQuestion(1, 1).competencyId).toBe("c-add-2");
    const bad = defineActivity(numericDefinition({ generate: () => ({ correctValue: 1, competencyId: "nope" }) }));
    expect(bad.generateQuestion(1, 1).competencyId).toBe("c-add");
  });

  it("refuses a standalone game, which has no question generator", () => {
    const manifest = { ...numericManifest, format: "game" as const, game: { protocol: 1, world: "chronia", languages: ["en", "fr"] } };
    expect(() => defineActivity(numericDefinition({ manifest }))).toThrow(/game\.html/);
  });

  it("throws for a tier outside manifest.tiers", () => {
    const a = numericActivity();
    expect(() => a.generateQuestion(3, 1)).toThrow(/tier 3 is not offered/);
    expect(() => a.generateQuestion(1.5, 1)).toThrow(/not offered/);
    expect(() => a.createSession(0, 1)).toThrow(/not offered/);
  });

  it("rejects an invalid manifest at define time", () => {
    expect(() => defineActivity(numericDefinition({ manifest: { ...numericManifest, id: "Bad Id" } }))).toThrow(
      /invalid activity manifest \(Bad Id\)/,
    );
    expect(() => defineActivity(numericDefinition({ manifest: null as never }))).toThrow(/\(\?\)/);
  });

  describe("question count precedence", () => {
    it("uses the entry override first", () => {
      expect(numericActivity().createSession(1, 5, { questionCount: 7 }).questions).toHaveLength(7);
    });
    it("then the manifest default", () => {
      expect(numericActivity().createSession(1, 5).questions).toHaveLength(4);
    });
    it("then the base default of 10", () => {
      const a = defineActivity(numericDefinition({ manifest: { ...numericManifest, defaults: {} } }));
      expect(a.createSession(1, 5).questions).toHaveLength(10);
      const noDefaults = { ...numericManifest, defaults: undefined } as unknown as typeof numericManifest;
      const b = defineActivity(numericDefinition({ manifest: noDefaults }));
      expect(b.createSession(1, 5).questions).toHaveLength(10);
    });
    it("rejects a count outside 1-30 and a negative time limit", () => {
      const a = numericActivity();
      expect(() => a.createSession(1, 5, { questionCount: 0 })).toThrow(/outside 1-30/);
      expect(() => a.createSession(1, 5, { questionCount: 31 })).toThrow(/outside 1-30/);
      expect(() => a.createSession(1, 5, { timeLimitMs: -1 })).toThrow(/>= 0/);
      expect(a.createSession(1, 5, { timeLimitMs: 0 }).questions).toHaveLength(4);
    });
  });

  it("creates a deterministic session, with distinct derived seeds, at the requested tier", () => {
    const a = numericActivity();
    const s = a.createSession(2, 99);
    expect(s.grade).toBe(2);
    expect(a.createSession(2, 99)).toEqual(s);
    expect(new Set(s.questions.map((q) => q.id)).size).toBe(4);
  });

  it("passes settings to generate", () => {
    const a = defineActivity(
      numericDefinition({ generate: (_t, _r, settings) => ({ correctValue: (settings as { v: number } | undefined)?.v ?? 0 }) }),
    );
    expect(a.createSession(1, 1, { settings: { v: 8 }, questionCount: 1 }).questions[0]!.correctValue).toBe(8);
    expect(a.generateQuestion(1, 1).correctValue).toBe(0);
  });

  describe("presentation", () => {
    it("resolves keys in en and fr, with variables", () => {
      const a = numericActivity();
      const q = a.generateQuestion(1, 3);
      const en = a.toPresentation!(q, "en");
      expect(en.presentation).toEqual({ kind: "equation", equation: `${q.a as number} + ${q.b as number}` });
      expect(a.toPresentation!(q).correctAnswer).toBe(q.correctValue);
      expect(a.toPresentation!(q, "fr").correctAnswer).toBe(q.correctValue);
    });

    it("throws on a missing key", () => {
      const a = defineActivity(numericDefinition({ present: (_q, t) => ({ prompt: t("nope") }) }));
      expect(() => a.toPresentation!(a.generateQuestion(1, 1), "en")).toThrow(
        /missing string key "nope" in add-small strings.en/,
      );
      expect(() => a.toPresentation!(a.generateQuestion(1, 1), "fr")).toThrow(/strings.fr/);
    });

    it("does not resolve inherited object keys", () => {
      const a = defineActivity(numericDefinition({ present: (_q, t) => ({ prompt: t("toString") }) }));
      expect(() => a.toPresentation!(a.generateQuestion(1, 1))).toThrow(/missing string key/);
    });

    it("throws on a missing variable", () => {
      const a = defineActivity(numericDefinition({ present: (_q, t) => ({ prompt: t("prompt", { a: 1 }) }) }));
      expect(() => a.toPresentation!(a.generateQuestion(1, 1))).toThrow(/missing variable "b"/);
      const none = defineActivity(numericDefinition({ present: (_q, t) => ({ prompt: t("prompt") }) }));
      expect(() => none.toPresentation!(none.generateQuestion(1, 1))).toThrow(/missing variable "a"/);
    });

    it("lets present override the correct answer and attach a scene", () => {
      const scene = { type: "number-line", min: 0, max: 10, step: 1, marked: [] } as unknown as Scene;
      const a = defineActivity(numericDefinition({ present: () => ({ prompt: "p", correctAnswer: 42, scene }) }));
      const r = a.toPresentation!(a.generateQuestion(1, 1));
      expect(r.correctAnswer).toBe(42);
      expect(r.presentation).toMatchObject({ kind: "equation", scene });
    });
  });

  describe("answer checking", () => {
    it("numeric: exact match against correctValue", () => {
      const a = numericActivity();
      const q = a.generateQuestion(1, 3);
      expect(a.validateAnswer(q, q.correctValue)).toEqual({ correct: true });
      expect(a.validateAnswer(q, q.correctValue! + 1)).toEqual({ correct: false });
      expect(() => a.validateAnswer({ id: "x", grade: 1, competencyId: "c" }, 1)).toThrow(/no correctValue/);
    });

    it("choice: shuffles options with the seed, tracked by id, and checks the chosen id", () => {
      const a = choiceActivity();
      const orders = new Set(Array.from({ length: 20 }, (_, i) => a.generateQuestion(1, i).optionIds!.join()));
      expect(orders.size).toBeGreaterThan(1);
      const q = a.generateQuestion(1, 4);
      expect(a.generateQuestion(1, 4).optionIds).toEqual(q.optionIds);
      expect([...q.optionIds!].sort()).toEqual(["right", "wrong1", "wrong2"]);
      expect(a.validateAnswer(q, "right").correct).toBe(true);
      expect(a.validateAnswer(q, "wrong1").correct).toBe(false);
      const r = a.toPresentation!(q);
      expect(r.correctAnswer).toBe("right");
      expect(r.presentation).toMatchObject({ kind: "choice", prompt: `Pick ${q.n as number}` });
      expect(() => a.validateAnswer({ id: "x", grade: 1, competencyId: "c" }, "a")).toThrow(/no correctId/);
    });

    it("choice with no options leaves them empty", () => {
      const a = defineActivity(choiceDefinition({ generate: () => ({ correctId: "a" }), present: () => ({ prompt: "p" }) }));
      expect(a.toPresentation!(a.generateQuestion(1, 1)).presentation).toMatchObject({ options: [] });
    });

    it("a custom check overrides the format", () => {
      const a = defineActivity(numericDefinition({ check: (q, answer) => Number(answer) >= (q.correctValue as number) }));
      const q = a.generateQuestion(1, 3);
      expect(a.validateAnswer(q, q.correctValue! + 5).correct).toBe(true);
      expect(a.validateAnswer(q, 0).correct).toBe(false);
    });
  });

  describe("createMasterySignal", () => {
    it("returns the shared MasterySignal shape", () => {
      const a = numericActivity();
      const q = a.generateQuestion(2, 3);
      expect(a.createMasterySignal(q, false, 1200, 1000, 5, "wrong-answer")).toEqual({
        competencyId: "c-add",
        grade: 2,
        correct: false,
        timeMs: 1200,
        timestamp: 1000,
        questionId: q.id,
        correctAnswer: q.correctValue,
        submittedAnswer: 5,
        endReason: "wrong-answer",
      });
      expect(a.createMasterySignal(q, true, 1, 2, 5)).not.toHaveProperty("endReason");
    });
  });

  it("exposes the strings it was defined with", () => {
    expect(numericActivity().strings).toBe(strings);
  });
});

describe("preschool tier", () => {
  it("offers \"P\", keeps it as the grade and generates at tier 0", () => {
    const a = defineActivity(numericDefinition({ manifest: { ...numericManifest, tiers: ["P", 1] } }));
    const q = a.generateQuestion("P" as never, 1);
    expect(q.grade).toBe("P");
    expect(q.id).toBe("add-small-P-1");
    expect(() => a.generateQuestion("Q" as never, 1)).toThrow(/not offered/);
  });
});

describe("idPart", () => {
  it("inserts the variant label in the question id", () => {
    const a = defineActivity(numericDefinition({ generate: () => ({ idPart: "sub", correctValue: 1 }) }));
    expect(a.generateQuestion(1, 7).id).toBe("add-small-sub-1-7");
  });
});

describe("mixed presentation kind", () => {
  it("lets a choice activity show an equation question", () => {
    const a = defineActivity(
      choiceDefinition({ present: (q, t) => ({ ...choiceDefinition().present(q, t), kind: "equation", correctAnswer: 3 }) }),
    );
    const out = a.toPresentation!(a.generateQuestion(1, 1), "en");
    expect(out.presentation.kind).toBe("equation");
    expect(out.correctAnswer).toBe(3);
    const b = defineActivity(numericDefinition({ present: (q, t) => ({ ...numericDefinition().present(q, t), kind: "choice", options: [] }) }));
    expect(b.toPresentation!(b.generateQuestion(1, 1), "en").presentation.kind).toBe("choice");
  });
});

describe("unique sessions", () => {
  it("redraws until each question differs, and fails when the pool is too small", () => {
    const small = defineActivity(numericDefinition({ generate: (_tier, rng) => ({ correctValue: 1 + Math.floor(rng() * 12), a: 1, b: 1 }), unique: (q) => String(q.correctValue) }));
    const values = small.createSession(1, 5, { questionCount: 10 }).questions.map((q) => q.correctValue);
    expect(new Set(values).size).toBe(10);
    const byText = defineActivity(numericDefinition({ generate: (_tier, rng) => ({ a: 1 + Math.floor(rng() * 20), b: 1, correctValue: 2 }), unique: true }));
    expect(new Set(byText.createSession(1, 5, { questionCount: 10 }).questions.map((q) => q.a)).size).toBe(10);
    const tiny = defineActivity(numericDefinition({ generate: () => ({ a: 1, b: 1, correctValue: 2 }), unique: true }));
    expect(() => tiny.createSession(1, 5, { questionCount: 10 })).toThrow(/not enough distinct/);
    const off = defineActivity(numericDefinition({ unique: false }));
    expect(off.createSession(1, 5, { questionCount: 10 }).questions).toHaveLength(10);
  });
});
