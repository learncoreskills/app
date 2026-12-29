import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import {
  answerMatches,
  generateLesson,
  getSlotById,
  getTechnique,
  lessonIdOfSlot,
  localizeExpression,
  SLOT_COUNT,
  techniquesBefore,
  type ExpressionTemplateKey,
  type TechniqueQuestion,
} from "../domain/mentalMath/techniques/index.js";
import { useProfiles } from "../hooks/useProfiles.js";
import type { PlainStringKey } from "../i18n/strings.js";
import { useTranslation } from "../i18n/useTranslation.js";
import {
  isLessonUnlocked,
  loadMathTipsProgress,
  recordLessonResult,
  saveMathTipsProgress,
  starsByTechnique,
  UNLOCK_ACCURACY,
  type Stars,
} from "../storage/mathTipsProgress.js";
import { GUEST_ID } from "./MathTipsListPage.js";
import "./MathTipsPage.css";

type Phase = "learn" | "try" | "speed" | "result";

interface Result {
  accuracy: number;
  avgSeconds: number;
  stars: Stars;
  unlockedNext: boolean;
}

/** Sheet URL segment for a grade: 0 = K. */
const gradeSegment = (grade: number): string => (grade === 0 ? "k" : String(grade));

/** 089/091: `/mathematics/math-tips/:lesson` (lesson id: technique id or `review-<n>`) - Learn, Try, Speed (timed), then the result. A locked or unknown lesson goes back to the list. */
export function MathTipsLessonPage() {
  const { lang } = useTranslation();
  const { lesson } = useParams<{ lesson: string }>();
  const { activeChildId } = useProfiles();
  const childId = activeChildId ?? GUEST_ID;
  const def = lesson ? getSlotById(lesson) : undefined;
  const unlocked = def !== undefined && isLessonUnlocked(loadMathTipsProgress(childId), def.id);
  if (!def || !unlocked) return <Navigate to={`/${lang}/mathematics/math-tips`} replace />;
  return <Lesson key={`${childId}-${def.id}`} slot={def.slot} childId={childId} />;
}

