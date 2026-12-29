export const ACTIVITY_UI_PACKAGE = "@learncoreskills/activity-ui";

import "./activityEngine.css";

export { Confetti } from "./Confetti.js";
export { isAnsweringScene, isSceneSupported, isTapGated, registerScene, unregisterScene, SceneView } from "./SceneView.js";
export type { SceneOptions, SceneViewProps } from "./SceneView.js";
export type { SceneOutcome, SceneRendererProps } from "./sceneTypes.js";
export { prefersReducedMotion, useReducedMotion } from "./useReducedMotion.js";
export { COUNT_PATH_HOP_MS, COUNT_PATH_STUMBLE_MS, sceneFeedbackHoldMs } from "./sceneTiming.js";
export { linedPoint, scatterPoints, seededRandom, shuffled } from "./seededLayout.js";
export type { FieldPoint } from "./seededLayout.js";
export { useFlash } from "./useFlash.js";
export { findFlaw } from "./scenes/CountPathScene.js";
export { tapTag } from "./scenes/CountersScene.js";
export * from "./art/index.js";
export * from "./scene-kit/index.js";
export { setUiTranslation, useTranslation } from "./translation.js";
export type { PlainStringKey, UiTranslation } from "./translation.js";
export { canSpeak, hasVoice, speak } from "./speech.js";
export { MAX_NUMBER_WORD, useNumberWord } from "./numberWords.js";
