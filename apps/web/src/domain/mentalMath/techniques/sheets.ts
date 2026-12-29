import { displayAnswer } from "./answer.js";
import { getSlotById, techniquesBefore } from "./catalogue.js";
import { GENERATORS } from "./generators.js";
import type { TechniqueQuestion } from "./lesson.js";
import { hashSeed, mulberry32, shuffle, type Rand } from "./shared.js";

export const SHEET_COUNT = 100;
export const DRILL_LENGTHS = [10, 20, 30] as const;
const MAX_ATTEMPTS = 40;

/** A sheet question: the answers page shows `answerLabel` (the letter for multiple choice, else the answer). */
export interface SheetQuestion extends TechniqueQuestion {
  answerLabel: string;
}

/** Technique ids a lesson id draws from: itself for a technique, every earlier technique for a review. */
export function sourceTechniqueIds(lessonId: string): string[] {
  const def = getSlotById(lessonId);
  if (!def) throw new Error(`Unknown lesson ${lessonId}`);
  if (def.kind === "review") return techniquesBefore(def.slot).map((t) => t.id);
  return [def.techniqueId!];
}

function draw(ids: string[], count: number, rand: Rand): TechniqueQuestion[] {
  const seen = new Set<string>();
  const out: TechniqueQuestion[] = [];
  let misses = 0;
  const limit = ids.length * MAX_ATTEMPTS;
  while (out.length < count && misses < limit) {
    const id = ids[out.length % ids.length]!;
    const gen = GENERATORS[id];
    if (!gen) throw new Error(`No generator for technique ${id}`);
    const q = gen(rand);
    if (seen.has(q.expression)) {
      misses++;
      continue;
    }
    seen.add(q.expression);
    out.push({ techniqueId: id, ...q });
  }
  if (out.length === 0) return out;
  // Fewer distinct questions than asked: repeat from a reshuffle.
  const pool = [...out];
  while (out.length < count) out.push(...shuffle(pool, rand));
  return out.slice(0, count);
}

function questions(lessonId: string, seed: string, count: number): TechniqueQuestion[] {
  const rand = mulberry32(hashSeed(`mathTipsSheet|${lessonId}|${seed}`));
  const ids = sourceTechniqueIds(lessonId);
  const drawn = draw(ids, count, rand);
  return ids.length > 1 ? shuffle(drawn, rand) : drawn;
}

/** Letter (A, B, C...) of the right choice, or the displayed answer for typed questions. */
function labelOf(q: TechniqueQuestion): string {
  if (!q.choices) return displayAnswer(q);
  const i = q.choices.indexOf(displayAnswer(q));
  return i < 0 ? displayAnswer(q) : String.fromCharCode(65 + i);
}

/** Deterministic printable sheet for a lesson id (technique id or `review-<n>`). Reviews mix all earlier techniques. */
export function generateTechniqueSheet(lessonId: string, seed: string, count = SHEET_COUNT): SheetQuestion[] {
  return questions(lessonId, seed, count).map((q) => ({ ...q, answerLabel: labelOf(q) }));
}

/** Deterministic drill run for a lesson id (reviews mix all earlier techniques). */
export function generateDrill(lessonId: string, seed: string, count: number): TechniqueQuestion[] {
  return questions(lessonId, `drill|${seed}`, count);
}
