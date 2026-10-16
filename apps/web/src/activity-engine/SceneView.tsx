import type { ComponentType } from "react";

import type { Scene } from "@learncoreskills/plugin-engine";

import type { SceneOutcome, SceneRendererProps } from "./sceneTypes.js";
import { CountersScene } from "./scenes/CountersScene.js";
import { NumberLineScene } from "./scenes/NumberLineScene.js";
import { CountPathScene } from "./scenes/CountPathScene.js";
import { BuildSetScene } from "./scenes/BuildSetScene.js";
import { SlotOrderScene } from "./scenes/SlotOrderScene.js";
import { ShapeBoardScene } from "./scenes/ShapeBoardScene.js";
import { GridMovesScene } from "./scenes/GridMovesScene.js";
import { MeasureCompareScene } from "./scenes/MeasureCompareScene.js";
import { ClockFaceScene } from "./scenes/ClockFaceScene.js";
import { NumberChartScene } from "./scenes/NumberChartScene.js";
import { PickGroupScene } from "./scenes/PickGroupScene.js";
import { TenFrameScene } from "./scenes/TenFrameScene.js";

/** One renderer per scene type. Optional on purpose (051): a scene type declared in plugin-engine
 *  but without a renderer in this build is "unknown" and falls back to the text form. */
export type SceneRegistry = {
  [T in Scene["type"]]?: ComponentType<SceneRendererProps<Extract<Scene, { type: T }>>>;
};

/**
 * The activity engine's one scene registry (049-activity-engine FR-003): scene `type` → animated
 * renderer. A new activity reuses these by emitting data; a new scene type is added here once and
 * then serves every activity. 051 extension point: add the renderer here and (if the child answers
 * inside it) its type to `answeringSceneTypes`; `registerScene` does both for tests.
 */
const sceneRenderers: SceneRegistry = {
  counters: CountersScene,
  "ten-frame": TenFrameScene,
  "number-line": NumberLineScene,
  "pick-group": PickGroupScene,
  "count-path": CountPathScene,
  "build-set": BuildSetScene,
  "slot-order": SlotOrderScene,
  "shape-board": ShapeBoardScene,
  "grid-moves": GridMovesScene,
  "measure-compare": MeasureCompareScene,
  "clock-face": ClockFaceScene,
  "number-chart": NumberChartScene,
};

/** Scene types the child answers *inside* (tapping objects) — they replace the default answer
 *  controls instead of sitting above them. */
const answeringSceneTypes: Set<Scene["type"]> = new Set([
  "pick-group",
  "count-path",
  // 051: answering scenes; each only takes effect once its renderer is in `sceneRenderers`.
  "build-set",
  "slot-order",
  "shape-board",
  "grid-moves",
  "measure-compare",
  // 072: clock-face is answering only in `set` mode (see isAnsweringScene).
  "clock-face",
  "number-chart",
]);

/** Registers (or replaces) the renderer for a scene type. Scene groups call this from their own module
 *  or a test does; `answering` adds/removes the type from `answeringSceneTypes`. */
export function registerScene<T extends Scene["type"]>(
  type: T,
  renderer: ComponentType<SceneRendererProps<Extract<Scene, { type: T }>>>,
  options: { answering?: boolean } = {},
): void {
  (sceneRenderers as Record<string, unknown>)[type] = renderer;
  if (options.answering === true) answeringSceneTypes.add(type);
  else if (options.answering === false) answeringSceneTypes.delete(type);
}

/** Removes a renderer registered with `registerScene` (test cleanup). */
export function unregisterScene(type: Scene["type"]): void {
  delete sceneRenderers[type];
}

/** False for a scene type this app build doesn't know (a newer subject than the app) — the caller
 *  then shows the presentation's text form instead. */
export function isSceneSupported(scene: { type: string } | undefined): scene is Scene {
  return scene !== undefined && Object.hasOwn(sceneRenderers, scene.type) && sceneRenderers[scene.type as Scene["type"]] !== undefined;
}

export function isAnsweringScene(scene: Scene): boolean {
  // 051 F6: a count-path in tap mode is a display scene (the child taps stones, then answers below);
  // a ten-frame in tapFill mode is an answering scene (build the number, press Done).
  if (scene.type === "count-path" && scene.tap !== undefined) return false;
  // 072: a clock-face in `show` mode is display only; `set` is answering.
  if (scene.type === "clock-face") return scene.mode === "set" && answeringSceneTypes.has(scene.type);
  if (scene.type === "ten-frame") return scene.tapFill !== undefined;
  return answeringSceneTypes.has(scene.type);
}

/** True when the child must make taps inside the scene before the answer controls appear (051 F6). */
export function isTapGated(scene: Scene): boolean {
  return (scene.type === "counters" || scene.type === "count-path") && scene.tap !== undefined;
}

export interface SceneViewProps {
  scene: Scene;
  /** Accessible description of the whole scene (the presentation's text form). */
  label: string;
  outcome: SceneOutcome;
  reducedMotion: boolean;
  onAnswer?: (answer: string) => void;
  /** 051 F6: tap-mode scenes call this when every required tap is made. */
  onReady?: () => void;
  correctAnswer?: number | string;
}

export function SceneView({
  scene,
  label,
  outcome,
  reducedMotion,
  onAnswer,
  onReady,
  correctAnswer,
}: SceneViewProps) {
  const Renderer = sceneRenderers[scene.type] as ComponentType<SceneRendererProps<Scene>> | undefined;
  if (!Renderer) return null;
  const answering = isAnsweringScene(scene);
  const interactive = answering || isTapGated(scene);
  return (
    // A display-only scene is one image; an answering scene is a group, so its controls stay
    // reachable by assistive technology (role="img" would hide them).
    <div
      className="scene"
      role={interactive ? "group" : "img"}
      aria-label={scene.ariaLabel ?? label}
      data-scene-type={scene.type}
    >
      <Renderer
        scene={scene}
        outcome={outcome}
        reducedMotion={reducedMotion}
        {...(answering && onAnswer && { onAnswer })}
        {...(onReady && { onReady })}
        {...(correctAnswer !== undefined && { correctAnswer })}
      />
    </div>
  );
}
