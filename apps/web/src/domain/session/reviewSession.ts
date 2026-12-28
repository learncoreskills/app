import type { SkillsFrameworkTier } from "../curriculum/skillsFrameworkSkills.js";
import { GRADE_FROM_TIER } from "../curriculum/subjectSyllabus.js";
import { exercises, type NormalizedQuestion, type NormalizedSession } from "./exerciseRegistry.js";
import type { PracticeSessionSelection } from "./mixedSession.js";

export interface ReviewIsland {
  world: string;
  /** Activity keys that may be asked about, best known first. */
  activities: readonly string[];
}

export interface ReviewSession {
  session: NormalizedSession;
  selections: PracticeSessionSelection[];
  /** Topic id of each question, in order. */
  worlds: string[];
}

/** Small deterministic shuffle (the same seed gives the same review). */
function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let state = seed >>> 0;
  for (let i = out.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * A mixed review (spec 095): `perIsland` questions from each island, islands taking turns. Each question comes from a
 * different activity when the island has enough. Standalone games cannot be asked one question at a time, so they are
 * left out, and so is an island with nothing to ask. Null when there is nothing at all.
 */
export function composeReview(islands: readonly ReviewIsland[], tier: SkillsFrameworkTier, seed: number, perIsland: number): ReviewSession | null {
  const grade = GRADE_FROM_TIER[tier];
  const selections: PracticeSessionSelection[] = [];
  const usedPlugins = new Set<string>();
  const turns: { world: string; questions: NormalizedQuestion[] }[] = [];

  islands.forEach((island, at) => {
    const playable = island.activities.flatMap((key) => {
      const exercise = exercises.find((e) => e.key === key);
      return exercise === undefined || exercise.game !== undefined ? [] : [exercise];
    });
    const questions: NormalizedQuestion[] = [];
    let first: { exercise: (typeof playable)[number]; rest: NormalizedQuestion[] } | undefined;
    for (const exercise of shuffled(playable, seed + at)) {
      if (questions.length >= perIsland) break;
      // Answers are credited by plugin, so two activities of one plugin cannot be told apart in one session.
      if (usedPlugins.has(exercise.pluginId)) continue;
      const [question, ...rest] = exercise.createSession(grade, seed + at).questions;
      if (question === undefined) continue;
      usedPlugins.add(exercise.pluginId);
      selections.push({ exerciseKey: exercise.key, grade });
      questions.push(question);
      first ??= { exercise, rest };
    }
    while (first !== undefined && questions.length < perIsland && first.rest.length > 0) questions.push(first.rest.shift()!);
    if (questions.length > 0) turns.push({ world: island.world, questions });
  });

  const questions: NormalizedQuestion[] = [];
  const worlds: string[] = [];
  for (let round = 0; round < perIsland; round += 1) {
    for (const turn of turns) {
      const question = turn.questions[round];
      if (question === undefined) continue;
      questions.push(question);
      worlds.push(turn.world);
    }
  }
  return questions.length === 0 ? null : { session: { grade, questions }, selections, worlds };
}
