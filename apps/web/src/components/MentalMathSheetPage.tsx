import { useMemo, useState } from "react";

import { generateMentalMathSheet } from "../domain/mentalMath/mentalMathSheet.js";
import { useTranslation } from "../i18n/useTranslation.js";
import "./MentalMathSheetPage.css";

function todaySeed(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const BLANK = "_______";

/** 073: printable daily mental-math sheet (exercises page + answers page). */
export function MentalMathSheetPage() {
  const { t } = useTranslation();
  const [seed, setSeed] = useState(todaySeed);
  const sheet = useMemo(() => generateMentalMathSheet(seed), [seed]);

  return (
    <main className="mental-math">
      <p className="mental-math-intro">{t("mentalMath.intro")}</p>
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
        <h1>{t("mentalMath.heading")}</h1>
        <div className="mental-math-header">
          <span>
            {t("mentalMath.date")} {BLANK}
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
            {t("mentalMath.score")} ____ / {sheet.length}
          </span>
        </div>
        <div className="mental-math-grid">
          {sheet.map((e, i) => (
            <div key={i}>
              {e.expression} = {BLANK}
            </div>
          ))}
        </div>
      </section>

      <section className="mental-math-page mental-math-answers">
        <h2>{t("mentalMath.answers")}</h2>
        <div className="mental-math-grid">
          {sheet.map((e, i) => (
            <div key={i}>
              {e.expression} = {e.score}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
