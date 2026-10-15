import { describe, expect, it } from "vitest";

import { migrations, type MigrationContext } from "./migrations.js";
import { parseChildExport } from "./parse.js";

const ctx: MigrationContext = {
  resolveSubjectId: (id) => (id === "unknown" ? undefined : "ns"),
  resolveCompetencyIds: () => [],
};

function step(from: number) {
  const found = migrations.find((m) => m.fromVersion === from);
  if (!found) throw new Error("no step");
  return found;
}

function signal(over: Record<string, unknown> = {}) {
  return {
    competencyId: "c1",
    grade: 1,
    correct: true,
    timestamp: 1000,
    questionId: "q",
    correctAnswer: 1,
    submittedAnswer: 1,
    ...over,
  };
}

describe("3 -> 4 replay edge cases", () => {
  it("drops incomplete/unresolvable signals, caps at 50 answers and 50 attempts, freezes old months", () => {
    const signals: Record<string, unknown>[] = [
      signal({ competencyId: undefined }),
      signal({ competencyId: "unknown", timestamp: 5 }),
      signal({ correctAnswer: true }),
      signal({ submittedAnswer: {} }),
    ];
    for (let i = 0; i < 55; i += 1) {
      signals.push(signal({ timestamp: 1_000_000 + i, questionId: `q${i}`, correct: i % 2 === 0 }));
    }
    // same timestamp, differing ids: exercises the tie-break comparator
    for (let i = 0; i < 3; i += 1) signals.push(signal({ timestamp: 1_000_000, questionId: `t${i}` }));
    signals.push(signal({ timestamp: 1_000_000 + 40 * 86_400_000, questionId: "later", correct: false }));
    const out = step(3).migrate({ profile: { id: "kid" }, masterySignals: signals }, ctx) as {
      recentAnswers: unknown[];
      monthlyScores: { isFrozen: boolean; attemptsCount: number; childId: string }[];
      masterySignals?: unknown;
    };
    expect(out.masterySignals).toBeUndefined();
    expect(out.recentAnswers).toHaveLength(50);
    expect(out.monthlyScores.length).toBeGreaterThanOrEqual(2);
    expect(out.monthlyScores[0]?.isFrozen).toBe(true);
    expect(out.monthlyScores[0]?.attemptsCount).toBe(50);
    expect(out.monthlyScores.every((s) => s.childId === "kid")).toBe(true);
  });
});

describe("4 -> 5 migration", () => {
  const rows = [{ id: "a", competencyId: "old.unmapped.id" }];
  it("keeps rows and unmapped ids as-is", () => {
    const out = step(4).migrate({ recentAnswers: rows, monthlyScores: [] }, ctx) as { recentAnswers: unknown[] };
    expect(out.recentAnswers).toEqual(rows);
  });
  it("is idempotent", () => {
    const once = step(4).migrate({ recentAnswers: rows }, ctx);
    expect(step(4).migrate(once, ctx)).toEqual(once);
  });
  it("passes through a non-array recentAnswers untouched", () => {
    const out = step(4).migrate({ recentAnswers: "bad" }, ctx) as { recentAnswers: unknown };
    expect(out.recentAnswers).toBe("bad");
  });
});

describe("parseChildExport default resolvers", () => {
  it("default resolveSubjectId drops v3 signals; default resolveCompetencyIds returns []", () => {
    const v3 = {
      schemaVersion: 3,
      exportedAt: 1,
      profile: { id: "k", alias: "A", createdAt: 1, currentGrade: null },
      masterySignals: [signal()],
    };
    const res = parseChildExport(v3);
    expect(res.ok && res.data.recentAnswers).toEqual([]);

    const original = step(4).migrate;
    let seen: readonly string[] | undefined;
    step(4).migrate = (data, context) => {
      seen = context.resolveCompetencyIds("x");
      return original(data, context);
    };
    try {
      parseChildExport({ ...v3, schemaVersion: 4, recentAnswers: [], monthlyScores: [] });
    } finally {
      step(4).migrate = original;
    }
    expect(seen).toEqual([]);
  });
});
