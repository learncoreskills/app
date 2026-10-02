import type { ReactNode } from "react";

import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { Confetti } from "./Confetti.js";
import { isAnsweringScene, isSceneSupported, SceneView } from "./SceneView.js";
import type { SceneOutcome } from "./sceneTypes.js";
import { useReducedMotion } from "./useReducedMotion.js";

import "./activityEngine.css";

export interface ActivityStageProps {
  /** Re-keys the stage so every new question gets a fresh entrance animation and scene state. */
  questionId: string;
  presentation: QuestionPresentation;
  outcome: SceneOutcome;
  /** Submits an answer from an answering scene (e.g. tapping objects in a pick-group field). */
  onAnswer?: (answer: string) => void;
  /** The correct answer — lets an answering scene show the right choice once feedback is up. */
  correctAnswer?: number | string;
  /** The default answer controls (number input or choice buttons) — owned by the caller, and
   *  replaced by the scene itself when the scene is an answering one. */
  children: ReactNode;
}

/**
 * The activity engine's stage (049-activity-engine): draws a question's scene through the scene
 * registry (or its text form when it has none / an unknown type), animates the question in,
 * celebrates a correct answer with confetti + the scene's own celebration, and gives a wrong one
 * a gentle shake. Purely presentational — answering/scoring stay in usePracticeSession.
 */
export function ActivityStage(props: ActivityStageProps) {
  return <Stage key={props.questionId} {...props} />;
}

function Stage({
  questionId,
  presentation,
  outcome,
  onAnswer,
  correctAnswer,
  children,
}: ActivityStageProps) {
  const reducedMotion = useReducedMotion();
  const scene = isSceneSupported(presentation.scene) ? presentation.scene : undefined;
  const textForm = presentation.kind === "equation" ? presentation.equation : presentation.prompt;
  const kindClass = presentation.kind === "equation" ? "equation-card" : "choice-card";
  const answering = scene !== undefined && isAnsweringScene(scene) && onAnswer !== undefined;
  // A choice question's prompt *is* the question, so it's shown unless the scene gives a shorter
  // caption; an equation scene already shows its whole question, so only an explicit caption.
  const caption =
    scene?.caption ?? (presentation.kind === "choice" ? presentation.prompt : undefined);

  const className = [
    "activity-stage",
    reducedMotion ? "" : "activity-stage--animated",
    outcome === "correct" ? "activity-stage--correct" : "",
    outcome === "wrong" ? "activity-stage--wrong" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className} data-outcome={outcome}>
      {!reducedMotion && <Confetti fireKey={outcome === "correct" ? questionId : null} />}
      {scene ? (
        <div className={`${kindClass} scene-card${answering ? " scene-card--answering" : ""}`}>
          {caption && <p className="scene-caption">{caption}</p>}
          <SceneView
            scene={scene}
            label={textForm}
            outcome={outcome}
            reducedMotion={reducedMotion}
            {...(answering && { onAnswer })}
            {...(correctAnswer !== undefined && { correctAnswer })}
          />
        </div>
      ) : (
        <div className={kindClass}>
          <p>
            {presentation.kind === "equation"
              ? `${presentation.equation} = ?`
              : presentation.prompt}
          </p>
        </div>
      )}
      {!answering && children}
    </div>
  );
}
