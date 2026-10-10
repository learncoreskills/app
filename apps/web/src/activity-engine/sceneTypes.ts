import type { Scene } from "@learncoreskills/plugin-engine";

/** How the current question ended, as far as a scene cares: drives celebrate/reveal animations. */
export type SceneOutcome = "pending" | "correct" | "wrong";

/** Props every scene renderer receives (049-activity-engine). */
export interface SceneRendererProps<S extends Scene> {
  scene: S;
  outcome: SceneOutcome;
  /** Decorative motion off — render every element in its final state. */
  reducedMotion: boolean;
  /** Submits an answer from inside the scene — only passed to answering scenes. */
  onAnswer?: (answer: string) => void;
  /** 051 F6 tap mode: called once the child has made every required tap, to unlock the answer controls. */
  onReady?: () => void;
  /** The question's correct answer, so an answering scene can show the right one after feedback. */
  correctAnswer?: number | string;
}
