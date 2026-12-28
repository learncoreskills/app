import type { Language } from "@learncoreskills/preferences";
import type { Plugin } from "@learncoreskills/plugin-engine";
import type { ExerciseDefinition, SubjectModule } from "@learncoreskills/subject-contract";

import { resolveContent } from "../../i18n/contentStrings.js";
import { loadedSubjects, subscribeToSubjectLoader } from "./subjectLoader.js";

export type {
  ExerciseDefinition,
  GameInfo,
  Grade,
  NormalizedQuestion,
  NormalizedSession,
  QuestionOption,
  QuestionPresentation,
} from "@learncoreskills/subject-contract";

/** The weight an exercise contributes to its skill score: `weight` if finite and > 0, else 1. */
export function activityWeight(exercise: Pick<ExerciseDefinition, "weight">): number {
  const w = exercise.weight;
  return typeof w === "number" && Number.isFinite(w) && w > 0 ? w : 1;
}

/** The activity's name in `lang`, or its name for one competency when it trains several and has one. */
export function exerciseName(exercise: ExerciseDefinition, lang: Language, competencyId?: string): string {
  const forCompetency = competencyId === undefined ? undefined : exercise.competencyLabels?.[competencyId];
  if (forCompetency !== undefined) return resolveContent(`exercise.${exercise.key}.competency.${competencyId}`, lang, forCompetency);
  return exercise.labels?.[lang] ?? exercise.label;
}

/**
 * Every exercise of every loaded subject: empty until one has loaded (FR-002: the shell renders before any subject
 * fetch resolves). One real array, filled in place when the loader reports a change, so that importers can keep it.
 */
export const exercises: ExerciseDefinition[] = [];
const subjectOf = new Map<ExerciseDefinition, SubjectModule>();

function syncExercisesFromLoader(): void {
  exercises.length = 0;
  subjectOf.clear();
  for (const mod of loadedSubjects()) {
    for (const exercise of mod.exercises) {
      exercises.push(exercise);
      subjectOf.set(exercise, mod);
    }
  }
}

subscribeToSubjectLoader(syncExercisesFromLoader);
syncExercisesFromLoader();

export function getExerciseByKey(key: string): ExerciseDefinition {
  const exercise = exercises.find((e) => e.key === key);
  if (!exercise) throw new Error(`unknown exercise key: ${key}`);
  return exercise;
}

/** The plugin that checks an exercise's answers, from its own subject: another one may use the same id. */
export function pluginOf(exercise: ExerciseDefinition): Plugin {
  const plugin = subjectOf.get(exercise)?.plugins.find((p) => p.id === exercise.pluginId);
  if (!plugin) throw new Error(`no plugin for exercise: ${exercise.key}`);
  return plugin;
}

/**
 * Downloads what these activities need before they can ask questions (096, W5). Undefined when nothing is missing, so a
 * caller can go on at once.
 */
export function prepareActivities(keys: readonly string[]): Promise<void> | undefined {
  const wanted = new Set(keys);
  const bySubject = new Map<SubjectModule, string[]>();
  for (const exercise of exercises) {
    if (!wanted.has(exercise.key)) continue;
    const mod = subjectOf.get(exercise)!;
    bySubject.set(mod, [...(bySubject.get(mod) ?? []), exercise.key]);
  }
  const waiting = [...bySubject].flatMap(([mod, own]) => mod.prepare?.(own) ?? []);
  if (waiting.length === 0) return undefined;
  const all = Promise.all(waiting).then(() => undefined);
  // Whoever shows the activity handles a failure; a download started ahead of time must not report one.
  all.catch(() => undefined);
  return all;
}
