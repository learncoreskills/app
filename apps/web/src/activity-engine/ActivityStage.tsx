import { useEffect, useState, type ReactNode } from "react";

import { useTranslation } from "../i18n/useTranslation.js";
import "./registerUi.js";
import { isFeedbackSoundOn, playFeedbackSound, setFeedbackSoundOn } from "./feedbackSound.js";
import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { Confetti } from "@learncoreskills/activity-ui";
import { isAnsweringScene, isSceneSupported, isTapGated, SceneView } from "@learncoreskills/activity-ui";
import type { SceneOutcome } from "@learncoreskills/activity-ui";
import { canSpeak, speak, useReducedMotion } from "@learncoreskills/activity-ui";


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

/** Reads the question aloud again, in the page language (070 FR-7: pre-readers can replay the prompt). */
function ReplayButton({ text, lang }: { text: string; lang: "en" | "fr" }) {
  const { t } = useTranslation();
  return (
    <button type="button" className="sk-target stage-replay" aria-label={t("scene.replay")} onClick={() => speak(text, lang)}>
      <span aria-hidden="true">🔊</span>
    </button>
  );
}

/** Mutes or unmutes the answer chime; the choice is remembered on this device. */
function SoundToggle() {
  const { t } = useTranslation();
  const [on, setOn] = useState(isFeedbackSoundOn);
  const label = t(on ? "scene.sound.on" : "scene.sound.off");
  return (
    <button
      type="button"
      className="sk-target stage-sound"
      aria-label={label}
      aria-pressed={on}
      title={label}
      onClick={() => {
        setFeedbackSoundOn(!on);
        setOn(!on);
      }}
    >
      <span aria-hidden="true">{on ? "🔔" : "🔕"}</span>
    </button>
  );
}

/** Static, motion-free reward (070 FR-7): a row of stickers that also shows under reduced motion. */
function StickerRow() {
  const { t } = useTranslation();
  return (
    <p className="stage-stickers" role="status">
      <span aria-hidden="true">⭐⭐⭐</span>
      <span className="stage-stickers-text">{t("scene.sticker")}</span>
    </p>
  );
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
  const { lang } = useTranslation();
  const [tapsDone, setTapsDone] = useState(false);
  // Every activity gets the same answer chime, so no activity needs its own sound code.
  useEffect(() => {
    if (outcome === "correct" || outcome === "wrong") playFeedbackSound(outcome);
  }, [outcome]);
  const scene = isSceneSupported(presentation.scene) ? presentation.scene : undefined;
  const textForm = presentation.kind === "equation" ? presentation.equation : presentation.prompt;
  const kindClass = presentation.kind === "equation" ? "equation-card" : "choice-card";
  // 051 F6: touch-once scenes keep the answer controls back until every required tap is made.
  const gated = scene !== undefined && isTapGated(scene) && !tapsDone && outcome === "pending";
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
            onReady={() => setTapsDone(true)}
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
      {outcome === "correct" && scene && <StickerRow />}
      {!answering && !gated && children}
      <div className="stage-tools">
        {textForm && canSpeak() && <ReplayButton text={textForm} lang={lang} />}
        <SoundToggle />
      </div>
    </div>
  );
}
