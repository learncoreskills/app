import { GUEST_ID } from "../storage/guest.js";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { LESSON_SLOTS, STAGE_LIST } from "../domain/mentalMath/techniques/index.js";
import { useProfiles } from "../hooks/useProfiles.js";
import type { PlainStringKey } from "../i18n/strings.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { isLessonDone, isLessonUnlocked, loadMathTipsProgress } from "../storage/mathTipsProgress.js";
import "./MathTipsPage.css";

/** Id used for progress when no child profile is active. */
export { GUEST_ID };

/** 089/091: the stages of mental-math technique lessons, with locked/open/done state, stars and best time. */
export function MathTipsListPage() {
  const { t, lang } = useTranslation();
  const { activeChildId } = useProfiles();
  const progress = useMemo(() => loadMathTipsProgress(activeChildId ?? GUEST_ID), [activeChildId]);
  const base = `/${lang}/mathematics/math-tips`;

  return (
    <main className="math-tips">
      <h1>{t("mathTips.title")}</h1>
      <p>{t("mathTips.intro")}</p>
      <p>
        <Link to={`/${lang}/mathematics/math-sheet`}>{t("mathTips.sheetLink")}</Link>
      </p>
      {STAGE_LIST.map((stage) => (
        <section key={stage} className="math-tips-stage" aria-labelledby={`math-tips-stage-${stage}`}>
          <h2 id={`math-tips-stage-${stage}`}>
            {stage}. {t(`mathTips.stage.${stage}` as PlainStringKey)}
          </h2>
          <ol className="math-tips-rows">
            {LESSON_SLOTS.filter((s) => s.stage === stage).map((slot) => {
              const unlocked = isLessonUnlocked(progress, slot.id);
              const done = isLessonDone(progress, slot.id);
              const record = progress.lessons[slot.id];
              const name =
                slot.kind === "review"
                  ? `${t("mathTips.review")} ${slot.reviewNumber}`
                  : t(`mathTips.technique.${slot.techniqueId}.name` as PlainStringKey);
              const status = done ? t("mathTips.done") : unlocked ? t("mathTips.open") : t("mathTips.locked");
              const stars = record?.stars ?? 0;
              return (
                <li
                  key={slot.slot}
                  value={slot.slot}
                  className={`math-tips-row math-tips-${done ? "done" : unlocked ? "open" : "locked"}${slot.kind === "review" ? " math-tips-review" : ""}`}
                >
                  {unlocked ? (
                    <Link to={`${base}/${slot.id}`} className="math-tips-name">
                      {name}
                    </Link>
                  ) : (
                    <span className="math-tips-name" aria-disabled="true">
                      {name}
                    </span>
                  )}
                  <span className="math-tips-status">{status}</span>
                  <span className="math-tips-row-actions">
                    {unlocked && (
                      <Link to={`${base}/${slot.id}/drill`} aria-label={`${t("mathTips.practise")}: ${name}`}>
                        {t("mathTips.practise")}
                      </Link>
                    )}
                    <Link to={`${base}/${slot.id}/sheet`} aria-label={`${t("mathTips.print")}: ${name}`}>
                      {t("mathTips.print")}
                    </Link>
                  </span>
                  {done && (
                    <span className="math-tips-stars" aria-label={`${stars} / 3 ${t("mathTips.starsLabel")}`}>
                      {"★".repeat(stars)}
                      {"☆".repeat(3 - stars)}
                    </span>
                  )}
                  {done && record?.bestAvgSeconds != null && (
                    <span className="math-tips-best">
                      {t("mathTips.bestTime")}: {record.bestAvgSeconds.toFixed(1)} {t("mathTips.secondsUnit")}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </main>
  );
}
