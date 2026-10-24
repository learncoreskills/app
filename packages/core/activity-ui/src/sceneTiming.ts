import type { GenericScene } from "@learncoreskills/plugin-engine";

/** How long the frog takes per lily pad in a count-path scene. */
export const COUNT_PATH_HOP_MS = 240;
/** The pause on a stumble before the right path is shown. */
export const COUNT_PATH_STUMBLE_MS = 700;

const COUNT_PATH_TAIL_MS = 900;

/**
 * Minimum time feedback should stay up for a question's scene to play its answer animation
 * (049-activity-engine): a count-path's frog hops the tapped path up to its mistake, stumbles,
 * then hops the right one. 0 for scenes whose feedback fits the default delay.
 */
export function sceneFeedbackHoldMs(presentation: { scene?: { type: string } }): number {
  const scene = presentation.scene as GenericScene | undefined;
  if (scene?.type !== "count-path") return 0;
  const longest = Math.max(0, ...scene.paths.map((p) => p.numbers.length));
  return 2 * longest * COUNT_PATH_HOP_MS + COUNT_PATH_STUMBLE_MS + COUNT_PATH_TAIL_MS;
}
