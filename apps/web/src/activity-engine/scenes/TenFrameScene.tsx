import { useState } from "react";

import type { TenFrameScene as TenFrameSceneData } from "@learncoreskills/plugin-engine";

import { useTranslation } from "../../i18n/useTranslation.js";
import { DoneButton, useAnnounce } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";
import { useFlash } from "../useFlash.js";

const CELLS_PER_FRAME = 10;
const MAX_FRAMES = 2;

/**
 * One or two 5×2 ten-frames, filled left-to-right, top row first (the standard ten-frame reading
 * order). With `flashMs` the counters vanish after the flash and come back once feedback shows.
 * With `hidden`, every cell after `filled` sits under a leaf; the leaf lifts once the child has answered
 * and shows the hidden counters.
 */
export function TenFrameScene(props: SceneRendererProps<TenFrameSceneData>) {
  if (props.scene.tapFill !== undefined) return <TenFrameFill {...props} />;
  return <TenFramePlain {...props} />;
}

function TenFramePlain({ scene, outcome, reducedMotion }: SceneRendererProps<TenFrameSceneData>) {
  const hidden = useFlash(scene.flashMs, outcome !== "pending", reducedMotion);
  const filled = Math.max(0, Math.min(scene.filled, CELLS_PER_FRAME * MAX_FRAMES));
  const hiddenCount = scene.hidden === undefined ? 0 : Math.max(0, scene.hidden);
  const hasLeaf = scene.hidden !== undefined;
  const lifted = outcome !== "pending";
  const frameCount = Math.max(1, Math.ceil((filled + hiddenCount) / CELLS_PER_FRAME));

  return (
    <div className={`scene-ten-frames${outcome === "correct" ? " scene--celebrate" : ""}`}>
      {Array.from({ length: frameCount }, (_, f) => (
        <div key={f} className={`scene-ten-frame${hidden ? " scene-ten-frame--hidden" : ""}`}>
          {Array.from({ length: CELLS_PER_FRAME }, (_, c) => {
            const index = f * CELLS_PER_FRAME + c;
            const isFilled = index < filled || (hasLeaf && index < filled + hiddenCount);
            const isCovered = hasLeaf && index >= filled;
            return (
              <span key={c} className={`scene-cell${isFilled ? " scene-cell--filled" : ""}`}>
                {isFilled && (
                  <span
                    className="scene-item"
                    style={
                      reducedMotion ? undefined : { animationDelay: `${(index * 50).toString()}ms` }
                    }
                  >
                    {scene.emoji ?? "●"}
                  </span>
                )}
                {isCovered && (
                  <span className={`scene-leaf${lifted ? " scene-leaf--lifted" : ""}`} aria-hidden="true">
                    {index === filled ? "🍃" : ""}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * Build mode (051 F6): tap an empty cell to add a counter (left to right, top row first), tap an added
 * counter to take it back, press Done. Counters already on the frame (`prefilled`) stay; the frame
 * never takes more than `target` (a full frame bounces back softly, never an error). The answer is
 * how many were ADDED. Counters you add are a second colour, so "5 and 5 make 10" is visible.
 */
function TenFrameFill({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<TenFrameSceneData>) {
  const fill = scene.tapFill!;
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const prefilled = Math.max(0, Math.min(fill.prefilled ?? 0, CELLS_PER_FRAME));
  const cap = Math.max(prefilled, Math.min(fill.target, CELLS_PER_FRAME));
  const [count, setCount] = useState(prefilled);
  const [bounce, setBounce] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const locked = submitted || outcome !== "pending" || onAnswer === undefined;

  function press(cell: number) {
    if (locked || cell < prefilled) return;
    if (cell < count) {
      // Taking a counter back removes the last one added, whichever added counter was tapped.
      const next = count - 1;
      setCount(next);
      setBounce(null);
      announce(t("scene.tapFill.frameAria", { filled: next, empty: CELLS_PER_FRAME - next }));
      return;
    }
    if (count >= cap) {
      setBounce(cell);
      announce(t("scene.tapFill.full"));
      return;
    }
    setBounce(null);
    setCount(count + 1);
    announce(t("scene.tapFill.frameAria", { filled: count + 1, empty: CELLS_PER_FRAME - count - 1 }));
  }

  function submit() {
    if (locked || onAnswer === undefined) return;
    setSubmitted(true);
    onAnswer(String(count - prefilled));
  }

  return (
    <div className={`scene-ten-fill${outcome === "correct" ? " scene--celebrate" : ""}`}>
      <div
        className="scene-ten-frames"
        role="group"
        aria-label={t("scene.tapFill.frameAria", { filled: count, empty: CELLS_PER_FRAME - count })}
      >
        <div className="scene-ten-frame">
          {Array.from({ length: CELLS_PER_FRAME }, (_, cell) => {
            const filled = cell < count;
            const added = filled && cell >= prefilled;
            return (
              <button
                key={cell}
                type="button"
                className={[
                  "scene-cell sk-target tf-cell",
                  filled ? "scene-cell--filled" : "",
                  added ? "tf-cell--added" : "",
                  bounce === cell && !reducedMotion ? "tf-cell--bounce" : "",
                  bounce === cell ? "tf-cell--full" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-pressed={filled}
                aria-label={t(filled ? "scene.tapFill.takeBack" : "scene.tapFill.add")}
                disabled={locked || cell < prefilled}
                onClick={() => press(cell)}
              >
                {filled && <span className="scene-item" aria-hidden="true">{scene.emoji ?? "●"}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <p className="tf-count" aria-hidden="true">
        {t("scene.tapFill.count", { n: count })}
      </p>
      <div className="bs-actions">
        <DoneButton onClick={submit} disabled={locked}>
          {t("scene.button.done")}
        </DoneButton>
      </div>
      {region}
    </div>
  );
}
