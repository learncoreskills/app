import type { ComponentType } from "react";

import type {
  ClockFaceScene as ClockFaceData,
  CountPathScene as CountPathData,
  CountersScene as CountersData,
  Scene,
  SceneData,
  TenFrameScene as TenFrameData,
} from "@learncoreskills/plugin-engine";

import type { SceneOutcome, SceneRendererProps } from "./sceneTypes.js";
import { CountersScene } from "./scenes/CountersScene.js";
import { CountPathScene } from "./scenes/CountPathScene.js";
import { BuildSetScene } from "./scenes/BuildSetScene.js";
import { SlotOrderScene } from "./scenes/SlotOrderScene.js";
import { ShapeBoardScene } from "./scenes/ShapeBoardScene.js";
import { GridMovesScene } from "./scenes/GridMovesScene.js";
import { MeasureCompareScene } from "./scenes/MeasureCompareScene.js";
import { ClockFaceScene } from "./scenes/ClockFaceScene.js";
import { NumberChartScene } from "./scenes/NumberChartScene.js";
import { PickGroupScene } from "./scenes/PickGroupScene.js";
import { ListenScene } from "./scenes/ListenScene.js";
import { TenFrameScene } from "./scenes/TenFrameScene.js";

/** How a scene type behaves in the host, declared at registration (079): the app holds no per-type rules. */
export interface SceneOptions<S extends Scene = Scene> {
  /** The child answers *inside* the scene (it replaces the default answer controls). A predicate decides per scene. */
  answering?: boolean | ((scene: S) => boolean);
  /** The child must make taps inside the scene before the answer controls appear (051 F6). */
  gated?: (scene: S) => boolean;
}

interface SceneEntry {
  renderer: ComponentType<SceneRendererProps<never>>;
  answering: boolean | ((scene: never) => boolean);
  gated: ((scene: never) => boolean) | undefined;
}

/** One entry per scene type. A scene type with no entry in this build is "unknown" and falls back to the text form. */
const sceneRegistry = new Map<string, SceneEntry>();

/**
 * Registers (or replaces) the renderer for a scene type with its answering / tap-gated predicates.
 * The app registers its generic scenes below; a subject registers its own from its module (mathematics:
 * shared/registerScenes.ts). A new activity reuses these by emitting data.
 */
export function registerScene<S extends Scene>(
  type: S["type"],
  renderer: ComponentType<SceneRendererProps<S>>,
  options: SceneOptions<S> = {},
): void {
  sceneRegistry.set(type, {
    renderer: renderer as unknown as SceneEntry["renderer"],
    answering: (options.answering ?? false) as SceneEntry["answering"],
    gated: options.gated as SceneEntry["gated"],
  });
}

/** Removes a renderer registered with `registerScene` (test cleanup). */
export function unregisterScene(type: string): void {
  sceneRegistry.delete(type);
}

/** False for a scene type this app build doesn't know (a newer subject than the app) — the caller
 *  then shows the presentation's text form instead. */
export function isSceneSupported(scene: { type: string } | undefined): scene is Scene {
  return scene !== undefined && sceneRegistry.has(scene.type);
}

export function isAnsweringScene(scene: Scene): boolean {
  const answering = sceneRegistry.get(scene.type)?.answering;
  return typeof answering === "function" ? answering(scene as never) : answering === true;
}

/** True when the child must make taps inside the scene before the answer controls appear (051 F6). */
export function isTapGated(scene: Scene): boolean {
  return sceneRegistry.get(scene.type)?.gated?.(scene as never) === true;
}

// Generic scenes (every subject may use them). Number-specific scenes live in subjects/mathematics.
registerScene<CountersData>("counters", CountersScene, {
  gated: (scene) => scene.step !== undefined || scene.tap !== undefined,
});
registerScene<TenFrameData>("ten-frame", TenFrameScene, { answering: (scene) => scene.tapFill !== undefined });
registerScene("pick-group", PickGroupScene, { answering: true });
registerScene("listen", ListenScene, { answering: true });
// A count-path in tap mode is a display scene (the child taps stones, then answers below).
registerScene<CountPathData>("count-path", CountPathScene, {
  answering: (scene) => scene.tap === undefined,
  gated: (scene) => scene.tap !== undefined,
});
registerScene("build-set", BuildSetScene, { answering: true });
registerScene("slot-order", SlotOrderScene, { answering: true });
registerScene("shape-board", ShapeBoardScene, { answering: true });
registerScene("grid-moves", GridMovesScene, { answering: true });
registerScene("measure-compare", MeasureCompareScene, { answering: true });
// 072: a clock-face in `show` mode is display only; `set` is answering.
registerScene<ClockFaceData>("clock-face", ClockFaceScene, { answering: (scene) => scene.mode === "set" });
registerScene("number-chart", NumberChartScene, { answering: true });

export interface SceneViewProps {
  scene: SceneData;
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
  const Renderer = sceneRegistry.get(scene.type)?.renderer as ComponentType<SceneRendererProps<Scene>> | undefined;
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
