import { useState } from "react";
import { encodeMeasureCompare, type MeasureCompareScene as MeasureCompareData } from "@learncoreskills/plugin-engine";
import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { Art } from "../art/index.js";
import { artLabelKey } from "../art/keys.js";
import { DoneButton, useAnnounce, useRevealStep } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";

type Choice = "a" | "b" | "same";

/** i18n key of the hint a wrong answer earns: picking "same" wrongly (or missing a real tie) first, then the kind's own hint. */
export function measureCompareFlaw(scene: MeasureCompareData, answer: string): PlainStringKey {
  if (answer === "same") return "scene.measure-compare.flaw.same";
  if (scene.correctId === "same") return "scene.measure-compare.flaw.notSame";
  return `scene.measure-compare.flaw.${scene.kind}` as PlainStringKey;
}

/** The balance tilts toward the larger value (the heavier side dips). */
function balanceKey(a: number, b: number): string {
  return a === b ? "balance:level" : a > b ? "balance:left" : "balance:right";
}

/**
 * "Compare two things" (051 F5). Two big pictures (and a "same" button when a tie is possible); tap one,
 * press Done. After the answer a reveal shows why: `align` lines both up at the start, `pour` fills them to
 * one level, `tip` tilts a balance, `race` runs both lanes, `apply` counts the same tool on each. Reduced
 * motion jumps to the finished picture, which carries the same evidence (equal start, visible difference).
 */
export function MeasureCompareScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<MeasureCompareData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [picked, setPicked] = useState<Choice | null>(null);
  const [submitted, setSubmitted] = useState<Choice | null>(null);
  const locked = submitted !== null || outcome !== "pending" || onAnswer === undefined;
  const revealing = outcome !== "pending";
  const step = useRevealStep(2, revealing, reducedMotion);

  const options = [
    { id: "a" as const, data: scene.a, pos: t("scene.measure-compare.first") },
    { id: "b" as const, data: scene.b, pos: t("scene.measure-compare.second") },
  ];
  const nameOf = (art: string, pos: string): string => {
    const key = artLabelKey(art);
    return key !== null
      ? t("scene.measure-compare.optionAria", { pos, name: t(key as PlainStringKey) })
      : t("scene.measure-compare.optionPlain", { pos });
  };

  const choose = (id: Choice) => {
    if (locked) return;
    setPicked(id);
    announce(t("scene.announce.placed"));
  };

  const submit = () => {
    if (locked || picked === null || onAnswer === undefined) return;
    setSubmitted(picked);
    onAnswer(encodeMeasureCompare(picked));
  };

  const top = Math.max(scene.a.value, scene.b.value, 1);
  const pct = (v: number) => `${Math.round((v / top) * 100).toString()}%`;
  const winner: Choice = scene.correctId === "a" || scene.correctId === "b" ? scene.correctId : "same";
  const wrong = outcome === "wrong" && submitted !== null && submitted !== scene.correctId;
  const hint = wrong ? measureCompareFlaw(scene, submitted) : null;
  const how = t(`scene.measure-compare.reveal.${scene.reveal}` as PlainStringKey);
  const who = winner === "same" ? "" : (options.find((o) => o.id === winner)?.pos ?? "");
  const what = t(`scene.measure-compare.win.${winner === "same" ? "same" : scene.question}` as PlainStringKey);

  return (
    <div
      className={`scene-measure-compare mc-${scene.kind}${outcome === "correct" ? " mc-correct" : ""}${reducedMotion ? " mc-still" : ""}`}
      data-kind={scene.kind}
    >
      <div className="mc-options">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`sk-target mc-option${picked === o.id ? " mc-option--picked" : ""}${revealing && winner === o.id ? " mc-option--winner" : ""}`}
            data-option={o.id}
            aria-label={nameOf(o.data.art, o.pos)}
            aria-pressed={picked === o.id}
            disabled={locked}
            onClick={() => choose(o.id)}
          >
            <Art art={o.data.art} size={96} decorative />
          </button>
        ))}
      </div>
      {scene.allowSame === true && (
        <button
          type="button"
          className={`sk-target mc-same${picked === "same" ? " mc-option--picked" : ""}`}
          data-option="same"
          aria-pressed={picked === "same"}
          disabled={locked}
          onClick={() => choose("same")}
        >
          {t("scene.button.same")}
        </button>
      )}
      {!revealing && <p className="mc-pick">{t("scene.measure-compare.pick")}</p>}

      {revealing && step > 0 && (
        <div className="mc-reveal" data-reveal={scene.reveal} data-step={step} role="img" aria-label={`${how} ${what} ${who}`.trim()}>
          {scene.reveal === "tip" ? (
            <Art art={balanceKey(scene.a.value, scene.b.value)} size={120} decorative />
          ) : (
            options.map((o) => (
              <div key={o.id} className={`mc-lane mc-lane--${scene.reveal}${winner === o.id ? " mc-lane--winner" : ""}`} data-lane={o.id}>
                <span className="mc-bar" data-value={o.data.value} style={{ width: step >= 2 ? pct(o.data.value) : "0%" }} />
                {scene.reveal === "apply" && (
                  <span className="mc-units" aria-hidden="true">
                    {Array.from({ length: Math.min(o.data.value, 12) }, (_, i) => (
                      <i key={i} className="mc-unit" />
                    ))}
                  </span>
                )}
              </div>
            ))
          )}
          <p className="mc-caption">
            {how} {what}
          </p>
        </div>
      )}

      <div className="mc-actions">
        <DoneButton onClick={submit} disabled={locked || picked === null}>
          {t("scene.button.done")}
        </DoneButton>
      </div>
      {hint !== null && (
        <p className="mc-flaw" role="status">
          {t(hint)}
        </p>
      )}
      {region}
    </div>
  );
}
