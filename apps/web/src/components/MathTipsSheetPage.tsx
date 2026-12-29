import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import {
  generateTechniqueSheet,
  getSlotById,
  getTechnique,
  localizeExpression,
  sourceTechniqueIds,
  type ExpressionTemplateKey,
  type SheetQuestion,
} from "../domain/mentalMath/techniques/index.js";
import type { PlainStringKey } from "../i18n/strings.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { lessonName, techniqueName } from "./mathTipsLabels.js";
import "./MentalMathSheetPage.css";
import "./MathTipsPage.css";

const BLANK = "_______";

function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 092: `/mathematics/math-tips/:lesson/sheet` - printable worksheet (100 questions) + answers page for any lesson, no unlock needed. */
export function MathTipsSheetPage() {
  const { lang } = useTranslation();
  const { lesson } = useParams<{ lesson: string }>();
  const def = lesson ? getSlotById(lesson) : undefined;
  if (!def) return <Navigate to={`/${lang}/mathematics/math-tips`} replace />;
  return <Sheet key={def.id} lessonId={def.id} />;
}

function Sheet({ lessonId }: { lessonId: string }) {
  const { t, lang } = useTranslation();
  const def = getSlotById(lessonId)!;
  const isReview = def.kind === "review";
  const technique = def.techniqueId ? getTechnique(def.techniqueId) : undefined;
  // Daily seed: the same lesson prints the same sheet all day; "New sheet" draws another.
  const [seed, setSeed] = useState(todayIso);
  const rows = useMemo(() => generateTechniqueSheet(lessonId, seed), [lessonId, seed]);
  const name = lessonName(t, def);
  const base = `/${lang}/mathematics/math-tips`;
  const todayLabel = new Date().toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const show = (q: SheetQuestion) =>
    localizeExpression(q.expression, (key: ExpressionTemplateKey) => t(`mathTips.expr.${key}`));
  const hasChoices = rows.some((q) => q.choices);

  return (
    <main className="mental-math">
      <div className="mental-math-actions">
        <button type="button" className="btn" onClick={() => window.print()}>
          {t("mentalMath.print")}
        </button>
        <button type="button" className="btn" onClick={() => setSeed(Math.random().toString(36).slice(2))}>
          {t("mentalMath.newSheet")}
        </button>
        <Link className="btn" to={base}>
          {t("mathTips.backToList")}
        </Link>
      </div>

      <section className="mental-math-page">
        <p className="mental-math-site">{t("mentalMath.site")}</p>
        <h1 className="mental-math-level">{t("mathTips.sheetTitle").replace("{0}", name)}</h1>
        <div className="mental-math-header">
          <span>
            {t("mentalMath.date")} {todayLabel}
          </span>
          <span>
            {t("mentalMath.start")} {BLANK}
          </span>
          <span>
            {t("mentalMath.end")} {BLANK}
          </span>
        </div>
        <div className="mental-math-header">
          <span>
            {t("mentalMath.score")} ____ / {rows.length}
          </span>
        </div>
        <div className="math-tips-sheet-tip">
          {isReview ? (
            <>
              <strong>{t("mathTips.covered")}:</strong>{" "}
              {sourceTechniqueIds(lessonId)
                .map((id) => techniqueName(t, id))
                .join(", ")}
            </>
          ) : (
            <>
              <p>
                <strong>{t("mathTips.tipLabel")}:</strong> {t(technique!.tipKey as PlainStringKey)}
              </p>
              <p>
                <strong>{t("mathTips.exampleLabel")}:</strong> {t(technique!.exampleKey as PlainStringKey)}
              </p>
            </>
          )}
        </div>
        <div className={`mental-math-grid${hasChoices ? " math-tips-sheet-wide" : ""}`}>
          {rows.map((q, i) => (
            <div key={i}>
              {q.choices ? (
                <span>
                  {show(q)} {q.choices.map((c, j) => `${String.fromCharCode(65 + j)}) ${c}`).join("  ")} {BLANK}
                </span>
              ) : (
                <span>
                  {show(q)} = {BLANK}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mental-math-page mental-math-answers">
        <h2>{t("mentalMath.answers")}</h2>
        <div className={`mental-math-grid${isReview || hasChoices ? " math-tips-sheet-wide" : ""}`}>
          {rows.map((q, i) => (
            <div key={i}>
              {show(q)} = {q.answerLabel}
              {isReview && ` (${techniqueName(t, q.techniqueId)})`}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
