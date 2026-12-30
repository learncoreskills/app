import { useState } from "react";

import type { SignalItem } from "@learncoreskills/child-export";
import { scoreRound } from "@learncoreskills/mastery-engine";

import { ActivityStage, sceneFeedbackHoldMs } from "../activity-engine/index.js";
import type { NormalizedQuestion, NormalizedSession } from "../domain/session/exerciseRegistry.js";
import { questionTip, sayableAnswer } from "../domain/session/help.js";
import type { Captain } from "../domain/sea/captain.js";
import { creature, creatureName, type CreatureId } from "../domain/sea/creatures.js";
import type { Look } from "../domain/sea/growth.js";
import { useItemSignals } from "../hooks/useItemSignals.js";
import { usePracticeSession, type QuestionResult, type SessionSummary } from "../hooks/usePracticeSession.js";
import type { ParamKey, ParamsByKey } from "../i18n/strings.js";
import { resolveExerciseForQuestion } from "../domain/session/practiceSession.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { Creature } from "./sea/drawings/Creature.js";
import { Prepared } from "./sea/Prepared.js";
import { OwlSays } from "./sea/SeaFrame.js";
import { SessionTrack } from "./sea/SessionTrack.js";
import type { PracticeSessionSelection } from "../domain/session/mixedSession.js";

export interface SessionDetails {
  results: QuestionResult[];
  /** A creature helped: the round can earn two stars at most. */
  helped: boolean;
}

export interface PracticeSessionProps {
  childId: string;
  /** One or more checked operations, each at its own grade (data-model.md §3). */
  selections: PracticeSessionSelection[];
  /** Called once with how the session went; the caller decides what to show next (060 US2). */
  onComplete: (summary: SessionSummary, details: SessionDetails) => void;
  /** 30 seconds per question, for games where speed is the point or when a parent asked for it. Off by default. */
  timed?: boolean;
  /** Creatures on board: one of them may help once per round. */
  crew?: readonly CreatureId[];
  /** How far they have grown. */
  /** How far each friend has grown. */
  looks?: Partial<Record<CreatureId, Look>>;
  /** A mixed review: no powers. */
  review?: boolean;
  /** Questions composed by the caller (a review). */
  session?: NormalizedSession;
  /** What to say when the question has no tip of its own. */
  tip?: string;
  captain?: Captain;
  /** Overridable for tests — the real UI uses the default so feedback is visible before advancing. */
  feedbackDelayMs?: number;
}

const DEFAULT_FEEDBACK_DELAY_MS = 1200;
const BOOST_SECONDS = 10;
const NO_CREW: readonly CreatureId[] = [];
const NO_LOOKS: Partial<Record<CreatureId, Look>> = {};

/** What the opt-in signals keep about a question: enough to regenerate it, nothing about the child. */
function toSignalItem(question: NormalizedQuestion, selections: PracticeSessionSelection[]): SignalItem {
  const exercise = resolveExerciseForQuestion(question.raw, selections);
  const seed = /-(\d+)$/.exec(question.id)?.[1];
  return {
    itemId: question.id,
    seed: seed === undefined ? null : Number(seed),
    level: String(question.grade),
    activityId: exercise.pluginId,
    competencyId: (question.raw as { competencyId?: string }).competencyId ?? exercise.competency.id,
  };
}

/** A round of questions, once the activities it asks from have been downloaded. */
export function PracticeSession(props: PracticeSessionProps) {
  return <Prepared keys={props.selections.map((s) => s.exerciseKey)}>{() => <Round {...props} />}</Prepared>;
}

