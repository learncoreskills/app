import { describe, expect, it } from "vitest";

import {
  archetypeParams, baselineOf, compareToBaseline, createLearner, deadEndItems, defaultEngine, knowChance,
  play, raiseBaseline, simulate, simulateAb, unreachableSkills, DEFAULT_POLICY, type Engine, type SimSlice,
} from "../src/index.js";
import { SLICE, skill } from "./fixtures.js";

const run = (arch: Parameters<typeof archetypeParams>[0], seed = 1, slice = SLICE) =>
  play(slice, createLearner(archetypeParams(arch), seed), seed);

describe("learner model", () => {
  it("is deterministic for a seed", () => {
    expect(run("average", 5)).toEqual(run("average", 5));
  });
  it("ability raises the chance of a right answer, difficulty lowers it", () => {
    expect(knowChance(1, 2)).toBeGreaterThan(knowChance(0, 2));
    expect(knowChance(0, 3)).toBeLessThan(knowChance(0, 1));
  });
  it("strong learners succeed more than struggling ones", () => {
    const rate = (a: "strong" | "struggling") => {
      const e = run(a).events;
      return e.filter((x) => x.correct).length / e.length;
    };
    expect(rate("strong")).toBeGreaterThan(rate("struggling"));
  });
  it("slip makes a knowing child miss", () => {
    const sure = { ...archetypeParams("strong"), theta: 3, slip: 0, guess: 0 };
    const slippy = { ...sure, slip: 0.5 };
    const hits = (p: typeof sure) => {
      const l = createLearner(p, 3);
      let n = 0;
      for (let i = 0; i < 200; i++) {
        const item = skill("a").generate(1, i + 1);
        if (l(item, { day: 0, missStreak: 0, inSession: 0, probe: true })?.chosen === item.correctId) n++;
      }
      return n;
    };
    expect(hits(sure)).toBe(200);
    expect(hits(slippy)).toBeLessThan(150);
  });
  it("guess lets a clueless child hit sometimes", () => {
    const p = { ...archetypeParams("struggling"), theta: -9, slip: 0, guess: 0.5 };
    const l = createLearner(p, 4);
    let n = 0;
    for (let i = 0; i < 400; i++) {
      const item = skill("a").generate(1, i + 1);
      if (l(item, { day: 0, missStreak: 0, inSession: 0, probe: true })?.chosen === item.correctId) n++;
    }
    expect(n).toBeGreaterThan(140);
    expect(n).toBeLessThan(260);
  });
  it("forgetting lowers success after a gap, practice does not happen in probes", () => {
    const p = { ...archetypeParams("average"), theta: 2, slip: 0, guess: 0, forgetPerDay: 0.2 };
    const hits = (day: number) => {
      const l = createLearner(p, 9);
      l(skill("a").generate(1, 1), { day: 0, missStreak: 0, inSession: 0, probe: false });
      let n = 0;
      for (let i = 0; i < 300; i++) {
        const item = skill("a").generate(3, i + 1);
        if (l(item, { day, missStreak: 0, inSession: 0, probe: true })?.chosen === item.correctId) n++;
      }
      return n;
    };
    expect(hits(30)).toBeLessThan(hits(0));
  });
  it("attention ends a session and frustration makes the child give up", () => {
    const item = skill("a").generate(1, 1);
    const l = createLearner({ ...archetypeParams("average"), attention: 3 }, 1);
    expect(l(item, { day: 0, missStreak: 0, inSession: 3, probe: false })).toBeNull();
    expect(l(item, { day: 0, missStreak: 5, inSession: 0, probe: false })).toBeNull();
    expect(l(item, { day: 0, missStreak: 0, inSession: 0, probe: false })).not.toBeNull();
  });
  it("a misconception child picks the tagged decoy", () => {
    const p = { ...archetypeParams("misconception-forgot-to-double"), theta: -9, guess: 0 };
    const l = createLearner(p, 2);
    let tagged = 0;
    let wrong = 0;
    for (let i = 0; i < 200; i++) {
      const item = skill("a").generate(1, i + 1);
      const a = l(item, { day: 0, missStreak: 0, inSession: 0, probe: true })!;
      if (a.chosen !== item.correctId) {
        wrong++;
        if (item.misconceptions?.[a.chosen] === "forgot-to-double") tagged++;
      }
    }
    expect(tagged / wrong).toBeGreaterThan(0.7);
  });
});

describe("play (headless item stream)", () => {
  it("plays real items through the engine and the real mastery model", () => {
    const t = run("strong");
    expect(t.events.length).toBeGreaterThan(50);
    expect(t.events.every((e) => e.itemId.startsWith(e.skillId))).toBe(true);
    expect(t.allMasteredAt).not.toBeNull();
    expect(t.retention.d14).not.toBeNull();
  });
  it("respects prerequisite order", () => {
    const t = run("average");
    const first = (id: string) => t.events.findIndex((e) => e.skillId === id);
    expect(first("a")).toBe(0);
    if (first("b") >= 0) expect(first("b")).toBeGreaterThan(first("a"));
  });
  it("tags misconception answers in the trace", () => {
    const t = run("misconception-forgot-to-double", 7);
    expect(t.events.some((e) => e.misconception === "forgot-to-double")).toBe(true);
  });
});

