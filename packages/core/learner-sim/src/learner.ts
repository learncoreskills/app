import { createRng } from "./rng.js";
import type { LearnerFn, SimItem } from "./types.js";

/** Parameters of one synthetic child. */
export interface LearnerParams {
  /** Starting ability per skill (logit scale, 0 = average). */
  theta: number;
  /** Chance of a careless miss when the child knows the answer. */
  slip: number;
  /** Chance of a lucky hit when the child does not know (per-option guess is handled by the option count). */
  guess: number;
  /** Fraction of ability lost per day without practice on a skill. */
  forgetPerDay: number;
  /** Items the child answers before the session ends. */
  attention: number;
  /** Misses in a row after which the child gives up. */
  frustration: number;
  /** Ability gained per practised item. */
  learnRate: number;
  /** Misconception tag the child falls for (picked whenever a decoy carries it). */
  misconception?: string;
}

export const ARCHETYPES = ["strong", "average", "struggling", "distracted"] as const;
export type Archetype = (typeof ARCHETYPES)[number] | `misconception-${string}`;

const BASE: Record<(typeof ARCHETYPES)[number], LearnerParams> = {
  strong: { theta: 1.2, slip: 0.03, guess: 0.1, forgetPerDay: 0.01, attention: 40, frustration: 6, learnRate: 0.16 },
  average: { theta: 0, slip: 0.06, guess: 0.1, forgetPerDay: 0.02, attention: 25, frustration: 5, learnRate: 0.12 },
  struggling: { theta: -1, slip: 0.1, guess: 0.15, forgetPerDay: 0.04, attention: 18, frustration: 4, learnRate: 0.08 },
  distracted: { theta: 0.3, slip: 0.2, guess: 0.15, forgetPerDay: 0.03, attention: 12, frustration: 5, learnRate: 0.1 },
};

/** Parameters of an archetype; `misconception-<tag>` is an average child who falls for that tag. */
export function archetypeParams(archetype: Archetype): LearnerParams {
  if (archetype.startsWith("misconception-")) {
    return { ...BASE.average, misconception: archetype.slice("misconception-".length) };
  }
  const base = BASE[archetype as (typeof ARCHETYPES)[number]];
  if (base === undefined) throw new Error(`unknown archetype ${archetype}`);
  return { ...base };
}

const THETA_MAX = 3;
const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
/** Difficulty of a tier on the ability scale: tier 1 easy, 2 average, 3 hard. */
export const tierDifficulty = (tier: number): number => (tier - 2) * 1.2;

/** Chance a child with these parameters and ability gets a (non-guessed) item of this tier right. */
export function knowChance(theta: number, tier: number): number {
  return sigmoid(2 * (theta - tierDifficulty(tier)));
}

/**
 * A stateful child: the closure remembers ability per skill, when each skill was last practised and
 * misses in a row. Same params and seed give the same answers.
 */
export function createLearner(params: LearnerParams, seed: number): LearnerFn {
  const rng = createRng(seed);
  const theta = new Map<string, number>();
  const lastDay = new Map<string, number>();
  return (item: SimItem, ctx) => {
    if (ctx.missStreak >= params.frustration && !ctx.probe) return null;
    if (ctx.inSession >= params.attention && !ctx.probe) return null;
    const base = theta.get(item.skillId) ?? params.theta;
    const gap = Math.max(0, ctx.day - (lastDay.get(item.skillId) ?? ctx.day));
    // Forgetting pulls ability toward the floor (not below the starting level minus 1).
    const floor = params.theta - 1;
    const effective = floor + (base - floor) * Math.exp(-params.forgetPerDay * gap);
    const pKnow = knowChance(effective, item.tier);
    const knows = rng() < pKnow;
    let correct: boolean;
    if (knows) correct = rng() >= params.slip;
    else correct = rng() < params.guess;
    let chosen = item.correctId;
    if (!correct) {
      const wrong = item.options.filter((o) => o !== item.correctId);
      const tagged =
        params.misconception === undefined
          ? undefined
          : wrong.find((o) => item.misconceptions?.[o] === params.misconception);
      const roll = rng();
      chosen =
        tagged !== undefined && roll < 0.8
          ? tagged
          : (wrong[Math.floor(rng() * wrong.length)] ?? item.correctId + "?");
    }
    if (!ctx.probe) {
      lastDay.set(item.skillId, ctx.day);
      const gain = params.learnRate * (correct ? 1 : 0.4) * (1 - effective / (THETA_MAX + 1));
      theta.set(item.skillId, Math.min(THETA_MAX, effective + gain));
    }
    return { chosen, timeMs: Math.round(4000 + 3000 * rng() + 1500 * item.tier) };
  };
}
