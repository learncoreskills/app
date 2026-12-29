import { getSlot, techniquesBefore } from "./catalogue.js";
import { GENERATORS } from "./generators.js";
import { hashSeed, mulberry32, shuffle, type GeneratedQuestion, type Rand } from "./shared.js";

export interface TechniqueQuestion extends GeneratedQuestion {
  techniqueId: string;
}

export interface GeneratedLesson {
  slot: number;
  kind: "technique" | "review";
  /** Technique taught (technique lessons only). */
  techniqueId?: string;
  /** Worked example (technique lessons only). */
  learn?: TechniqueQuestion;
  /** 6 guided questions with the tip visible (empty for reviews). */
  guided: TechniqueQuestion[];
  /** 10 timed questions (technique) or 12 timed mixed questions (review). */
  speed: TechniqueQuestion[];
}

export const GUIDED_COUNT = 6;
export const SPEED_COUNT = 10;
export const REVIEW_COUNT = 12;
export const MAX_PER_TECHNIQUE_IN_REVIEW = 3;
const MAX_ATTEMPTS = 500;

/** Review weight of a technique: 4 - stars, never below 1. */
export function reviewWeight(stars: number): number {
  return Math.max(1, 4 - stars);
}

function drawUnique(techniqueId: string, rand: Rand, seen: Set<string>): TechniqueQuestion | undefined {
  const gen = GENERATORS[techniqueId];
  if (!gen) throw new Error(`No generator for technique ${techniqueId}`);
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const q = gen(rand);
    if (!seen.has(q.expression)) {
      seen.add(q.expression);
      return { techniqueId, ...q };
    }
  }
  return undefined;
}

function drawMany(techniqueId: string, count: number, rand: Rand, seen: Set<string>): TechniqueQuestion[] {
  const out: TechniqueQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const q = drawUnique(techniqueId, rand, seen);
    if (!q) throw new Error(`Technique ${techniqueId} cannot produce ${count} unique questions`);
    out.push(q);
  }
  return out;
}

function reviewQuestions(slot: number, rand: Rand, stars: Record<string, number>): TechniqueQuestion[] {
  let candidates = techniquesBefore(slot).map((t) => ({ id: t.id, weight: reviewWeight(stars[t.id] ?? 0) }));
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  const out: TechniqueQuestion[] = [];
  while (out.length < REVIEW_COUNT && candidates.length > 0) {
    const total = candidates.reduce((sum, c) => sum + c.weight, 0);
    let roll = rand() * total;
    let chosen = candidates[candidates.length - 1]!;
    for (const c of candidates) {
      roll -= c.weight;
      if (roll < 0) {
        chosen = c;
        break;
      }
    }
    const q = drawUnique(chosen.id, rand, seen);
    const used = (counts.get(chosen.id) ?? 0) + (q ? 1 : 0);
    if (q) {
      out.push(q);
      counts.set(chosen.id, used);
    }
    if (!q || used >= MAX_PER_TECHNIQUE_IN_REVIEW) candidates = candidates.filter((c) => c !== chosen);
  }
  return out;
}

/**
 * Deterministic lesson for a slot: the same (slot, seed, stars) always gives the same questions.
 * `stars` maps a technique id to its stars (0-3) and only weights review lessons.
 */
export function generateLesson(slot: number, seed: string, stars: Record<string, number> = {}): GeneratedLesson {
  const def = getSlot(slot);
  if (!def) throw new Error(`Unknown lesson slot ${slot}`);
  const rand = mulberry32(hashSeed(`mathTips|${slot}|${seed}`));
  if (def.kind === "review") {
    return { slot, kind: "review", guided: [], speed: shuffle(reviewQuestions(slot, rand, stars), rand) };
  }
  const id = def.techniqueId!;
  const seen = new Set<string>();
  const [learn] = drawMany(id, 1, rand, seen);
  const guided = drawMany(id, GUIDED_COUNT, rand, seen);
  const speed = drawMany(id, SPEED_COUNT, rand, seen);
  return { slot, kind: "technique", techniqueId: id, learn: learn!, guided, speed };
}
