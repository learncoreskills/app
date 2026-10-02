import type { CountersScene as CountersSceneData } from "@learncoreskills/plugin-engine";

import type { SceneRendererProps } from "../sceneTypes.js";
import { useFlash } from "../useFlash.js";

const POP_STAGGER_MS = 70;

/**
 * Groups of objects in trays (rows of five, so 6+ are countable at a glance), popping in one by
 * one; an operator chip sits between groups and an arithmetic scene ends with "= ?". On a correct
 * answer every object does a little bounce wave.
 */
export function CountersScene({
  scene,
  outcome,
  reducedMotion,
}: SceneRendererProps<CountersSceneData>) {
  const hidden = useFlash(scene.flashMs, outcome !== "pending");
  const isArithmetic = scene.operator === "+" || scene.operator === "-";
  let itemIndex = 0;

  return (
    <div
      className={`scene-counters${scene.operator === "vs" ? " scene-counters--vs" : ""}${outcome === "correct" ? " scene--celebrate" : ""}`}
    >
      {scene.groups.map((group, g) => (
        <div key={g} className="scene-counters-cluster">
          {g > 0 && scene.operator && (
            <span
              className={`scene-operator scene-operator--${scene.operator === "vs" ? "vs" : "math"}`}
            >
              {scene.operator === "-" ? "−" : scene.operator}
            </span>
          )}
          <div
            className={`scene-tray${hidden ? " scene-tray--hidden" : ""}`}
            data-count={group.count}
          >
            {Array.from({ length: group.count }, (_, i) => {
              const delay = (itemIndex++ * POP_STAGGER_MS).toString();
              return (
                <span
                  key={i}
                  className="scene-item"
                  style={reducedMotion ? undefined : { animationDelay: `${delay}ms` }}
                >
                  {group.emoji}
                </span>
              );
            })}
          </div>
        </div>
      ))}
      {isArithmetic && <span className="scene-operator scene-operator--math">= ?</span>}
    </div>
  );
}