describe("simulate", () => {
  const opt = { archetype: "average", seed: 1, learners: 12 } as const;
  it("is deterministic: same seed twice gives identical JSON (SC-8)", () => {
    expect(JSON.stringify(simulate(SLICE, opt))).toBe(JSON.stringify(simulate(SLICE, opt)));
  });
  it("different seeds differ", () => {
    expect(JSON.stringify(simulate(SLICE, opt))).not.toBe(JSON.stringify(simulate(SLICE, { ...opt, seed: 2 })));
  });
  it("healthy slice: converges, nothing dead or unreachable", () => {
    const r = simulate(SLICE, { ...opt, archetype: "strong" });
    expect(r.convergence).toBeGreaterThan(0.5);
    expect(r.deadEnds).toBe(0);
    expect(r.unreachable).toBe(0);
    expect(r.prereqViolations).toBe(0);
  });
  it("detects a dead-end item (right answer not offered)", () => {
    const broken: SimSlice = {
      ...SLICE,
      skills: [
        SLICE.skills[0]!,
        skill("b", ["a"], { generate: (tier, seed) => ({ ...skill("b").generate(tier, seed), correctId: "nope" }) }),
      ],
    };
    expect(deadEndItems(broken)[0]).toContain("right answer not offered");
    expect(simulate(broken, { ...opt, learners: 4 }).deadEnds).toBeGreaterThan(0);
  });
  it("detects an unreachable skill (missing prerequisite or cycle)", () => {
    const orphan: SimSlice = { ...SLICE, skills: [...SLICE.skills, skill("z", ["ghost"])] };
    expect(unreachableSkills(orphan)).toEqual(["z"]);
    const cycle: SimSlice = { ...SLICE, skills: [skill("x", ["y"]), skill("y", ["x"])] };
    expect(unreachableSkills(cycle).sort()).toEqual(["x", "y"]);
    expect(simulate(orphan, { ...opt, learners: 4 }).unreachable).toBeGreaterThan(0);
  });
  it("detects a skill whose hardest tier is never reached", () => {
    const flat: SimSlice = { ...SLICE, skills: [skill("a", [], { tiers: 3 })] };
    const r = simulate(flat, { ...opt, learners: 6, policy: { ...DEFAULT_POLICY, up: 6 } });
    expect(r.unreachableExamples.some((e) => e.endsWith(":3"))).toBe(true);
  });
  it("measures repetition when content repeats", () => {
    const same: SimSlice = {
      ...SLICE,
      skills: [skill("a", [], { generate: (tier, seed) => ({ ...skill("a").generate(tier, seed), key: "same" }) })],
    };
    expect(simulate(same, opt).repetition).toBeGreaterThan(0.5);
    expect(simulate(SLICE, opt).repetition).toBeLessThan(0.2);
  });
  it("measures prerequisite order violations of a bad engine", () => {
    const backwards: Engine = { next: (state) => ({ skillId: state.slice.skills.at(-1)!.id, tier: 1 }) };
    const r = simulate(SLICE, { ...opt, engine: backwards, learners: 3 });
    expect(r.prereqViolations).toBeGreaterThan(0);
  });
  it("reports a stuck engine as a dead end", () => {
    const stuck: Engine = { next: () => null };
    expect(simulate(SLICE, { ...opt, engine: stuck, learners: 3 }).deadEnds).toBe(3);
    expect(defaultEngine.next).toBeTypeOf("function");
  });
  it("A/B policies differ in outcome", () => {
    const ab = simulateAb(SLICE, { ...opt, learners: 10 }, DEFAULT_POLICY, { ...DEFAULT_POLICY, unlockAt: 1, window: 8 });
    expect(Object.keys(ab.delta)).toContain("convergence");
    expect(JSON.stringify(ab.a)).not.toBe(JSON.stringify(ab.b));
  });
});

describe("ratchet", () => {
  const base = baselineOf(simulate(SLICE, { archetype: "strong", seed: 1, learners: 10 }));
  it("passes an identical run", () => {
    expect(compareToBaseline(base, base).ok).toBe(true);
  });
  it("flags every regression", () => {
    const worse = { ...base, convergence: base.convergence - 0.3, deadEnds: base.deadEnds + 1, unreachable: 2, bandShare: base.bandShare - 0.2, prereqViolations: 4 };
    const r = compareToBaseline(base, worse);
    expect(r.ok).toBe(false);
    expect(r.regressions.length).toBe(5);
  });
  it("tolerates noise inside the slack and slower convergence under 5 %", () => {
    const s = { ...base, sessionsToMastery: 20 };
    expect(compareToBaseline(s, { ...s, sessionsToMastery: 20.9 }).ok).toBe(true);
    expect(compareToBaseline(s, { ...s, sessionsToMastery: 22 }).ok).toBe(false);
    expect(compareToBaseline(s, { ...s, sessionsToMastery: null }).ok).toBe(false);
  });
  it("raises the baseline only the good way", () => {
    const b = { ...base, convergence: 0.8, deadEnds: 2, sessionsToMastery: 20 };
    const raised = raiseBaseline(b, { ...b, convergence: 0.9, deadEnds: 3, sessionsToMastery: 18 });
    expect(raised.convergence).toBe(0.9);
    expect(raised.deadEnds).toBe(2);
    expect(raised.sessionsToMastery).toBe(18);
    expect(compareToBaseline(raised, raised).improvements).toEqual([]);
  });
});
