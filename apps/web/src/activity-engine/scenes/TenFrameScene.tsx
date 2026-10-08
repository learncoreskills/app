import type { TenFrameScene as TenFrameSceneData } from "@learncoreskills/plugin-engine";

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
export function TenFrameScene({
  scene,
  outcome,
  reducedMotion,
}: SceneRendererProps<TenFrameSceneData>) {
  const hidden = useFlash(scene.flashMs, outcome !== "pending");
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