function Round({
  childId,
  selections,
  onComplete,
  feedbackDelayMs,
  timed = false,
  crew = NO_CREW,
  looks = NO_LOOKS,
  review = false,
  session,
  tip,
  captain,
}: PracticeSessionProps) {
  const [answer, setAnswer] = useState("");
  // The option id last picked, so a wrong pick can show that option's own feedback line.
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [helped, setHelped] = useState(false);
  // What a creature just said or did, for the question it was asked about.
  const [help, setHelp] = useState<{ index: number; says: string; burnt?: string } | null>(null);
  const { t, lang } = useTranslation();
  const {
    question,
    currentIndex,
    sessionLength,
    secondsRemaining,
    feedback,
    correctAnswerDisplay,
    submitAnswer,
    awaitingPresence,
    continueAfterTimeout,
    next,
    swapQuestion,
    addSeconds,
    markHelped,
  } = usePracticeSession({
    childId,
    selections,
    onComplete: (summary, results) => onComplete(summary, { results, helped: scoreRound(results.map((r) => r.item)).helped }),
    lang,
    timed,
    waitAfterWrong: true,
    ...(session !== undefined && { session }),
    feedbackDelayMs: feedbackDelayMs ?? DEFAULT_FEEDBACK_DELAY_MS,
    // Unless a caller pins the delay (tests), give an answer animation time to play out (049).
    ...(feedbackDelayMs === undefined && {
      feedbackDelayFor: (q: NormalizedQuestion) => sceneFeedbackHoldMs(q.presentation),
    }),
  });

  const signals = useItemSignals(childId, question && toSignalItem(question, selections), feedback !== null);

  if (!question) return null;

  function handleEquationSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAnswer(Number(answer));
    setAnswer("");
  }

  function handleChoiceSubmit(optionId: string) {
    setPickedId(optionId);
    submitAnswer(optionId);
    setAnswer("");
  }

  const presentation = (lang === "fr" ? question.presentationFr : undefined) ?? question.presentation;
  // Per-option wrong-answer feedback (an i18n key by option id on the raw question), if the bank has one.
  const optionFeedbackKey =
    feedback !== null && !feedback.correct && feedback.reason === "submission" && pickedId !== null
      ? (question.raw as { feedback?: Record<string, string> }).feedback?.[pickedId]
      : undefined;
  const optionLabel = (id: string | number | null) =>
    presentation.kind === "choice" ? presentation.options.find((o) => o.id === id)?.label : undefined;
  const optionFeedback =
    optionFeedbackKey === undefined
      ? undefined
      : t(optionFeedbackKey as ParamKey, {
          picked: Number(optionLabel(pickedId)),
          target: Number(optionLabel(question.correctAnswer)),
        } as ParamsByKey[ParamKey]);
  const said = help !== null && help.index === currentIndex ? help : null;
  const sayable = sayableAnswer(presentation, question.correctAnswer) === undefined ? undefined : correctAnswerDisplay;
  const left = sessionLength - currentIndex - 1;

  // Wrong options that can be named, for Burn: the app's own option buttons, or the ones a scene shows.
  const nameable =
    presentation.kind !== "choice"
      ? []
      : presentation.options.filter((o) => o.id !== question.correctAnswer && sayableAnswer(presentation, o.id) !== undefined);

  /** A power this question has no use for is not shown at all: a grey button would not say why. */
  function useful(id: CreatureId): boolean {
    const { power } = creature(id);
    if (power === "boost") return timed;
    if (power === "burn") return nameable.length > 1;
    if (power === "sprout") return (questionTip(presentation) ?? tip) !== undefined;
    return true;
  }
  const helpers = crew.filter(useful);
  const canHelp = !helped && feedback === null && !awaitingPresence;

  function askForHelp(id: CreatureId): void {
    if (!question || !canHelp || !useful(id)) return;
    const name = creatureName(id);
    const { power } = creature(id);
    if (power === "rinse") {
      if (!swapQuestion()) return;
      setAnswer("");
      setHelp({ index: currentIndex, says: t("sea.power.rinseSays", { name }) });
    } else if (power === "burn") {
      const wrong = nameable[question.id.length % nameable.length]!;
      setHelp({ index: currentIndex, says: t("sea.power.burnSays", { name, answer: wrong.label }), burnt: wrong.id });
    } else if (power === "sprout") {
      const words = questionTip(presentation) ?? tip;
      if (words === undefined) return;
      setHelp({ index: currentIndex, says: t("sea.power.sproutSays", { name, tip: words }) });
    } else {
      addSeconds(BOOST_SECONDS);
      setHelp({ index: currentIndex, says: t("sea.power.boostSays", { name }) });
    }
    markHelped();
    setHelped(true);
  }

  /** The owl's one sentence. The correction lives here, in the bar that is always on screen, and waits for the child. */
  function owl() {
    const nextButton = (label: string, onClick: () => void) => ({ label, onClick, autoFocus: true });
    if (feedback?.reason === "timeout" || awaitingPresence) {
      const timeout = sayable === undefined ? t("sea.play.lookAtAnswer") : t("practiceSession.timeoutFeedback", { correctAnswer: sayable });
      return <OwlSays say={timeout} tone="wrong" action={nextButton(t("sea.play.next"), continueAfterTimeout)} />;
    }
    if (feedback?.correct === true) {
      return <OwlSays say={left === 0 ? t("practiceSession.correctFeedback") : t("sea.play.toGo", { left })} tone="right" />;
    }
    if (feedback !== null) {
      const correction = sayable === undefined ? t("sea.play.lookAtAnswer") : t("practiceSession.incorrectFeedback", { correctAnswer: sayable });
      return (
        <OwlSays say={optionFeedback === undefined ? correction : `${correction} ${optionFeedback}`} tone="wrong" action={nextButton(t("sea.play.next"), next)} />
      );
    }
    if (said !== null) return <OwlSays say={said.says} />;
    return <OwlSays say={t(review ? "sea.play.review" : timed ? "sea.play.speed" : "sea.play.ready")} />;
  }

  return (
    <div className="sea-session">
      <SessionTrack index={currentIndex} answered={feedback !== null} total={sessionLength} captain={captain} />
      {timed && (
        <div className={`sea-clock${secondsRemaining <= 10 ? " sea-clock--low" : ""}`} role="img" aria-label={t("practiceSession.secondsRemainingAriaLabel", { seconds: secondsRemaining })}>
          <span className="sea-clock-line" aria-hidden="true">
            <span style={{ transform: `scaleX(${Math.min(1, secondsRemaining / 30)})` }} />
          </span>
          <span aria-hidden="true">{secondsRemaining}</span>
        </div>
      )}
      <ActivityStage
        questionId={question.id}
        presentation={presentation}
        outcome={feedback === null ? "pending" : feedback.correct ? "correct" : "wrong"}
        onAnswer={handleChoiceSubmit}
        correctAnswer={question.correctAnswer}
      >
        {presentation.kind === "equation" ? (
          <form onSubmit={handleEquationSubmit} className="answer-form">
            <input
              type="number"
              aria-label={t("practiceSession.answerAriaLabel")}
              className="text-input answer-input"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={feedback !== null}
            />
            <button type="submit" className="btn" disabled={feedback !== null || !answer}>
              <span aria-hidden="true">✅ </span>
              {t("practiceSession.submit")}
            </button>
          </form>
        ) : (
          <div className="choice-options" role="group" aria-label={t("practiceSession.answerOptionsAriaLabel")}>
            {presentation.options.map((option) => (
              <button
                key={option.id}
                type="button"
                className="btn choice-option"
                disabled={feedback !== null || said?.burnt === option.id}
                data-answer={feedback !== null && option.id === question.correctAnswer ? "" : undefined}
                onClick={() => handleChoiceSubmit(option.id)}
              >
                {option.icon && (
                  <span className="choice-option-icon" aria-hidden="true">
                    {option.icon}{" "}
                  </span>
                )}
                {option.label}
              </button>
            ))}
          </div>
        )}
      </ActivityStage>
      {review ? (
        crew.length > 0 && <p className="sea-powers-rest">{t("sea.play.powersRest")}</p>
      ) : (
        helpers.length > 0 && (
          <div className="sea-powers" role="group" aria-label={t("sea.play.powers")}>
            <p className="sea-powers-title">{t(helped ? "sea.play.powersUsed" : "sea.play.powersTitle")}</p>
            {helpers.map((id) => (
              <button
                key={id}
                type="button"
                className="sea-power"
                aria-label={t("sea.power.label", { name: creatureName(id), what: t(`sea.power.${creature(id).power}`) })}
                disabled={!canHelp}
                onClick={() => askForHelp(id)}
              >
                <Creature id={id} look={looks[id] ?? 1} />
                <span aria-hidden="true">{t(`sea.power.short.${creature(id).power}`)}</span>
              </button>
            ))}
          </div>
        )
      )}
      {signals.enabled && (
        <p className="confusing-row">
          <button type="button" className="btn btn-ghost confusing-button" disabled={signals.marked} onClick={signals.mark}>
            <span aria-hidden="true">🤔 </span>
            {t(signals.marked ? "confusing.thanks" : "confusing.button")}
          </button>
        </p>
      )}
      {owl()}
    </div>
  );
}
