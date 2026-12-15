import { archetypeParams, createLearner, type Archetype } from "./learner.js";
import { deadEndItems, traceMetrics, unreachableSkills, type TraceMetrics } from "./metrics.js";
import { DEFAULT_PLAY, play } from "./play.js";
import { deriveSeed } from "./rng.js";
import type { PlayOptions, SimSlice } from "./types.js";

export interface SimOptions extends Partial<PlayOptions> {
  archetype: Archetype;
  seed: number;
  /** Simulated children (spec default 200 for a slice, 50 for the 5-slice sample). */
  learners: number;
}

/** What one slice and archetype look like over a population. All numbers rounded so JSON is stable. */
export interface SimReport {
  slice: string;
  archetype: string;
  seed: number;
  learners: number;
  weeks: number;
  /** Share of children who mastered every skill within the weeks. */
  convergence: number;
  /** Mean sessions to master all skills, over children who did. */
  sessionsToMastery: number | null;
  masteredShare: number;
  bandShare: number;
  repetition: number;
  prereqViolations: number;
  retention14: number | null;
  retention30: number | null;
  /** Unanswerable items found by sampling plus children the engine left with nothing to play. */
  deadEnds: number;
  deadEndExamples: string[];
  /** Skills no prerequisite chain opens, plus `skill:tier` pairs no child ever saw. */
  unreachable: number;
  unreachableExamples: string[];
}

const r4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const mean = (xs: number[]): number | null => (xs.length === 0 ? null : r4(xs.reduce((a, b) => a + b, 0) / xs.length));

export function simulate(slice: SimSlice, options: SimOptions): SimReport {
  const play_: PlayOptions = { ...DEFAULT_PLAY, ...options };
  const metrics: TraceMetrics[] = [];
  for (let i = 0; i < options.learners; i++) {
    const seed = deriveSeed(options.seed, 10, i);
    const learner = createLearner(archetypeParams(options.archetype), seed);
    metrics.push(traceMetrics(slice, play(slice, learner, seed, play_)));
  }
  const converged = metrics.filter((m) => m.sessionsToMastery !== null);
  const deadItems = deadEndItems(slice);
  const stuck = metrics.filter((m) => m.stuck).length;
  const structural = unreachableSkills(slice);
  const seen = new Set(metrics.flatMap((m) => m.seen));
  const never: string[] = [];
  for (const skill of slice.skills) {
    if (structural.includes(skill.id)) continue;
    for (let tier = 1; tier <= skill.tiers; tier++) if (!seen.has(`${skill.id}:${tier}`)) never.push(`${skill.id}:${tier}`);
  }
  const unreachableAll = [...structural, ...never];
  const nonNull = (xs: (number | null)[]): number[] => xs.filter((x): x is number => x !== null);
  return {
    slice: slice.id,
    archetype: options.archetype,
    seed: options.seed,
    learners: options.learners,
    weeks: play_.weeks,
    convergence: r4(converged.length / Math.max(1, metrics.length)),
    sessionsToMastery: mean(nonNull(converged.map((m) => m.sessionsToMastery))),
    masteredShare: mean(metrics.map((m) => m.masteredShare)) ?? 0,
    bandShare: mean(metrics.map((m) => m.bandShare)) ?? 0,
    repetition: mean(metrics.map((m) => m.repetition)) ?? 0,
    prereqViolations: metrics.reduce((a, m) => a + m.prereqViolations, 0),
    retention14: mean(nonNull(metrics.map((m) => m.retention14))),
    retention30: mean(nonNull(metrics.map((m) => m.retention30))),
    deadEnds: deadItems.length + stuck,
    deadEndExamples: deadItems.slice(0, 5),
    unreachable: unreachableAll.length,
    unreachableExamples: unreachableAll.slice(0, 5),
  };
}

export interface AbReport {
  a: SimReport;
  b: SimReport;
  /** b minus a for the numeric metrics (null when either side has no value). */
  delta: Record<string, number | null>;
}

const NUMERIC = ["convergence", "sessionsToMastery", "masteredShare", "bandShare", "repetition", "prereqViolations", "retention14", "retention30", "deadEnds", "unreachable"] as const;

/** Same children, two engine parameter sets. */
export function simulateAb(slice: SimSlice, options: SimOptions, a: PlayOptions["policy"], b: PlayOptions["policy"]): AbReport {
  const ra = simulate(slice, { ...options, policy: a });
  const rb = simulate(slice, { ...options, policy: b });
  const delta: Record<string, number | null> = {};
  for (const k of NUMERIC) {
    const x = ra[k];
    const y = rb[k];
    delta[k] = x === null || y === null ? null : r4(y - x);
  }
  return { a: ra, b: rb, delta };
}
