import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import mathSubjectEntry from "@learncoreskills/subject-math";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { exercises, type ExerciseDefinition } from "../session/exerciseRegistry.js";
import { seedSubjectForTests } from "../session/subjectLoader.js";

import { creditSignalsThroughAliasMap, loadedAliasMap } from "./aliasMap.js";
import { addProgress, EMPTY_PROGRESS, progressPercent, summarizeRows } from "./progress.js";
import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { buildMathematicsSyllabusGrade } from "./syllabus.js";
import { syllabusSkillsForTier } from "./syllabusSkills.js";

// A small self-contained syllabus + alias map (the app consumes the subject as a vendored tarball, so
// these tests do not depend on its current content). Old competency ids stay on the activities.
const TIERS: SkillsFrameworkTier[] = ["K", "G3"];
const loc = (text: string) => ({ en: text, fr: text });
const link = (slug: string, exerciseKey: string, role: "primary" | "reuse" = "primary") => ({ slug, role, status: "built", exerciseKey });
const planned = (slug: string) => ({ slug, role: "primary", status: "planned", idea: loc("idea") });
const skill = (id: string, level: string, activities: unknown[]) => ({
  id, level, topic: "NS", title: loc(id), description: loc(id), activities,
});
const FAKE_SYLLABUS = {
  topics: [{ code: "NS", group: "number", name: loc("NS"), description: loc("NS") }],
  levels: [],
  skills: [
    skill("K-NS-1", "K", [link("k-a", "k-a"), link("k-b", "k-b")]),
    skill("K-NS-2", "K", [planned("k-later")]),
    skill("G3-NS-1", "G3", [link("g3-a", "g3-a"), link("g3-b", "g3-b")]),
    skill("G3-NS-2", "G3", [link("g3-b", "g3-b", "reuse"), link("g3-c", "g3-c")]),
    skill("G3-NS-3", "G3", [planned("g3-later")]),
  ],
};
const FAKE_ALIAS_MAP = {
  "math.old.k-a": ["math.skill.k-ns-1"],
  "math.old.k-b": ["math.skill.k-ns-1"],
  "math.addition.baseline-concrete": ["math.skill.k-ns-1"],
  "math.old.g3-a": ["math.skill.g3-ns-1"],
  "math.old.g3-b": ["math.skill.g3-ns-1", "math.skill.g3-ns-2"],
  "math.old.g3-c": ["math.skill.g3-ns-2"],
};
const OLD_IDS: Record<string, string> = { "k-a": "math.old.k-a", "k-b": "math.old.k-b", "g3-a": "math.old.g3-a", "g3-b": "math.old.g3-b", "g3-c": "math.old.g3-c" };
const competencies: Competency[] = Object.values(OLD_IDS).map((id) => ({
  id, nameKey: id, descriptionKey: id, subjectId: "mathematics", targetGrade: 1, gradeCount: 5, prerequisiteIds: [],
  scoreInputs: [{ kind: "activity" as const, id }],
}));

const added: ExerciseDefinition[] = [];
beforeEach(async () => {
  const mod = await mathSubjectEntry();
  await mod.register();
  seedSubjectForTests("math", { ...mod, syllabus: FAKE_SYLLABUS, aliasMap: FAKE_ALIAS_MAP } as unknown as typeof mod);
  for (const [key, id] of Object.entries(OLD_IDS)) {
    const stub = { key, competencies: [{ id }], label: key, icon: "x" } as unknown as ExerciseDefinition;
    exercises.push(stub);
    added.push(stub);
  }
});
afterEach(() => {
  for (const stub of added.splice(0)) exercises.splice(exercises.indexOf(stub), 1);
});

function masteredSignals(exerciseKey: string): MasterySignal[] {
  const competencyId = OLD_IDS[exerciseKey] ?? "";
  return Array.from({ length: 20 }, (_, i) => ({
    competencyId, activityKey: exerciseKey, grade: 1, correct: true, timeMs: 1000, timestamp: i + 1,
    questionId: `${exerciseKey}-${i}`, correctAnswer: 1, submittedAnswer: 1,
  }));
}

const PROFILES: Record<string, string[]> = {
  "preschool-only": ["k-a", "k-b"],
  "G3 mid-way": ["g3-a", "g3-b"],
  mixed: ["k-a", "g3-b", "g3-c"],
};

function rowsFor(signals: MasterySignal[]) {
  return TIERS.flatMap((tier) => buildMathematicsSyllabusGrade(signals, competencies, tier, () => {}).rows);
}

