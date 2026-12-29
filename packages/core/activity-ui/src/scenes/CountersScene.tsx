import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { CountersScene as CountersSceneData } from "@learncoreskills/plugin-engine";

import { useTranslation } from "../translation.js";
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
  if (props.scene.step !== undefined) return <CountersStep {...props} />;
  return <CountersPlain {...props} />;
}

/**
 * +1 / -1 step mode (079 F8): the groups show, and one button adds (`plus`) or takes away (`minus`)
 * one object of the last group. Pressing it once changes the picture (the new object is outlined, a
 * removed one stays as a faded ghost) and unlocks the answer controls, so the child acts before answering.
 */
function CountersStep(props: SceneRendererProps<CountersSceneData>) {
  const { scene, onReady } = props;
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [stepped, setStepped] = useState(false);
  const plus = scene.step === "plus";
  const last = scene.groups.length - 1;
  const canStep = plus || (scene.groups[last]?.count ?? 0) > 0;
  const shown: CountersSceneData = stepped
    ? {
        ...scene,
        groups: scene.groups.map((g, i) => (i === last ? { ...g, count: g.count + (plus ? 1 : -1) } : g)),
        transform: plus ? "add" : "remove",
      }
    : scene;

  function press() {
    if (stepped || !canStep || props.outcome !== "pending") return;
    setStepped(true);
    announce(t(plus ? "scene.counters.addedOne" : "scene.counters.tookOne"));
    onReady?.();
  }

  return (
    <div className="scene-counters-step">
      <CountersPlain {...props} scene={shown} />
      <button
        type="button"
        className="sk-target counters-step"
        disabled={stepped || !canStep || props.outcome !== "pending"}
        onClick={press}
      >
        <span aria-hidden="true">{plus ? "+1" : "−1"}</span>
        <span className="counters-step-label">{t(plus ? "scene.counters.addOne" : "scene.counters.takeOne")}</span>
      </button>
      {region}
    </div>
  );
}

function CountersPlain({ scene, outcome, reducedMotion }: SceneRendererProps<CountersSceneData>) {
  const { t } = useTranslation();
  const [replays, setReplays] = useState(0);
  const hidden = useFlash(scene.flashMs, outcome !== "pending", reducedMotion, replays);
  if (scene.pairing === true && scene.groups.length === 2 && outcome !== "pending") {
    return <CountersPairing scene={scene} reducedMotion={reducedMotion} />;
  }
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
            className={`scene-tray${group.count === 0 ? " scene-tray--empty" : ""}${hidden ? " scene-tray--hidden" : ""}${g === scene.groups.length - 1 && scene.transform ? ` scene-tray--${scene.transform}` : ""}`}
            data-count={group.count}
          >
            {group.count === 0 && (
              <span className="scene-empty" aria-hidden="true">
                🧺
              </span>
            )}
            {g === scene.groups.length - 1 && scene.covered === true && outcome === "pending" && (
              <span className="tap-cloth counters-cloth" role="img" aria-label={t("scene.counters.cloth")} />
            )}
            {Array.from({ length: group.count }, (_, i) => {
              const delay = (itemIndex++ * POP_STAGGER_MS).toString();
              return (
                <span
                  key={i}
                  className={`scene-item${g === scene.groups.length - 1 && scene.transform === "add" && i === group.count - 1 ? " scene-item--added" : ""}`}
                  style={reducedMotion ? undefined : { animationDelay: `${delay}ms` }}
                >
                  {group.emoji}
                </span>
              );
            })}
            {g === scene.groups.length - 1 && scene.transform === "remove" && (
              <span className="scene-item scene-item--gone" aria-hidden="true">
                {group.emoji}
              </span>
            )}
          </div>
        </div>
      ))}
      {scene.replay === true && scene.flashMs !== undefined && hidden && (
        <button type="button" className="sk-target counters-replay" onClick={() => setReplays(replays + 1)}>
          {t("scene.counters.showAgain")}
        </button>
      )}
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

/**
 * One-to-one pairing (079 F4): after an answer the two groups line up in columns, a line joins each
 * pair, and the objects with no partner glow - "who has extras" is seen, not told.
 */
function CountersPairing({ scene, reducedMotion }: { scene: CountersSceneData; reducedMotion: boolean }) {
  const { t } = useTranslation();
  const [a, b] = scene.groups as [CountersSceneData["groups"][number], CountersSceneData["groups"][number]];
  const paired = Math.min(a.count, b.count);
  const columns = Math.max(a.count, b.count);
  const left = Math.abs(a.count - b.count);
  return (
    <div
      className="scene-counters scene-counters--paired"
      role="group"
      aria-label={t("scene.counters.pairedAria", { paired, left })}
      style={{ "--pair-columns": columns } as CSSProperties}
    >
      {Array.from({ length: columns }, (_, i) => {
        const hasA = i < a.count;
        const hasB = i < b.count;
        const pair = hasA && hasB;
        return (
          <div key={i} className="pair-col">
            <span className={`scene-item${hasA ? "" : " scene-item--none"}${hasA && !hasB ? " scene-item--leftover" : ""}`} aria-hidden="true">
              {hasA ? a.emoji : ""}
            </span>
            <span
              className={`pair-line${pair ? " pair-line--on" : ""}`}
              aria-hidden="true"
              style={reducedMotion ? undefined : { animationDelay: `${(i * POP_STAGGER_MS).toString()}ms` }}
            />
            <span className={`scene-item${hasB ? "" : " scene-item--none"}${hasB && !hasA ? " scene-item--leftover" : ""}`} aria-hidden="true">
              {hasB ? b.emoji : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
