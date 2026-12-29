import type { MasterySignal, QuestionPresentationResult } from "@learncoreskills/plugin-engine";
import type { ActivityManifest, ActivityModule, SessionOptions } from "@learncoreskills/subject-contract";

import { FORMATS } from "./formats/index.js";
import {
  DEFAULT_QUESTION_COUNT,
  assertManifest,
  isValidQuestionCount,
  isValidTimeLimit,
} from "./manifest.js";
import { createRng, type Rng } from "./rng.js";
import type { ActivityPresentation, ActivityQuestion, QuestionData, Translate } from "./types.js";

/** How many redraws a session tries to find a question it has not used yet. */
const UNIQUE_ATTEMPTS = 200;

export interface ActivityDefinition {
  /** Parsed `activity.json`; validated at define time. */
  manifest: ActivityManifest;
  strings: { en: Record<string, string>; fr: Record<string, string> };
  /** Produces question data for a tier from the seeded rng. Must be JSON-serialisable and pure. */
  generate(tier: number, rng: Rng, settings: unknown): QuestionData;
  /** Optional: overrides the answer format's own check. */
  check?(question: ActivityQuestion, answer: unknown): boolean;
  /** Turns a question into its prompt/options/scene using `t` (the activity's own strings). */
  present(question: ActivityQuestion, t: Translate): ActivityPresentation;
  /**
   * Optional: no two questions of a session may share this key. `true` keys a question by its English
   * presentation; a function gives its own key. A session redraws (up to 200 times) until the key is new.
   */
  unique?: boolean | ((question: ActivityQuestion) => string);
}

export type Activity = ActivityModule<ActivityQuestion, unknown>;

/** Replaces `{name}` placeholders; a missing variable throws, like a missing key. */
function interpolate(template: string, key: string, vars: Record<string, string | number> | undefined): string {
  return template.replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = vars?.[name];
    if (value === undefined) throw new Error(`missing variable "${name}" for string key "${key}"`);
    return String(value);
  });
}

function translator(strings: Record<string, string>, lang: string, activityId: string): Translate {
  return (key, vars) => {
    const template = Object.hasOwn(strings, key) ? strings[key] : undefined;
    if (template === undefined) throw new Error(`missing string key "${key}" in ${activityId} strings.${lang}`);
    return interpolate(template, key, vars);
  };
}

/** Builds the runtime activity from a manifest, strings and three small functions. */
export function defineActivity(definition: ActivityDefinition): Activity {
  const { manifest, strings } = definition;
  assertManifest(manifest);
  if (manifest.format === "game") throw new Error(`activity ${manifest.id} is a game: it has a game.html and no question generator`);
  const format = FORMATS[manifest.format];
  const check = definition.check ?? format.check;
  const t = { en: translator(strings.en, "en", manifest.id), fr: translator(strings.fr, "fr", manifest.id) };

  function build(tier: number | "P", seed: number, settings: unknown): ActivityQuestion {
    if (!manifest.tiers.includes(tier)) {
      throw new Error(`tier ${String(tier)} is not offered by activity ${manifest.id} (tiers: ${manifest.tiers.join(", ")})`);
    }
    const rng = createRng(seed);
    const data: QuestionData = format.prepare(definition.generate(tier === "P" ? 0 : tier, rng, settings), rng);
    const competencyId =
      data.competencyId !== undefined && manifest.competencyIds.includes(data.competencyId)
        ? data.competencyId
        : manifest.competencyIds[0]!;
    return { ...data, id: `${manifest.id}-${typeof data.idPart === "string" ? `${data.idPart}-` : ""}${tier}-${seed}`, grade: tier, competencyId };
  }

  function presentation(question: ActivityQuestion, lang: "en" | "fr"): QuestionPresentationResult {
    const p: ActivityPresentation = definition.present(question, t[lang]);
    const shaper = p.kind === undefined ? format : FORMATS[p.kind === "equation" ? "numeric" : "choice"];
    return shaper.toResult(p, p.correctAnswer ?? format.correctAnswer(question));
  }

  function createSession(tier: number | "P", seed: number, opts: SessionOptions = {}) {
    const count = opts.questionCount ?? manifest.defaults?.questionCount ?? DEFAULT_QUESTION_COUNT;
    if (!isValidQuestionCount(count)) throw new Error(`questionCount ${String(count)} is outside 1-30`);
    if (opts.timeLimitMs !== undefined && !isValidTimeLimit(opts.timeLimitMs)) {
      throw new Error(`timeLimitMs ${String(opts.timeLimitMs)} must be >= 0`);
    }
    const rng = createRng(seed);
    const questions: ActivityQuestion[] = [];
    const keyOf =
      definition.unique === undefined || definition.unique === false
        ? undefined
        : definition.unique === true
          ? (q: ActivityQuestion) => JSON.stringify(presentation(q, "en").presentation)
          : definition.unique;
    const seen = new Set<string>();
    for (let i = 0; i < count; i++) {
      if (keyOf === undefined) {
        questions.push(build(tier, Math.floor(rng() * 0xffffffff), opts.settings));
        continue;
      }
      let drawn: ActivityQuestion | undefined;
      for (let attempt = 0; attempt < UNIQUE_ATTEMPTS && drawn === undefined; attempt++) {
        const candidate = build(tier, Math.floor(rng() * 0xffffffff), opts.settings);
        const key = keyOf(candidate);
        if (!seen.has(key)) {
          seen.add(key);
          drawn = candidate;
        }
      }
      if (drawn === undefined) throw new Error(`activity ${manifest.id}: not enough distinct questions for one session`);
      questions.push(drawn);
    }
    return { grade: tier, questions };
  }

  function createMasterySignal(
    question: ActivityQuestion,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    submitted: unknown,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ): MasterySignal {
    return {
      competencyId: question.competencyId,
      grade: question.grade as number, // "P" passes through at runtime like the legacy baseline plugins
      correct,
      timeMs,
      timestamp,
      questionId: question.id,
      correctAnswer: presentation(question, "en").correctAnswer,
      submittedAnswer: submitted as number | string,
      ...(endReason && { endReason }),
    };
  }

  return {
    id: manifest.id,
    competencyIds: [...manifest.competencyIds],
    manifest,
    strings,
    generateQuestion: (grade, seed) => build(grade, seed, undefined),
    validateAnswer: (question, answer) => ({ correct: check(question, answer) }),
    toPresentation: (question, lang = "en") => presentation(question, lang),
    createSession,
    createMasterySignal,
  };
}
