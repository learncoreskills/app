import { useCallback, useEffect, useRef, useState } from "react";

import type { GameMasterySignal, GameToApp } from "@learncoreskills/subject-contract";
import { useReducedMotion } from "@learncoreskills/activity-ui";

import { GameFrame } from "../activity-engine/GameFrame.js";
import type { ExerciseDefinition, Grade } from "../domain/session/exerciseRegistry.js";
import { persistSignal } from "../domain/session/practiceSession.js";
import { useTranslation } from "../i18n/useTranslation.js";
import type { SessionSummary } from "../hooks/usePracticeSession.js";

type Result = Extract<GameToApp, { type: "result" }>;
type Load = { state: "loading" } | { state: "ready"; html: string } | { state: "failed" };

export interface GameSessionProps {
  childId: string;
  /** An exercise that has `game`. */
  exercise: ExerciseDefinition;
  /** The grade the child chose; recorded on every mastery signal. */
  grade: Grade;
  /** Called with how the session went once the child taps Continue after the game's own end screen. */
  onComplete: (summary: SessionSummary) => void;
  /** Tests only: replaces `fetch` for the game page. */
  loadHtml?: (src: string) => Promise<string>;
  /** Tests only: the seed the game starts from. */
  seed?: number;
}

const defaultLoad = async (src: string): Promise<string> => {
  const res = await fetch(src, { credentials: "omit" });
  if (!res.ok) throw new Error(`game page ${res.status}`);
  return res.text();
};

/** m:ss for a duration in milliseconds. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Plays one standalone game (spec 094) as an activity: fetches its static page, runs it in a sandboxed frame, stores
 * every item the game reports as a mastery signal for the child, and, when the game finishes, offers Continue so the
 * normal end screen and next-step actions follow. The game keeps its own scoring; the site only receives the evidence,
 * the score and the time.
 */
export function GameSession({ childId, exercise, grade, onComplete, loadHtml = defaultLoad, seed }: GameSessionProps) {
  const game = exercise.game!;
  const { t, lang } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [paused, setPaused] = useState(false);
  const runSeed = useRef(seed ?? Date.now() % 2147483647);
  const label = lang === "fr" ? game.labels.fr : game.labels.en;
  const known = useRef(new Set(exercise.competencies.map((c) => c.id)));

  useEffect(() => {
    let cancelled = false;
    setLoad({ state: "loading" });
    loadHtml(game.src).then(
      (html) => { if (!cancelled) setLoad({ state: "ready", html }); },
      () => { if (!cancelled) setLoad({ state: "failed" }); },
    );
    return () => { cancelled = true; };
  }, [game.src, loadHtml, attempt]);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const onSignal = useCallback(
    (signal: GameMasterySignal) => {
      // A game may only report on the competencies its exercise declares.
      if (!known.current.has(signal.competencyId)) return;
      persistSignal(childId, exercise.competency.subjectId, exercise.key, signal);
    },
    [childId, exercise],
  );
  const onResult = useCallback((r: Result) => { if (r.final) setResult(r); }, []);
  const onError = useCallback(() => setLoad({ state: "failed" }), []);

  return (
    <div className="card game-session">
      {load.state === "loading" && <p role="status">{t("gameSession.loading")}</p>}
      {load.state === "failed" && (
        <div role="alert">
          <p>{t("gameSession.failed")}</p>
          <button type="button" className="btn" onClick={() => { setResult(null); setAttempt((n) => n + 1); }}>
            {t("gameSession.retry")}
          </button>
        </div>
      )}
      {load.state === "ready" && (
        <GameFrame
          key={attempt}
          gameId={exercise.key}
          html={load.html}
          grade={grade === "P" ? 1 : grade}
          lang={lang}
          seed={runSeed.current}
          tier={game.tier}
          reducedMotion={reducedMotion}
          title={t("gameSession.frameTitle", { label })}
          paused={paused}
          onSignal={onSignal}
          onResult={onResult}
          onError={onError}
        />
      )}
      {result !== null && (
        <div className="game-session-done" role="status">
          <p>{t("gameSession.summary", { percent: Math.round(result.score * 100), time: formatDuration(result.durationMs) })}</p>
          <button type="button" className="btn session-end-primary" autoFocus onClick={() => onComplete({ correct: result.correct, total: result.total })}>
            {t("gameSession.continue")}
          </button>
        </div>
      )}
      <noscript>{t("gameSession.needsScripts")}</noscript>
    </div>
  );
}
