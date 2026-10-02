import type { ComponentType } from "react";

import type { Scene } from "@learncoreskills/plugin-engine";

import type { SceneOutcome, SceneRendererProps } from "./sceneTypes.js";
import { CountersScene } from "./scenes/CountersScene.js";
import { NumberLineScene } from "./scenes/NumberLineScene.js";
import { CountPathScene } from "./scenes/CountPathScene.js";
import { PickGroupScene } from "./scenes/PickGroupScene.js";
import { TenFrameScene } from "./scenes/TenFrameScene.js";

type SceneRegistry = {
  [T in Scene["type"]]: ComponentType<SceneRendererProps<Extract<Scene, { type: T }>>>;
};

/**
 * The activity engine's one scene registry (049-activity-engine FR-003): scene `type` → animated
 * renderer. A new activity reuses these by emitting data; a new scene type is added here once and
 * then serves every activity.
 */
const sceneRenderers: SceneRegistry = {
  counters: CountersScene,
  "ten-frame": TenFrameScene,
  "number-line": NumberLineScene,
  "pick-group": PickGroupScene,
  "count-path": CountPathScene,
};

/** Scene types the child answers *inside* (tapping objects) — they replace the default answer
 *  controls instead of sitting above them. */
const answeringSceneTypes: ReadonlySet<Scene["type"]> = new Set(["pick-group", "count-path"]);

/** False for a scene type this app build doesn't know (a newer subject than the app) — the caller
 *  then shows the presentation's text form instead. */
export function isSceneSupported(scene: { type: string } | undefined): scene is Scene {
  return scene !== undefined && Object.hasOwn(sceneRenderers, scene.type);
}

export function isAnsweringScene(scene: Scene): boolean {
  return answeringSceneTypes.has(scene.type);
}

export interface SceneViewProps {
  scene: Scene;
  /** Accessible description of the whole scene (the presentation's text form). */
  label: string;
  outcome: SceneOutcome;
  reducedMotion: boolean;
  onAnswer?: (answer: string) => void;
  correctAnswer?: number | string;
}

export function SceneView({
  scene,
  label,
  outcome,
  reducedMotion,
  onAnswer,
  correctAnswer,
}: SceneViewProps) {
  const Renderer = sceneRenderers[scene.type] as ComponentType<SceneRendererProps<Scene>>;
  const answering = isAnsweringScene(scene);
  return (
    // A display-only scene is one image; an answering scene is a group, so its controls stay
    // reachable by assistive technology (role="img" would hide them).
    <div
      className="scene"
      role={answering ? "group" : "img"}
      aria-label={label}
      data-scene-type={scene.type}
    >
      <Renderer
        scene={scene}
        outcome={outcome}
        reducedMotion={reducedMotion}
        {...(answering && onAnswer && { onAnswer })}
        {...(correctAnswer !== undefined && { correctAnswer })}
      />
    </div>
  );
}
