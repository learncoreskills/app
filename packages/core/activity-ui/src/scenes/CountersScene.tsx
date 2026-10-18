import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { CountersScene as CountersSceneData } from "@learncoreskills/plugin-engine";

import { useTranslation } from "../../i18n/useTranslation.js";
import { useAnnounce } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";
import { scatterPoints, seededRandom } from "../seededLayout.js";
import { useFlash } from "../useFlash.js";

const POP_STAGGER_MS = 70;

/**
 * Groups of objects in trays (rows of five, so 6+ are countable at a glance), popping in one by
 * one; an operator chip sits between groups and an arithmetic scene ends with "= ?". On a correct
 * answer every object does a little bounce wave. With `tap` (051 F6) the child touches each object
 * once instead and hears/sees its number (see `CountersTap`).
 */
export function CountersScene(props: SceneRendererProps<CountersSceneData>) {
  if (props.scene.tap !== undefined) return <CountersTap {...props} />;
  return <CountersPlain {...props} />;
}

function CountersPlain({ scene, outcome, reducedMotion }: SceneRendererProps<CountersSceneData>) {
  const hidden = useFlash(scene.flashMs, outcome !== "pending", reducedMotion);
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

/**
 * The number a tap on the `pos`-th object (1-based tap order) says: counting up from after the
 * covered objects (`hidden`), or down from the total.
 */
export function tapTag(pos: number, total: number, hidden: number, direction: "up" | "down"): number {
  return direction === "down" ? total - pos + 1 : hidden + pos;
}

/**
 * Touch-once counting (051 F6): every object is a >=44px button; tapping it says and shows its
 * number once (`tags: "numbers"`), the last number glows (`highlightLast`), and after `target` taps
 * the scene reports ready so the answer controls unlock. The first `hidden` objects sit under a cloth
 * with a count badge (count on from there); `remove` makes a tapped object leave instead of tagged.
 */
function CountersTap({ scene, outcome, reducedMotion, onReady }: SceneRendererProps<CountersSceneData>) {
  const tap = scene.tap!;
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [order, setOrder] = useState<number[]>([]);
  const objects = scene.groups.flatMap((g) => Array.from({ length: g.count }, () => g.emoji));
  const covered = Math.min(tap.hidden ?? 0, objects.length);
  const tappable = objects.length - covered;
  const required = Math.min(tap.target ?? tappable, tappable);
  const direction = tap.direction ?? "up";
  const done = order.length >= required;
  const answered = outcome !== "pending";
  const readyFired = useRef(false);

  useEffect(() => {
    if (done && !readyFired.current) {
      readyFired.current = true;
      onReady?.();
    }
  }, [done, onReady]);

  function press(index: number) {
    if (answered || done || index < covered || order.includes(index)) return;
    setOrder([...order, index]);
    if (tap.tags === "numbers" && tap.remove !== true) {
      announce(t("scene.tap.said", { n: tapTag(order.length + 1, objects.length, covered, direction) }));
    } else if (tap.remove === true) {
      announce(t("scene.tap.removed"));
    }
  }

  const layout = scene.layout ?? "row";
  const points = layout === "scatter" ? scatterPoints(objects.length, seededRandom(scene.layoutSeed ?? 1)) : [];

  const object = (index: number) => {
    const pos = order.indexOf(index) + 1;
    const tapped = pos > 0;
    const isLast = tapped && pos === order.length;
    const removed = tapped && tap.remove === true;
    const tag = tapped && tap.tags === "numbers" && tap.remove !== true ? tapTag(pos, objects.length, covered, direction) : null;
    const point = points[index];
    const style: CSSProperties | undefined = point ? { left: `${point.x}%`, top: `${point.y}%` } : undefined;
    return (
      <button
        key={index}
        type="button"
        className={[
          "sk-target tap-obj",
          tapped ? "tap-obj--tapped" : "",
          isLast && tap.highlightLast === true && !removed ? "tap-obj--last" : "",
          removed ? "tap-obj--gone" : "",
          point ? "tap-obj--abs" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={style}
        aria-pressed={tapped}
        aria-label={t("scene.tap.objectAria", { n: index - covered + 1, total: tappable })}
        disabled={answered || done || index < covered || tapped}
        onClick={() => press(index)}
      >
        <span className="tap-glyph" aria-hidden="true">
          {objects[index]}
        </span>
        {tag !== null && (
          <span className="tap-tag" aria-hidden="true">
            {tag}
          </span>
        )}
      </button>
    );
  };

  const indexes = Array.from({ length: objects.length }, (_, i) => i).filter((i) => i >= covered || answered);

  return (
    <div
      className={`scene-counters-tap tap--${layout}${reducedMotion ? " tap--still" : ""}${outcome === "correct" ? " scene--celebrate" : ""}`}
      data-tapped={order.length}
      data-required={required}
    >
      {covered > 0 && !answered && (
        <span className="tap-cloth" role="img" aria-label={t("scene.tap.cloth", { n: covered })}>
          <span className="tap-cloth-badge">{covered}</span>
        </span>
      )}
      <div className={`tap-field${layout === "scatter" ? " tap-field--scatter" : ""}`} data-count={objects.length - (answered ? 0 : covered)}>
        {layout === "clusters" ? (
          <>
            <div className="tap-cluster">{indexes.slice(0, Math.ceil(indexes.length / 2)).map(object)}</div>
            <div className="tap-cluster">{indexes.slice(Math.ceil(indexes.length / 2)).map(object)}</div>
          </>
        ) : (
          indexes.map(object)
        )}
      </div>
      {region}
    </div>
  );
}
