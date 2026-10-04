import { afterEach, describe, expect, it } from "vitest";

import { MATH_SKILL_GROUPS, mathSkillGroupForBullet, mergeSkillGroupRows } from "./skillGroups.js";
import type { SyllabusRow } from "./subjectSyllabus.js";
import { setPrerenderSkillReferenceIds } from "./topics.js";

const IDS = ["PK.NUM.1", "PK.NUM.2", "PK.NUM.3", "K.NUM.1", "K.NUM.13"];

function row(id: string, status: SyllabusRow["statusLabel"], correct = 0, total = 0): SyllabusRow {
  return {
    id,
    topic: "numbers",
    label: id,
    statusLabel: status,
    statusIcon: status === "Passed" ? "✓" : "○",
    ...(total > 0 ? { score: { correct, total, percentage: (100 * correct) / total } } : {}),
    activities: [{ key: `act-${id}`, icon: "x", label: id, onSelect: () => {} }],
    allowRandom: false,
  };
}

describe("skill groups", () => {
  afterEach(() => setPrerenderSkillReferenceIds({}));

  it("never lists a reference row in two groups", () => {
    const all = MATH_SKILL_GROUPS.flatMap((g) => g.referenceIds);
    expect(new Set(all).size).toBe(all.length);
  });

  it("finds the group of a bullet by its reference id", () => {
    setPrerenderSkillReferenceIds({ P: IDS });
    expect(mathSkillGroupForBullet("P", 1)?.slug).toBe("count-a-set");
    expect(mathSkillGroupForBullet("P", 4)).toBeUndefined();
  });

  it("merges members into one row at the first member's position", () => {
    setPrerenderSkillReferenceIds({ P: IDS });
    const rows = [
      row("a", "Passed", 4, 5),
      row("b", "Not yet", 1, 5),
      row("c", "Passed", 5, 5),
      row("d", "Passed", 5, 5),
      row("zero", "Not yet"),
    ];
    const merged = mergeSkillGroupRows(rows, "P", "en");
    expect(merged.map((r) => r.id)).toEqual(["count-in-order", "count-a-set", "zero"]);
    const countSet = merged[1]!;
    expect(countSet.statusLabel).toBe("Not yet");
    expect(countSet.score).toMatchObject({ correct: 6, total: 10 });
    expect(countSet.activities.map((a) => a.key)).toEqual(["act-b", "act-c"]);
  });

  it("is Passed only when every member passed", () => {
    setPrerenderSkillReferenceIds({ P: IDS });
    const merged = mergeSkillGroupRows(
      [row("a", "Passed"), row("b", "Passed"), row("c", "Passed"), row("d", "Passed"), row("z", "Passed")],
      "P",
      "fr",
    );
    expect(merged.every((r) => r.statusLabel === "Passed")).toBe(true);
    expect(merged[0]?.title).toBe("Compter dans l'ordre");
  });
});
