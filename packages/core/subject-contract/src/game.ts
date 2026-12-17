/**
 * Standalone-game contract (spec 094). A game is one self-contained HTML document run in a sandboxed
 * iframe; the app and the game exchange only the versioned messages below through `postMessage`.
 * The game owns its look, rules and scoring; the app owns mastery and works from the per-item evidence.
 */

export const GAME_PROTOCOL_VERSION = 1;

/** Messages the app sends to a game. */
export type AppToGame =
  | { v: 1; type: "init"; lang: "en" | "fr"; seed: number; tier: number; reducedMotion: boolean; sound: boolean }
  | { v: 1; type: "pause" }
  | { v: 1; type: "resume" }
  /** Ask for the current result at any moment; the game answers with a `result` (final:false while the session is unfinished). */
  | { v: 1; type: "getResult" };

/** Evidence for one question or round. */
export interface GameItem {
  competencyId: string;
  correct: boolean;
  /** Tries the child needed, >= 1. */
  attempts: number;
  hintsUsed: number;
  /** The question's own id, unique within the session. */
  questionId: string;
  /** What the game considers the right answer and what the child gave, as short text. */
  correctAnswer: string;
  submittedAnswer: string;
  /** Milliseconds the child spent on the item. */
  timeMs: number;
  misconception?: string;
}

/** Messages a game sends to the app. */
export type GameToApp =
  | { v: 1; type: "hello" }
  | { v: 1; type: "ready" }
  | ({ v: 1; type: "item" } & GameItem)
  | { v: 1; type: "result"; score: number; items: number; correct: number; total: number; durationMs: number; final: boolean }
  | { v: 1; type: "error"; message: string };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;
const isStr = (x: unknown): x is string => typeof x === "string";
const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const isInt = (x: unknown, min: number): x is number => isNum(x) && Number.isInteger(x) && x >= min;

/** Validates an untrusted message from a game; returns `undefined` for anything that is not a valid v1 message. */
export function parseGameMessage(data: unknown): GameToApp | undefined {
  if (!isObj(data) || data.v !== GAME_PROTOCOL_VERSION) return undefined;
  switch (data.type) {
    case "hello":
    case "ready":
      return { v: 1, type: data.type };
    case "error":
      return isStr(data.message) ? { v: 1, type: "error", message: data.message.slice(0, 500) } : undefined;
    case "result":
      return isNum(data.score) && data.score >= 0 && data.score <= 1 &&
        isInt(data.items, 0) && isInt(data.correct, 0) && data.correct <= data.items && isInt(data.total, 1) && data.items <= data.total &&
        isNum(data.durationMs) && data.durationMs >= 0 && typeof data.final === "boolean"
        ? { v: 1, type: "result", score: data.score, items: data.items, correct: data.correct, total: data.total, durationMs: data.durationMs, final: data.final }
        : undefined;
    case "item": {
      if (!isStr(data.competencyId) || data.competencyId === "" || typeof data.correct !== "boolean") return undefined;
      if (!isInt(data.attempts, 1) || !isInt(data.hintsUsed, 0) || !isStr(data.questionId) || data.questionId === "") return undefined;
      if (!isStr(data.correctAnswer) || !isStr(data.submittedAnswer) || !isNum(data.timeMs) || data.timeMs < 0) return undefined;
      if (data.misconception !== undefined && !isStr(data.misconception)) return undefined;
      return {
        v: 1, type: "item", competencyId: data.competencyId, correct: data.correct, attempts: data.attempts,
        hintsUsed: data.hintsUsed, questionId: data.questionId, correctAnswer: data.correctAnswer,
        submittedAnswer: data.submittedAnswer, timeMs: data.timeMs,
        ...(data.misconception !== undefined && { misconception: data.misconception }),
      };
    }
    default:
      return undefined;
  }
}

/** The mastery-engine input for one item (mirrors `MasterySignal` in plugin-engine, kept structural to avoid a dependency). */
export interface GameMasterySignal {
  competencyId: string;
  grade: number;
  correct: boolean;
  timeMs: number;
  timestamp: number;
  questionId: string;
  endReason: "correct" | "wrong-answer";
  correctAnswer: string;
  submittedAnswer: string;
  activityKey: string;
}

/** Turns a game's item evidence into a mastery signal. A hint or a second try never counts as a clean correct. */
export function itemToMasterySignal(item: GameItem, ctx: { gameId: string; grade: number; now: number }): GameMasterySignal {
  const clean = item.correct && item.attempts === 1 && item.hintsUsed === 0;
  return {
    competencyId: item.competencyId,
    grade: ctx.grade,
    correct: clean,
    timeMs: item.timeMs,
    timestamp: ctx.now,
    questionId: item.questionId,
    endReason: clean ? "correct" : "wrong-answer",
    correctAnswer: item.correctAnswer,
    submittedAnswer: item.submittedAnswer,
    activityKey: ctx.gameId,
  };
}

/** The CSP the app injects into every game document, whatever the game says itself. */
export const GAME_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; connect-src 'none'; form-action 'none'";

/** Adds the CSP meta as the first element of a game document. */
export function withGameCsp(html: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${GAME_CSP}">`;
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}${meta}`) : `${meta}${html}`;
}
