import { computeGradeMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { defaultEngine, emptyState } from "./engine.js";
import { createRng, deriveSeed } from "./rng.js";
import { DEFAULT_POLICY, type LearnerFn, type PlayEvent, type PlayOptions, type SimItem, type SimSlice, type Trace } from "./types.js";

export const DEFAULT_PLAY: PlayOptions = { weeks: 6, sessionsPerWeek: 5, itemsPerSession: 30, policy: DEFAULT_POLICY };

/** Days of a week practised when `sessionsPerWeek` sessions are spread over it. */
function sessionDays(sessionsPerWeek: number): number[] {
  const all = [0, 1, 3, 4, 5, 2, 6];
  return all.slice(0, Math.min(7, Math.max(1, sessionsPerWeek))).sort((a, b) => a - b);
}

/**
 * Plays one child through a slice with the real generators, the session engine and the real mastery model
 * (`computeGradeMastery` over the child's answers). Deterministic in `(slice, learnerFn, seed, options)`.
 */
export function play(slice: SimSlice, learner: LearnerFn, seed: number, options: Partial<PlayOptions> = {}): Trace {
  const opt: PlayOptions = { ...DEFAULT_PLAY, ...options };
  const engine = opt.engine ?? defaultEngine;
  const rng = createRng(deriveSeed(seed, 1));
  const state = emptyState(slice, opt.policy);
  const signals = new Map<string, MasterySignal[]>(slice.skills.map((s) => [s.id, []]));
  const events: PlayEvent[] = [];
  const masteredAt: Record<string, number | null> = Object.fromEntries(slice.skills.map((s) => [s.id, null]));
  let allMasteredAt: number | null = null;
  let stuck = false;
  let session = 0;
  let itemCounter = 0;
  let lastDay = 0;

  outer: for (let week = 0; week < opt.weeks; week++) {
    for (const offset of sessionDays(opt.sessionsPerWeek)) {
      session++;
      const day = week * 7 + offset;
      lastDay = day;
      let missStreak = 0;
      for (let n = 0; n < opt.itemsPerSession; n++) {
        const pick = engine.next(state, rng);
        if (pick === null) {
          if (allMasteredAt === null) stuck = true;
          break outer;
        }
        const skill = slice.skills.find((s) => s.id === pick.skillId);
        if (skill === undefined) throw new Error(`engine picked unknown skill ${pick.skillId}`);
        itemCounter++;
        const item = skill.generate(pick.tier, deriveSeed(seed, 2, itemCounter));
        const answer = learner(item, { day, missStreak, inSession: n, probe: false });
        if (answer === null) break;
        const correct = answer.chosen === item.correctId;
        missStreak = correct ? 0 : missStreak + 1;
        record(item, correct, answer.chosen, answer.timeMs, session, day);
      }
      if (allMasteredAt === null && slice.skills.every((s) => state.mastered[s.id] === true)) allMasteredAt = session;
    }
  }

  function record(item: SimItem, correct: boolean, chosen: string, timeMs: number, sessionNo: number, day: number): void {
    const tag = correct ? undefined : item.misconceptions?.[chosen];
    events.push({
      session: sessionNo,
      day,
      skillId: item.skillId,
      tier: item.tier,
      itemId: item.id,
      key: item.key ?? item.id,
      correct,
      chosen,
      ...(tag !== undefined && { misconception: tag }),
    });
    const list = signals.get(item.skillId)!;
    list.push({
      competencyId: item.skillId,
      grade: slice.grade,
      correct,
      timeMs,
      timestamp: day * 86_400_000 + list.length,
      questionId: item.id,
      correctAnswer: item.correctId,
      submittedAnswer: chosen,
      endReason: correct ? "correct" : "wrong-answer",
    });
    (state.history[item.skillId] ??= []).push(correct);
    (state.sinceTier[item.skillId] ??= []).push(correct);
    if (state.tier[item.skillId] !== item.tier) state.sinceTier[item.skillId] = [correct];
    state.tier[item.skillId] = item.tier;
    const mastered = computeGradeMastery(list, item.skillId, slice.grade).mastered;
    state.mastered[item.skillId] = mastered;
    if (mastered && masteredAt[item.skillId] === null) masteredAt[item.skillId] = sessionNo;
  }

  const retention = probeRetention(slice, learner, state.mastered, lastDay, seed);
  return { events, sessions: session, masteredAt, allMasteredAt, stuck, retention };
}

/** Accuracy on mastered skills 14 and 30 days after the last session (10 items each, no learning). */
function probeRetention(
  slice: SimSlice,
  learner: LearnerFn,
  mastered: Record<string, boolean>,
  lastDay: number,
  seed: number,
): Trace["retention"] {
  const skills = slice.skills.filter((s) => mastered[s.id] === true);
  const run = (gap: number, label: number): number | null => {
    if (skills.length === 0) return null;
    let right = 0;
    let total = 0;
    for (const skill of skills) {
      for (let i = 0; i < 10; i++) {
        const item = skill.generate(skill.tiers, deriveSeed(seed, 3, label, i));
        const answer = learner(item, { day: lastDay + gap, missStreak: 0, inSession: 0, probe: true });
        total++;
        if (answer !== null && answer.chosen === item.correctId) right++;
      }
    }
    return right / total;
  };
  return { d14: run(14, 14), d30: run(30, 30) };
}
