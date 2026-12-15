import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";

import { generateLevelSheet, isMentalMathLevelId, LEVEL_IDS, type MentalMathLevelId } from "../domain/mentalMath/levelSheet.js";
import { useTranslation } from "../i18n/useTranslation.js";
import "./MentalMathSheetPage.css";

function todaySeed(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const BLANK = "_______";

/** Level 3 is the default sheet at the bare URL. */
const DEFAULT_LEVEL: MentalMathLevelId = "3";

/** The grade as printed: K, 1, 2 ... 6. */
const gradeName = (id: MentalMathLevelId): string => id.toUpperCase();

/** 073: printable daily mental-math sheet (exercises page + answers page).
 *  `/mathematics/math-sheet` is level 3; `/mathematics/math-sheet/:level` is any level. Each level
 *  gets its own sheet each day. The old `/mathematics/mental-math` paths redirect here. */
export function MentalMathSheetPage() {
  const { lang } = useTranslation();
  const { level: rawLevel } = useParams<{ level: string }>();

  if (rawLevel !== undefined && !isMentalMathLevelId(rawLevel)) {
    return <Navigate to={`/${lang}/mathematics/math-sheet`} replace />;
  }
  const level = (rawLevel as MentalMathLevelId | undefined) ?? DEFAULT_LEVEL;
  return <Sheet key={rawLevel ?? "default"} level={level} />;
}

/** Old `/mathematics/mental-math[/:level]` links: forward to the same level under `math-sheet`. */
export function MentalMathLegacyRedirect() {
  const { lang } = useTranslation();
  const { level } = useParams<{ level: string }>();
  const target = `/${lang}/mathematics/math-sheet${level ? `/${level}` : ""}`;
  return <Navigate to={target} replace />;
}

function Sheet({ level }: { level: MentalMathLevelId }) {
  const { t, lang } = useTranslation();
  const [seed, setSeed] = useState(todaySeed);
  const rows = useMemo(() => generateLevelSheet(level, seed), [level, seed]);
  const base = `/${lang}/mathematics/math-sheet`;
  const navigate = useNavigate();
  const todayLabel = new Date().toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="mental-math">
      <p className="mental-math-intro">
        {level === DEFAULT_LEVEL ? t("mentalMath.intro") : t("mentalMath.introLevel")}
      </p>
      <div className="mental-math-actions mental-math-levels">
        <label>
          {t("mentalMath.gradeLabel")}{" "}
          <select
            value={level}
            aria-label={t("mentalMath.levels")}
            onChange={(e) => navigate(e.target.value === DEFAULT_LEVEL ? base : `${base}/${e.target.value}`)}
          >
            {LEVEL_IDS.map((id) => (
              <option key={id} value={id}>
                {gradeName(id)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mental-math-intro">
        <Link to={`/${lang}/mathematics/math-tips`}>{t("mathTips.tipsLink")}</Link>
      </p>
      <div className="mental-math-actions">
        <button type="button" className="btn" onClick={() => window.print()}>
          {t("mentalMath.print")}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => setSeed(Math.random().toString(36).slice(2))}
        >
          {t("mentalMath.newSheet")}
        </button>
      </div>

      <section className="mental-math-page">
        <p className="mental-math-site">{t("mentalMath.site")}</p>
        <p className="mental-math-level">
          {t("mentalMath.sheet")} ({t("mentalMath.gradeLabel").toLowerCase()} {gradeName(level)})
        </p>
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
        <div className="mental-math-grid">
          {rows.map((e, i) => (
            <div key={i}>
              {e.expression} = {BLANK}
            </div>
          ))}
        </div>
      </section>

      <section className="mental-math-page mental-math-answers">
        <h2>{t("mentalMath.answers")}</h2>
        <div className="mental-math-grid">
          {rows.map((e, i) => (
            <div key={i}>
              {e.expression} = {e.answer}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
