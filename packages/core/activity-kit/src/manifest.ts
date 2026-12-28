import { GAME_PROTOCOL_VERSION, INTERFACE_VERSION, type ActivityManifest } from "@learncoreskills/subject-contract";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
const FORMATS = ["choice", "numeric", "scene", "game"];
const GRADE = /^(P|K|G[1-9])$/;
const KEYS = ["id", "version", "interfaceVersion", "format", "grade", "competencyIds", "tiers", "icon", "key", "weight", "competencyLabels", "defaults", "estimatedMinutes", "game", "settings"];
const GAME_KEYS = ["protocol", "world", "variant", "languages"];

/** Base limits for per-session question counts. */
export const MIN_QUESTION_COUNT = 1;
export const MAX_QUESTION_COUNT = 30;
/** Used when neither a catalogue override nor the manifest sets a count. */
export const DEFAULT_QUESTION_COUNT = 10;

export function isValidQuestionCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= MIN_QUESTION_COUNT && (value as number) <= MAX_QUESTION_COUNT;
}

export function isValidTimeLimit(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateDefaults(defaults: unknown): string[] {
  if (!isPlainObject(defaults)) return ["defaults must be an object"];
  const problems: string[] = [];
  for (const key of Object.keys(defaults)) {
    if (key !== "questionCount" && key !== "timeLimitMs") problems.push(`unknown defaults field: ${key}`);
  }
  if (defaults.questionCount !== undefined && !isValidQuestionCount(defaults.questionCount)) {
    problems.push(`defaults.questionCount must be an integer ${MIN_QUESTION_COUNT}-${MAX_QUESTION_COUNT}`);
  }
  if (defaults.timeLimitMs !== undefined && !isValidTimeLimit(defaults.timeLimitMs)) {
    problems.push("defaults.timeLimitMs must be a number >= 0");
  }
  return problems;
}

function validateGame(game: unknown): string[] {
  if (!isPlainObject(game)) return ["a game needs a \"game\" object"];
  const problems = Object.keys(game).filter((key) => !GAME_KEYS.includes(key)).map((key) => `unknown game field: ${key}`);
  if (game.protocol !== GAME_PROTOCOL_VERSION) problems.push(`game.protocol must be ${GAME_PROTOCOL_VERSION}`);
  if (typeof game.world !== "string" || game.world === "") problems.push("game.world must be a non-empty string");
  if (game.variant !== undefined && typeof game.variant !== "string") problems.push("game.variant must be text");
  const { languages } = game;
  if (!Array.isArray(languages) || !["en", "fr"].every((l) => languages.includes(l))) problems.push("game.languages must include en and fr");
  return problems;
}

/**
 * Validates a parsed manifest against the rules in `manifest.schema.json` (kept in step by a test).
 * Returns human-readable problems; empty = valid. Also reports an `interfaceVersion` this build
 * does not support.
 */
export function validateManifest(manifest: unknown): string[] {
  if (!isPlainObject(manifest)) return ["manifest must be an object"];
  const m = manifest;
  const problems: string[] = [];
  for (const key of Object.keys(m)) if (!KEYS.includes(key)) problems.push(`unknown field: ${key}`);
  if (typeof m.id !== "string" || !KEBAB.test(m.id)) problems.push("id must be kebab-case");
  if (typeof m.version !== "string" || !SEMVER.test(m.version)) problems.push("version must be semver");
  if (!Number.isInteger(m.interfaceVersion) || (m.interfaceVersion as number) < 1) {
    problems.push("interfaceVersion must be a positive integer");
  } else if (m.interfaceVersion !== INTERFACE_VERSION) {
    problems.push(`interfaceVersion ${String(m.interfaceVersion)} is not supported (supported: ${INTERFACE_VERSION})`);
  }
  if (typeof m.format !== "string" || !FORMATS.includes(m.format)) problems.push("format must be choice, numeric, scene or game");
  if (m.format === "game") problems.push(...validateGame(m.game));
  else if (m.game !== undefined) problems.push("game is only for the format \"game\"");
  if (m.grade !== undefined && (typeof m.grade !== "string" || !GRADE.test(m.grade))) problems.push("grade must be a level such as K or G2");
  if (m.estimatedMinutes !== undefined && (typeof m.estimatedMinutes !== "number" || !(m.estimatedMinutes > 0))) problems.push("estimatedMinutes must be a number > 0");
  if (!Array.isArray(m.competencyIds) || m.competencyIds.length < 1 || m.competencyIds.some((c) => typeof c !== "string" || c === "")) {
    problems.push("competencyIds must be a non-empty array of ids");
  }
  if (!Array.isArray(m.tiers) || m.tiers.length < 1 || m.tiers.some((t) => t !== "P" && (!Number.isInteger(t) || (t as number) < 1))) {
    problems.push("tiers must be a non-empty array of positive integers or \"P\"");
  }
  if (typeof m.icon !== "string" || m.icon === "") problems.push("icon must be a non-empty string");
  if (m.key !== undefined && (typeof m.key !== "string" || !KEBAB.test(m.key))) problems.push("key must be kebab-case");
  if (m.weight !== undefined && (typeof m.weight !== "number" || !(m.weight > 0))) problems.push("weight must be a number > 0");
  if (m.competencyLabels !== undefined && (!isPlainObject(m.competencyLabels) || Object.values(m.competencyLabels).some((v) => typeof v !== "string"))) {
    problems.push("competencyLabels must map competency ids to text");
  }
  if (m.defaults !== undefined) problems.push(...validateDefaults(m.defaults));
  if (m.settings !== undefined && !isPlainObject(m.settings)) problems.push("settings must be an object");
  return problems;
}

/** Throws when the manifest is invalid. */
export function assertManifest(manifest: unknown): asserts manifest is ActivityManifest {
  const problems = validateManifest(manifest);
  if (problems.length > 0) {
    const id = isPlainObject(manifest) && typeof manifest.id === "string" ? manifest.id : "?";
    throw new Error(`invalid activity manifest (${id}): ${problems.join("; ")}`);
  }
}