describe("SC-003: skill mastery is backed by real answers (057 T036)", () => {
  for (const [name, keys] of Object.entries(PROFILES)) {
    it(`${name}: every mastered activity credits at least one skill`, () => {
      expect(keys.length).toBeGreaterThan(0);
      const signals = keys.flatMap(masteredSignals);
      const rows = rowsFor(signals);
      for (const key of keys) {
        const credited = rows.filter((row) => {
          const skill = TIERS.flatMap((tier) => syllabusSkillsForTier(tier)).find((s) => s.id === row.skillId);
          return skill?.builtExerciseKeys.includes(key) === true && (row.score?.percentage ?? 0) > 0;
        });
        expect(credited.length, key).toBeGreaterThanOrEqual(1);
      }
    });

    it(`${name}: no skill shows mastery beyond what its answered activities support`, () => {
      const chosen = new Set(keys);
      const signals = keys.flatMap(masteredSignals);
      for (const tier of TIERS) {
        const skills = syllabusSkillsForTier(tier);
        const rows = buildMathematicsSyllabusGrade(signals, competencies, tier, () => {}).rows;
        for (const row of rows) {
          const skill = skills.find((s) => s.id === row.skillId);
          const own = skill?.builtExerciseKeys ?? [];
          const answered = own.filter((key) => chosen.has(key));
          if (answered.length === 0) {
            expect(row.score, `${row.skillId} has no answers`).toBeUndefined();
            expect(row.statusLabel, row.skillId).not.toBe("Passed");
          } else {
            const ceiling = (answered.length / own.length) * 100;
            expect(row.score?.percentage ?? 0, row.skillId).toBeLessThanOrEqual(ceiling + 1e-6);
          }
        }
      }
    });
  }

  it("legacy baseline-* ids credit only the skills they map to, never more correct answers than were given", () => {
    const map = loadedAliasMap();
    const baselineIds = Object.keys(map).filter((id) => id.includes(".baseline-"));
    expect(baselineIds.length).toBeGreaterThan(0);
    const signals: MasterySignal[] = baselineIds.flatMap((competencyId, idx) =>
      Array.from({ length: 4 }, (_, i) => ({
        competencyId,
        grade: 1,
        correct: i < 3,
        timeMs: 1,
        timestamp: idx * 10 + i,
        questionId: `${competencyId}-${i}`,
        correctAnswer: 1,
        submittedAnswer: i < 3 ? 1 : 0,
      })),
    );
    const credited = creditSignalsThroughAliasMap(signals, map);
    const skillIds = new Set(baselineIds.flatMap((id) => [...(map[id] ?? [])]));
    for (const skillId of skillIds) {
      const sources = baselineIds.filter((id) => map[id]?.includes(skillId));
      const supported = signals.filter((s) => sources.includes(s.competencyId) && s.correct).length;
      const given = credited.filter((s) => s.competencyId === skillId && s.correct).length;
      expect(given, skillId).toBeLessThanOrEqual(supported);
    }
    // Nothing is credited outside the map.
    expect(credited.every((s) => baselineIds.includes(s.competencyId) || skillIds.has(s.competencyId))).toBe(true);
  });
});

describe("FR-011: skills with only planned activities (057 T035)", () => {
  it("are flagged 'no activities yet', not failed, and left out of the percentage", () => {
    const rows = rowsFor([]);
    const pending = rows.filter((row) => row.noActivitiesYet);
    expect(pending.length).toBeGreaterThan(0);
    for (const row of pending) {
      expect(row.statusLabel).toBe("Reference");
      expect(row.activities).toEqual([]);
    }
    const counts = summarizeRows(rows);
    expect(counts.notYet + counts.passed + (counts.noActivities ?? 0)).toBeLessThanOrEqual(counts.total);
  });

  it("does not drag a level's progress percentage down", () => {
    const base = { id: "r", label: "r", statusLabel: "Passed" as const, statusIcon: "✓" as const, activities: [], allowRandom: false, score: { correct: 1, total: 1, percentage: 100 } };
    const pending = { id: "p", label: "p", statusLabel: "Reference" as const, statusIcon: null, activities: [], allowRandom: false, noActivitiesYet: true as const };
    expect(progressPercent(summarizeRows([base, pending]))).toBe(100);
    expect(progressPercent(addProgress(EMPTY_PROGRESS, summarizeRows([base, pending])))).toBe(100);
  });

  it("skill labels (introduce-only, bridge, explore) never change status or progress", () => {
    const rowsBy = (label?: "introduce-only" | "bridge" | "explore") => [
      { id: "r", label: "r", statusLabel: "Not yet" as const, statusIcon: "○" as const, activities: [], allowRandom: false, ...(label !== undefined ? { skillLabel: label } : {}) },
    ];
    for (const label of ["introduce-only", "bridge", "explore"] as const) {
      expect(summarizeRows(rowsBy(label))).toEqual(summarizeRows(rowsBy()));
    }
  });
});