function Lesson({ slot, childId }: { slot: number; childId: string }) {
  const { t, lang } = useTranslation();
  const def = getSlotById(lessonIdOfSlot(slot)!)!;
  const isReview = def.kind === "review";
  const technique = def.techniqueId ? getTechnique(def.techniqueId) : undefined;
  const base = `/${lang}/mathematics/math-tips`;

  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>(isReview ? "speed" : "learn");
  const [result, setResult] = useState<Result | null>(null);

  const generated = useMemo(() => {
    void attempt;
    const progress = loadMathTipsProgress(childId);
    return generateLesson(slot, `${Date.now()}-${Math.random().toString(36).slice(2)}`, starsByTechnique(progress));
  }, [slot, childId, attempt]);

  const nextId = slot < SLOT_COUNT ? lessonIdOfSlot(slot + 1) : undefined;
  const targetSeconds = technique?.targetSeconds ?? techniquesBefore(slot).at(-1)?.targetSeconds ?? 10;
  const title = isReview
    ? `${t("mathTips.review")} ${def.reviewNumber}`
    : t(`mathTips.technique.${def.techniqueId}.name` as PlainStringKey);

  function finish(correct: number, totalSeconds: number) {
    const count = generated.speed.length;
    const accuracy = correct / count;
    const avgSeconds = totalSeconds / count;
    const after = recordLessonResult(loadMathTipsProgress(childId), def.id, accuracy, avgSeconds, targetSeconds);
    saveMathTipsProgress(childId, after);
    setResult({
      accuracy,
      avgSeconds,
      stars: after.lessons[def.id]!.stars,
      unlockedNext: accuracy >= UNLOCK_ACCURACY && slot < SLOT_COUNT,
    });
    setPhase("result");
  }

  function retry() {
    setAttempt((a) => a + 1);
    setResult(null);
    setPhase(isReview ? "speed" : "learn");
  }

  const stepLabels: [Phase, string][] = [
    ["learn", t("mathTips.stepLearn")],
    ["try", t("mathTips.stepTry")],
    ["speed", t("mathTips.stepSpeed")],
  ];

  return (
    <main className="math-tips">
      <p>
        <Link to={base}>{t("mathTips.backToList")}</Link>
      </p>
      <h1>
        {t("mathTips.lesson")} {slot}: {title}
      </h1>
      <p className="math-tips-actions">
        <Link to={`${base}/${def.id}/drill`}>{t("mathTips.practise")}</Link>
        <Link to={`${base}/${def.id}/sheet`}>{t("mathTips.print")}</Link>
      </p>
      {!isReview && (
        <ol className="math-tips-steps">
          {stepLabels.map(([p, label]) => (
            <li
              key={p}
              aria-current={p === phase ? "step" : undefined}
              className={p === phase ? "math-tips-step-now" : undefined}
            >
              {label}
            </li>
          ))}
        </ol>
      )}

      {phase === "learn" && technique && (
        <section>
          <h2>{t("mathTips.tipLabel")}</h2>
          <p className="math-tips-tip">{t(technique.tipKey as PlainStringKey)}</p>
          <h2>{t("mathTips.exampleLabel")}</h2>
          <p className="math-tips-example">{t(technique.exampleKey as PlainStringKey)}</p>
          <button type="button" className="btn" onClick={() => setPhase("try")}>
            {t("mathTips.startTry")}
          </button>
        </section>
      )}

      {phase === "try" && technique && (
        <QuestionRun
          key={`try-${attempt}`}
          questions={generated.guided}
          tip={t(technique.tipKey as PlainStringKey)}
          doneLabel={t("mathTips.startSpeed")}
          onDone={() => setPhase("speed")}
        />
      )}

      {phase === "speed" && (
        <>
          <p>{isReview ? t("mathTips.reviewIntro") : t("mathTips.speedIntro")}</p>
          <QuestionRun
            key={`speed-${attempt}`}
            questions={generated.speed}
            timed
            doneLabel={t("mathTips.finish")}
            onDone={finish}
          />
        </>
      )}

      {phase === "result" && result && (
        <section aria-live="polite">
          <h2>{t("mathTips.resultTitle")}</h2>
          <p className="math-tips-stars" aria-label={`${result.stars} / 3 ${t("mathTips.starsLabel")}`}>
            {"★".repeat(result.stars)}
            {"☆".repeat(3 - result.stars)}
          </p>
          <p>
            {t("mathTips.accuracy")}: {Math.round(result.accuracy * 100)} %
          </p>
          <p>
            {t("mathTips.avgTime")}: {result.avgSeconds.toFixed(1)} {t("mathTips.secondsUnit")}
          </p>
          <p>
            {result.unlockedNext
              ? t("mathTips.unlocked")
              : result.accuracy >= UNLOCK_ACCURACY
                ? t("mathTips.passed")
                : t("mathTips.notPassed")}
          </p>
          <div className="math-tips-actions">
            <button type="button" className="btn" onClick={retry}>
              {t("mathTips.tryAgain")}
            </button>
            {result.unlockedNext && nextId && (
              <Link className="btn" to={`${base}/${nextId}`}>
                {t("mathTips.nextLesson")}
              </Link>
            )}
            <Link className="btn" to={`/${lang}/mathematics/math-sheet/${gradeSegment(technique?.sheetGrade ?? 3)}`}>
              {t("mathTips.practiceSheet")}
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}

export interface RunProps {
  questions: TechniqueQuestion[];
  /** Tip shown above each question (Try). */
  tip?: string;
  /** Measure the time spent on each question (Speed). */
  timed?: boolean;
  doneLabel: string;
  onDone: (correct: number, totalSeconds: number) => void;
}

/** One question at a time: answer, check, see the steps when wrong, next. */
export function QuestionRun({ questions, tip, timed, doneLabel, onDone }: RunProps) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const shownAt = useRef(Date.now());

  const q = questions[index]!;
  const shown = localizeExpression(q.expression, (key: ExpressionTemplateKey) => t(`mathTips.expr.${key}`));
  const last = index === questions.length - 1;

  function check(e: FormEvent) {
    e.preventDefault();
    if (checked !== null || value.trim() === "") return;
    const ok = answerMatches(q, value);
    setChecked(ok);
    if (ok) setCorrectCount((c) => c + 1);
    if (timed) setSeconds((s) => s + (Date.now() - shownAt.current) / 1000);
  }

  function next() {
    if (last) {
      onDone(correctCount, seconds);
      return;
    }
    setIndex(index + 1);
    setValue("");
    setChecked(null);
    shownAt.current = Date.now();
  }

  return (
    <section className="math-tips-run">
      {tip && (
        <p className="math-tips-tip">
          <strong>{t("mathTips.tipLabel")}:</strong> {tip}
        </p>
      )}
      <p className="math-tips-progress">
        {index + 1} / {questions.length}
      </p>
      <form onSubmit={check}>
        <label className="math-tips-question">
          <span className="math-tips-expression">{shown}{q.choices ? "" : " ="}</span>{" "}
          {!q.choices && (
            <input
              type="text"
              inputMode={q.fraction ? "text" : "decimal"}
              autoComplete="off"
              value={value}
              readOnly={checked !== null}
              aria-label={t("mathTips.answerLabel")}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
        </label>
        {q.fraction && <p className="math-tips-progress">{t("mathTips.fractionHint")}</p>}
        {q.choices && (
          <div role="radiogroup" aria-label={t("mathTips.chooseLabel")} className="math-tips-choices">
            {q.choices.map((c) => (
              <label key={c} className="math-tips-choice">
                <input
                  type="radio"
                  name="math-tips-choice"
                  value={c}
                  checked={value === c}
                  disabled={checked !== null}
                  onChange={() => setValue(c)}
                />{" "}
                {c}
              </label>
            ))}
          </div>
        )}
        {checked === null && (
          <button type="submit" className="btn" disabled={value.trim() === ""}>
            {t("mathTips.check")}
          </button>
        )}
      </form>
      {checked !== null && (
        <div role="status" className={checked ? "math-tips-ok" : "math-tips-bad"}>
          {checked ? (
            <p>{t("mathTips.correct")}</p>
          ) : (
            <p>
              {t("mathTips.wrong")} {q.steps}
            </p>
          )}
          <button type="button" className="btn" onClick={next}>
            {last ? doneLabel : t("mathTips.next")}
          </button>
        </div>
      )}
    </section>
  );
}
