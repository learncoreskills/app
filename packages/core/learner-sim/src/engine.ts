import type { Engine, EngineState, SimSlice } from "./types.js";

export const rate = (answers: boolean[] | undefined, window: number): number => {
  const recent = (answers ?? []).slice(-window);
  return recent.length === 0 ? 0 : recent.filter(Boolean).length / recent.length;
};

/** A skill is open when every prerequisite has been practised enough and recently went well, or is mastered. */
export function unlocked(state: EngineState, skillId: string): boolean {
  const skill = state.slice.skills.find((s) => s.id === skillId);
  if (skill === undefined) return false;
  return skill.prereqs.every((p) => {
    if (state.mastered[p] === true) return true;
    const answers = state.history[p] ?? [];
    return answers.length >= state.policy.window && rate(answers, state.policy.window) >= state.policy.unlockAt;
  });
}

/** Tier for a skill's next item: up after a strong window, down after a weak one. */
export function tierFor(state: EngineState, skillId: string, tiers: number): number {
  const current = state.tier[skillId] ?? 1;
  const answers = (state.sinceTier[skillId] ?? []).slice(-state.policy.window);
  if (answers.length < state.policy.window) return current;
  const right = answers.filter(Boolean).length;
  if (right >= state.policy.up) return Math.min(tiers, current + 1);
  if (right <= state.policy.down) return Math.max(1, current - 1);
  return current;
}

/** The built-in session engine: weakest open unmastered skill first, with a share of review of mastered ones. */
export const defaultEngine: Engine = {
  next(state, rng) {
    const open = state.slice.skills.filter((s) => unlocked(state, s.id));
    const todo = open.filter((s) => state.mastered[s.id] !== true);
    const done = open.filter((s) => state.mastered[s.id] === true);
    let pool = todo;
    if (done.length > 0 && (todo.length === 0 || rng() < state.policy.reviewShare)) pool = done;
    if (pool.length === 0) return null;
    // Fewest answers first so new skills get started, then the lowest recent success.
    const ranked = [...pool].sort(
      (a, b) =>
        Math.min(state.policy.window, (state.history[a.id] ?? []).length) -
          Math.min(state.policy.window, (state.history[b.id] ?? []).length) ||
        rate(state.history[a.id], state.policy.window) - rate(state.history[b.id], state.policy.window) ||
        a.id.localeCompare(b.id),
    );
    const skill = ranked[0]!;
    return { skillId: skill.id, tier: tierFor(state, skill.id, skill.tiers) };
  },
};

export function emptyState(slice: SimSlice, policy: EngineState["policy"]): EngineState {
  const history: EngineState["history"] = {};
  const tier: EngineState["tier"] = {};
  const mastered: EngineState["mastered"] = {};
  const sinceTier: EngineState["sinceTier"] = {};
  for (const s of slice.skills) {
    history[s.id] = [];
    tier[s.id] = 1;
    mastered[s.id] = false;
    sinceTier[s.id] = [];
  }
  return { slice, history, tier, sinceTier, mastered, policy };
}
