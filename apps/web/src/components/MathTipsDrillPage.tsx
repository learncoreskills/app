import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import {
  DRILL_LENGTHS,
  generateDrill,
  getSlotById,
  getTechnique,
  sourceTechniqueIds,
  techniquesBefore,
} from "../domain/mentalMath/techniques/index.js";
import { useProfiles } from "../hooks/useProfiles.js";
import type { PlainStringKey } from "../i18n/strings.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { isLessonUnlocked, loadMathTipsProgress } from "../storage/mathTipsProgress.js";
import { lessonName, techniqueName } from "./mathTipsLabels.js";
import { QuestionRun } from "./MathTipsLessonPage.js";
import { GUEST_ID } from "./MathTipsListPage.js";
import "./MathTipsPage.css";

type Length = (typeof DRILL_LENGTHS)[number];

/** 092: `/mathematics/math-tips/:lesson/drill` - free, repeatable timed run on one technique (or a review mix). Locked lessons go back to the list; nothing is stored. */
export function MathTipsDrillPage() {
  const { lang } = useTranslation();
  const { lesson } = useParams<{ lesson: string }>();
  const { activeChildId } = useProfiles();
  const childId = activeChildId ?? GUEST_ID;
  const def = lesson ? getSlotById(lesson) : undefined;
  const unlocked = def !== undefined && isLessonUnlocked(loadMathTipsProgress(childId), def.id);
  if (!def || !unlocked) return <Navigate to={`/${lang}/mathematics/math-tips`} replace />;
  return <Drill key={`${childId}-${def.id}`} lessonId={def.id} />;
}

function Drill({ lessonId }: { lessonId: string }) {
  const { t, lang } = useTranslation();
  const def = getSlotById(lessonId)!;
  const isReview = def.kind === "review";
  const technique = def.techniqueId ? getTechnique(def.techniqueId) : undefined;
  const base = `/${lang}/mathematics/math-tips`;
  const targetSeconds = technique?.targetSeconds ?? techniquesBefore(def.slot).at(-1)?.targetSeconds ?? 10;

  const [length, setLength] = useState<Length | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [showTip, setShowTip] = useState(false);
  const [result, setResult] = useState<{ correct: number; avg: number } | null>(null);

  const questions = useMemo(() => {
    void attempt;
    return length ? generateDrill(lessonId, `${Date.now()}-${Math.random().toString(36).slice(2)}`, length) : [];
  }, [lessonId, length, attempt]);

  const tipText = isReview
    ? `${t("mathTips.covered")}: ${sourceTechniqueIds(lessonId)
        .map((id) => techniqueName(t, id))
        .join(", ")}`
    : t(technique!.tipKey as PlainStringKey);

  function again() {
    setAttempt((a) => a + 1);
    setResult(null);
  }

  return (
    <main className="math-tips">
      <p>
        <Link to={base}>{t("mathTips.backToList")}</Link>
      </p>
      <h1>
        {t("mathTips.drillTitle")}: {lessonName(t, def)}
      </h1>

      {length === null && (
        <section>
          <p>{t("mathTips.drillIntro")}</p>
          <div role="group" aria-label={t("mathTips.drillLength")} className="math-tips-actions">
            {DRILL_LENGTHS.map((n) => (
              <button key={n} type="button" className="btn" onClick={() => setLength(n)}>
                {n} {t("mathTips.drillQuestions")}
              </button>
            ))}
          </div>
        </section>
      )}

      {length !== null && result === null && (
        <>
          <button type="button" className="btn" aria-expanded={showTip} onClick={() => setShowTip((s) => !s)}>
            {showTip ? t("mathTips.hideTip") : t("mathTips.showTip")}
          </button>
          {showTip && <p className="math-tips-tip">{tipText}</p>}
          <QuestionRun
            key={`drill-${attempt}-${length}`}
            questions={questions}
            timed
            doneLabel={t("mathTips.finish")}
            onDone={(correct, seconds) => setResult({ correct, avg: seconds / questions.length })}
          />
        </>
      )}

      {length !== null && result !== null && (
        <section aria-live="polite">
          <h2>{t("mathTips.resultTitle")}</h2>
          <p>
            {t("mathTips.score")}: {result.correct} / {questions.length}
          </p>
          <p>
            {t("mathTips.avgTime")}: {result.avg.toFixed(1)} {t("mathTips.secondsUnit")} ({t("mathTips.target")}:{" "}
            {targetSeconds} {t("mathTips.secondsUnit")})
          </p>
          <div className="math-tips-actions">
            <button type="button" className="btn" onClick={again}>
              {t("mathTips.again")}
            </button>
            <Link className="btn" to={`${base}/${lessonId}/sheet`}>
              {t("mathTips.printThis")}
            </Link>
            <button type="button" className="btn" onClick={() => setLength(null)}>
              {t("mathTips.drillChangeLength")}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
