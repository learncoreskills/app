// 093 Phase 2: learner simulator. Pure TypeScript, seeded, no DOM and no subject imports: a subject hands
// the simulator an `SimSlice` (its real generators behind `generate`) and the simulator plays children on it.

/** One generated question as the simulator sees it. */
export interface SimItem {
  id: string;
  skillId: string;
  tier: number;
  /** Option ids a child can choose from (keypad questions list their decoy answers here too). */
  options: string[];
  correctId: string;
  /** Wrong option id -> misconception tag (`added-denominators`). */
  misconceptions?: Record<string, string>;
  /** Content signature; two items with the same key look identical to a child. Defaults to `id`. */
  key?: string;
}

/** A skill of a slice: its prerequisites and the real generator, deterministic in `(tier, seed)`. */
export interface SimSkill {
  id: string;
  prereqs: string[];
  tiers: number;
  generate(tier: number, seed: number): SimItem;
}

/** A world at a grade level: the unit the autopilot rotates over. */
export interface SimSlice {
  id: string;
  competencyId: string;
  grade: number;
  skills: SimSkill[];
}

export interface Answer {
  chosen: string;
  timeMs: number;
}

export interface LearnerContext {
  /** Simulated day since the start. */
  day: number;
  /** Misses in a row before this item (resets on a correct answer). */
  missStreak: number;
  /** Items answered so far in this session. */
  inSession: number;
  /** A retention probe: the child does not learn from it. */
  probe: boolean;
}

/** A child: given an item, answers it or gives up (null ends the session). */
export type LearnerFn = (item: SimItem, ctx: LearnerContext) => Answer | null;

export interface EnginePolicy {
  /** Rolling success of a prerequisite that unlocks a skill. */
  unlockAt: number;
  /** Share of items that revisit already mastered skills. */
  reviewShare: number;
  /** Recent answers a skill's tier decision looks at. */
  window: number;
  /** Correct answers in the window that raise the tier. */
  up: number;
  /** Correct answers in the window or fewer that lower the tier. */
  down: number;
}

export const DEFAULT_POLICY: EnginePolicy = { unlockAt: 0.75, reviewShare: 0.2, window: 5, up: 4, down: 2 };

/** One answered item. */
export interface PlayEvent {
  session: number;
  day: number;
  skillId: string;
  tier: number;
  itemId: string;
  key: string;
  correct: boolean;
  chosen: string;
  misconception?: string;
}

export interface Trace {
  events: PlayEvent[];
  sessions: number;
  /** Session number (1-based) where each skill first counted as mastered, or null. */
  masteredAt: Record<string, number | null>;
  /** Session where all skills were mastered, or null. */
  allMasteredAt: number | null;
  /** The engine had no item to give while skills were still unmastered. */
  stuck: boolean;
  /** Retention probes: accuracy on mastered skills after a gap of 14 and 30 days (null: nothing mastered). */
  retention: { d14: number | null; d30: number | null };
}

export interface PlayOptions {
  weeks: number;
  sessionsPerWeek: number;
  itemsPerSession: number;
  policy: EnginePolicy;
  /** Replaces the built-in session engine (tests plant dead ends and order violations with it). */
  engine?: Engine;
}

export interface EngineState {
  slice: SimSlice;
  /** Answers per skill, oldest first. */
  history: Record<string, boolean[]>;
  tier: Record<string, number>;
  /** Answers per skill since its tier last changed, oldest first. */
  sinceTier: Record<string, boolean[]>;
  mastered: Record<string, boolean>;
  policy: EnginePolicy;
}

export interface Engine {
  next(state: EngineState, rng: () => number): { skillId: string; tier: number } | null;
}
