import { describe, expect, it } from "vitest";

import { emptyQuest } from "../storage/quest.js";
import { buildPayloadFromChildren, splitBackupPayload, type RestoredChild } from "./payload.js";
import { mergeSides, type SyncSide } from "./merge.js";

const profile = (id: string) => ({ id, alias: "Alex", createdAt: 1, currentGrade: null });
const answer = (id: string, timestamp: number, subjectId = "maths") => ({
  id,
  childId: "c1",
  subjectId,
  competencyId: "x",
  grade: 1,
  questionId: id,
  correctAnswer: 1,
  submittedAnswer: 1,
  correct: true,
  timestamp,
});

function child(
  id: string,
  extra: { quest?: unknown; answers?: unknown[]; tips?: string | null } = {},
): RestoredChild {
  return {
    parsed: {
      profile: profile(id),
      recentAnswers: (extra.answers ?? []) as never,
      monthlyScores: [],
      ...(extra.quest !== undefined && { quest: extra.quest }),
    },
    mathTips: extra.tips ?? null,
  };
}

const side = (savedAt: number, children: RestoredChild[]): SyncSide => ({ savedAt, children });
const byId = (children: RestoredChild[], id: string) => children.find((c) => c.parsed.profile.id === id)!;

describe("sync merge", () => {
  it("keeps the best stars and the union of friends from both devices", () => {
    const phone = { ...emptyQuest(), stars: { "G1/a": 2, "G1/b": 3 }, friends: ["science:float"] };
    const tablet = { ...emptyQuest(), stars: { "G1/a": 3 }, friends: ["science:sink"] };
    const result = mergeSides(side(1, [child("c1", { quest: phone })]), side(2, [child("c1", { quest: tablet })]));
    const quest = byId(result.children, "c1").parsed.quest as ReturnType<typeof emptyQuest>;
    expect(quest.stars).toEqual({ "G1/a": 3, "G1/b": 3 });
    expect(quest.friends).toEqual(["science:float", "science:sink"]);
  });

  it("takes the newer copy's captain and crew, and the best look", () => {
    const old = { ...emptyQuest(), friends: ["science:float"], crew: ["science:float"], look: 2 as const, timer: true };
    const fresh = { ...emptyQuest(), friends: ["science:float"], crew: [], look: 4 as const, timer: false };
    const result = mergeSides(side(1, [child("c1", { quest: old })]), side(9, [child("c1", { quest: fresh })]));
    const quest = byId(result.children, "c1").parsed.quest as ReturnType<typeof emptyQuest>;
    expect(quest.timer).toBe(false);
    expect(quest.look).toBe(4);
    expect(quest.crew).toEqual([]);
  });

  it("gives the same result whichever device is merged first", () => {
    const a = side(5, [child("c1", { quest: { ...emptyQuest(), stars: { "G1/a": 1 } }, answers: [answer("q1", 10)] }), child("c2")]);
    const b = side(5, [child("c1", { quest: { ...emptyQuest(), stars: { "G1/a": 2 } }, answers: [answer("q2", 20)] }), child("c3")]);
    // remoteOnly depends on which copy is "local", so only the merged children must match.
    expect(mergeSides(a, b).children).toEqual(mergeSides(b, a).children);
    const c = side(7, [child("c1", { tips: JSON.stringify({ version: 1, lessons: { "count-on": { bestAccuracy: 0.8, bestAvgSeconds: 4, stars: 1 } } }) })]);
    const d = side(3, [child("c1", { tips: JSON.stringify({ version: 1, lessons: { "count-on": { bestAccuracy: 0.9, bestAvgSeconds: 2, stars: 2 } } }) })]);
    expect(mergeSides(c, d).children).toEqual(mergeSides(d, c).children);
  });

  it("lists a child that only the saved copy holds as remote-only, and keeps it in the result", () => {
    const result = mergeSides(side(1, [child("c1")]), side(2, [child("c1"), child("c2")]));
    expect(result.remoteOnly).toEqual(["c2"]);
    expect(result.children.map((c) => c.parsed.profile.id)).toEqual(["c1", "c2"]);
    expect(mergeSides(side(2, [child("c1"), child("c2")]), side(1, [child("c1")])).remoteOnly).toEqual([]);
  });

  it("keeps only the 50 most recent answers per subject, and no duplicates", () => {
    const many = Array.from({ length: 60 }, (_, i) => answer(`m${i}`, i));
    const other = Array.from({ length: 5 }, (_, i) => answer(`s${i}`, i, "science"));
    const result = mergeSides(side(1, [child("c1", { answers: many })]), side(2, [child("c1", { answers: [...many.slice(0, 3), ...other] })]));
    const kept = byId(result.children, "c1").parsed.recentAnswers;
    expect(kept.filter((a) => a.subjectId === "maths")).toHaveLength(50);
    expect(kept.filter((a) => a.subjectId === "science")).toHaveLength(5);
    expect(new Set(kept.map((a) => a.id)).size).toBe(kept.length);
  });

  it("leaves quest out when neither copy has one", () => {
    const result = mergeSides(side(1, [child("c1")]), side(2, [child("c1")]));
    expect(byId(result.children, "c1").parsed).not.toHaveProperty("quest");
  });

  it("round-trips through the payload format", () => {
    const merged = mergeSides(side(1, [child("c1", { quest: emptyQuest(), tips: '{"version":1,"lessons":{}}' })]), side(1, [])).children;
    const split = splitBackupPayload(buildPayloadFromChildren(merged, 42));
    expect(split.ok).toBe(true);
    if (!split.ok) return;
    expect(split.savedAt).toBe(42);
    expect(split.children.map((c) => c.parsed.profile.id)).toEqual(["c1"]);
    expect(split.children[0]!.mathTips).toBe('{"version":1,"lessons":{}}');
  });

  it("reads an older payload without savedAt as saved at 0", () => {
    const old = JSON.stringify({ v: 1, children: [] });
    expect(splitBackupPayload(old)).toEqual({ ok: true, savedAt: 0, children: [] });
  });
});
