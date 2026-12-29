export const ACTIVITY_KIT_PACKAGE = "@learncoreskills/activity-kit";
export { defineActivity } from "./defineActivity.js";
export type { Activity, ActivityDefinition } from "./defineActivity.js";
export { runConformance } from "./conformance.js";
export type { ConformanceOptions, ConformanceResult } from "./conformance.js";
export { createRng, randInt, shuffle } from "./rng.js";
export type { Rng } from "./rng.js";
export { choice, numeric, scene, sceneCheck, FORMATS } from "./formats/index.js";
export {
  DEFAULT_QUESTION_COUNT,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  assertManifest,
  validateManifest,
} from "./manifest.js";
export type {
  ActivityPresentation,
  ActivityQuestion,
  FormatBase,
  QuestionData,
  Translate,
} from "./types.js";
