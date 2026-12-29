import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { computeGradeMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { childStorageKey } from "@learncoreskills/profiles";
import { beforeEach, describe, expect, it } from "vitest";

import { getChildAnswers } from "../src/answered-questions.js";
import { META_STORE, openDatabase } from "../src/database.js";
import { migrateFromLocalStorageIfNeeded } from "../src/migrate-from-local-storage.js";

// 093 G6 / T019: frozen snapshots of saved progress (legacy localStorage shape, some with the old `tier` key).
// After the migration into progress-store, mastery must be identical to the mastery computed from the legacy
// signals, and to the numbers frozen in the fixture. Changing mastery or the store must not change a child's
// saved result; if it does on purpose, the fixture's expectedMastery is updated in the same reviewed change.

interface Fixture {
  description: string;
  children: { id: string; signals: Record<string, unknown>[] }[];
  expectedMastery: Record<string, Record<string, { percentage: number | "not-started"; mastered: boolean; attemptsConsidered: number }>>;
}

const DIR = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "saved-progress");
const FILES = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();

beforeEach(async () => {
  const db = await openDatabase();
  const tx = db.transaction(META_STORE, "readwrite");
  tx.objectStore(META_STORE).delete("localStorageMigration");
  tx.objectStore(META_STORE).delete("signalsV2Migration");
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
});

function memoryStore(): Storage {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, removeItem: (k: string) => void map.delete(k), setItem: (k: string, v: string) => void map.set(k, v) } as Storage;
}

/** What the app did before the store existed: the old `tier` key is the grade. */
const asSignal = (raw: Record<string, unknown>): MasterySignal => {
  const { tier, ...rest } = raw;
  return (typeof tier === "number" && typeof raw["grade"] !== "number" ? { ...rest, grade: tier } : raw) as unknown as MasterySignal;
};

describe("saved-progress fixtures (G6)", () => {
  it("has several profile shapes", () => {
    expect(FILES.length).toBeGreaterThanOrEqual(6);
  });

  for (const file of FILES) {
    it(`${file}: mastery is identical before and after migration, and equals the frozen numbers`, async () => {
      const fixture = JSON.parse(readFileSync(join(DIR, file), "utf8")) as Fixture;
      const store = memoryStore();
      // Child ids are made unique per file because the fake IndexedDB persists across tests.
      const suffix = `-${file.replace(".json", "")}`;
      const ids = fixture.children.map((c) => c.id + suffix);
      store.setItem("learncoreskills.profiles", JSON.stringify({ children: ids.map((id) => ({ id, alias: id, createdAt: 0, currentGrade: null })), activeChildId: ids[0] }));
      fixture.children.forEach((c, i) => store.setItem(childStorageKey(ids[i]!, "mastery-signals"), JSON.stringify(c.signals)));

      await migrateFromLocalStorageIfNeeded(() => "math", store);

      for (const [i, child] of fixture.children.entries()) {
        const before = child.signals.map(asSignal);
        const after = (await getChildAnswers(ids[i]!)).map(
          (e): MasterySignal => ({ competencyId: e.competencyId, grade: e.grade, correct: e.correct, timeMs: e.timeTakenMs ?? 0, timestamp: e.timestamp, questionId: e.questionId, correctAnswer: e.correctAnswer, submittedAnswer: e.submittedAnswer }),
        );
        const expected = fixture.expectedMastery[child.id]!;
        for (const [key, frozen] of Object.entries(expected)) {
          const [competencyId, grade] = key.split("|") as [string, string];
          const was = computeGradeMastery(before, competencyId, Number(grade));
          const now = computeGradeMastery(after, competencyId, Number(grade));
          expect(now, `${file} ${child.id} ${key}`).toEqual(was);
          expect({ percentage: now.percentage, mastered: now.mastered, attemptsConsidered: now.attemptsConsidered }, `${file} ${child.id} ${key} frozen`).toEqual(frozen);
        }
      }
    });
  }

  it("a changed mastery rule would be caught (negative control)", () => {
    const fixture = JSON.parse(readFileSync(join(DIR, "g2-steady.json"), "utf8")) as Fixture;
    const signals = fixture.children[0]!.signals.map(asSignal);
    const flipped = signals.map((s) => ({ ...s, correct: !s.correct }));
    expect(computeGradeMastery(flipped, "addition", 2).mastered).not.toBe(fixture.expectedMastery["c-g2"]!["addition|2"]!.mastered);
  });
});
