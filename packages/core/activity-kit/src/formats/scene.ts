import {
  buildSetMatches,
  gridMovesMatches,
  shapeBoardMatches,
  shapeTraceMatches,
  slotOrderMatches,
  type GenericScene,
} from "@learncoreskills/plugin-engine";

import type { ActivityQuestion, FormatBase } from "../types.js";
import { choiceResult, correctIdOf, shuffleOptions } from "./choice.js";

/**
 * Checking for answering scenes (ported from template-multiple-choice and `plugin-engine/sceneAnswers`):
 * the scene states the right answer(s) itself; anything else compares the submitted option id.
 */
export function sceneCheck(question: ActivityQuestion, answer: unknown): boolean {
  const scene = question.scene as GenericScene | undefined;
  const text = typeof answer === "string" ? answer : String(answer);
  if (scene?.type === "build-set" && scene.target !== undefined) {
    const { target } = scene;
    // A string target may list alternatives ("1|4/4|1"): any one of them is right.
    const options = typeof target === "string" ? target.split("/") : [target];
    return options.some((t) => buildSetMatches(text, t));
  }
  if (scene?.type === "slot-order") return slotOrderMatches(text, scene.solution);
  if (scene?.type === "shape-board") {
    return scene.mode === "trace"
      ? shapeTraceMatches(text, scene.solution as string[])
      : shapeBoardMatches(text, scene.solution);
  }
  if (scene?.type === "grid-moves") return gridMovesMatches(text, scene);
  return answer === correctIdOf(question);
}

/** Scene: a choice question whose scene may state the right answer(s) and be answered inside. */
export const scene: FormatBase = {
  prepare: shuffleOptions,
  check: sceneCheck,
  correctAnswer: correctIdOf,
  toResult: choiceResult,
};
