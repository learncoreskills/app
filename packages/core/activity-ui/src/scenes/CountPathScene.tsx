import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";

import type { CountPathScene as CountPathSceneData } from "@learncoreskills/plugin-engine";

import type { PlainStringKey } from "../translation.js";
import { useTranslation } from "../translation.js";
import { useAnnounce } from "../scene-kit/index.js";
import { useNumberWord } from "../numberWords.js";
import { speak } from "../speech.js";
import { COUNT_PATH_HOP_MS, COUNT_PATH_STUMBLE_MS } from "../sceneTiming.js";
import type { SceneRendererProps } from "../sceneTypes.js";

export type FlawKind = "skip" | "repeat" | "swap" | "missed" | "air";

/**
 * Where a counting first goes wrong (counting from 1) and how: a number said twice (repeat), a
 * number jumped over (skip), two numbers out of order (swap), an object never touched (`null` pad:
 * missed) or a number said where there is no object (`noObject` pad: air). null for a right counting.
 */
export function findFlaw(
  numbers: readonly (number | null)[],
  noObject: readonly number[] = [],
): { index: number; kind: FlawKind } | null {
  for (let i = 0; i < numbers.length; i++) {
    const n = numbers[i];
    if (n === null || n === undefined) return { index: i, kind: "missed" };
    if (noObject.includes(i)) return { index: i, kind: "air" };
    if (n === i + 1) continue;
    if (i > 0 && n === numbers[i - 1]) return { index: i, kind: "repeat" };
    if (n > i + 1 && !numbers.slice(i + 1).includes(i + 1)) return { index: i, kind: "skip" };
    return { index: i, kind: "swap" };
  }
  return null;
}

/** The kind, no-blame caption shown under the lane the child picked, per mistake kind (050). */
const FLAW_CAPTION = {
  skip: "countPath.flaw.skip",
  repeat: "countPath.flaw.repeat",
  swap: "countPath.flaw.swap",
  missed: "countPath.flaw.untouched",
  air: "countPath.flaw.extra",
} as const satisfies Record<FlawKind, string>;

const STUMBLE_STEPS = Math.ceil(COUNT_PATH_STUMBLE_MS / COUNT_PATH_HOP_MS);
/** Numerals get a dot pattern underneath while paths are short enough for pads to stay big. */
const DOTS_UP_TO = 5;

/**
 * "Which counting is right?" as a pond (049-activity-engine): one lane per option, a frog on the
 * bank and a lily-pad path with the numbers that option says. The child taps a lane. The frog hops
 * it pad by pad, lighting each number; on a wrong lane it stumbles with a splash where the counting
 * breaks (a ghost pad shows a skipped number), then the right lane's frog hops the true sequence.
 */
export function CountPathScene(props: SceneRendererProps<CountPathSceneData>) {
  if (props.scene.tap !== undefined) return <CountPathTap {...props} />;
  return <CountPathLanes {...props} />;
}

function CountPathLanes({
  scene,
  outcome,
  reducedMotion,
  onAnswer,
  correctAnswer,
}: SceneRendererProps<CountPathSceneData>) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const answered = outcome !== "pending";
  const locked = answered || picked !== null || onAnswer === undefined;

  const columns = Math.max(1, ...scene.paths.map((p) => p.numbers.length)) + 1;
  const showDots = columns - 1 <= DOTS_UP_TO;
  const rightPath =
    scene.paths.find((p) => p.optionId === correctAnswer) ??
    scene.paths.find((p) => findFlaw(p.numbers, p.noObject) === null);
  const pickedPath = scene.paths.find((p) => p.optionId === picked);
  const pickedFlaw =
    pickedPath && pickedPath !== rightPath
      ? findFlaw(pickedPath.numbers, pickedPath.noObject)
      : null;

  // Timeline, in hops: the picked wrong lane up to its flaw, a stumble pause, then the right lane.
  const wrongHops = pickedFlaw ? pickedFlaw.index + 1 : 0;
  const rightStart = pickedFlaw ? wrongHops + STUMBLE_STEPS : 0;
  const totalSteps = rightStart + (rightPath?.numbers.length ?? 0) + 1;

  useEffect(() => {
    if (!answered) return;
    if (reducedMotion) {
      setStep(totalSteps);
      return;
    }
    const timer = setInterval(() => {
      setStep((s) => {
        if (s + 1 >= totalSteps) clearInterval(timer);
        return Math.min(s + 1, totalSteps);
      });
    }, COUNT_PATH_HOP_MS);
    return () => clearInterval(timer);
  }, [answered, reducedMotion, totalSteps]);

  function pick(optionId: string) {
    if (locked || onAnswer === undefined) return;
    setPicked(optionId);
    onAnswer(optionId);
  }

  return (
    <div className="scene-count-path">
      {scene.paths.map((path) => {
        const isPicked = path.optionId === picked;
        const isRight = path === rightPath;
        // Frog position on this lane: -1 = on the bank, k = on pad k.
        let frog = -1;
        let stumbling = false;
        let lit = 0;
        if (answered && isPicked && pickedFlaw) {
          frog = Math.min(step, wrongHops) - 1;
          stumbling = step >= wrongHops;
          lit = Math.min(step, pickedFlaw.index);
        } else if (answered && isRight) {
          frog = Math.min(Math.max(step - rightStart, 0), path.numbers.length) - 1;
          lit = frog + 1;
        }
        const revealed = answered && isRight && step >= totalSteps;
        const className = [
          "cp-lane",
          isPicked ? "cp-lane--picked" : "",
          stumbling ? "cp-lane--stumble" : "",
          answered && isRight && step > rightStart ? "cp-lane--right" : "",
          revealed ? "cp-lane--done" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const at = (column: number) => `${(((column + 0.5) / columns) * 100).toFixed(2)}%`;

        const caption = answered && isPicked && pickedFlaw ? FLAW_CAPTION[pickedFlaw.kind] : null;

        return (
          <Fragment key={path.optionId}>
            <button
              type="button"
              className={className}
              disabled={locked}
              aria-label={path.numbers.map((n) => n ?? t("countPath.skippedObject")).join(", ")}
              onClick={() => pick(path.optionId)}
            >
              <span className="cp-track" style={{ "--cp-columns": columns } as CSSProperties}>
                <span className="cp-bank" aria-hidden="true" />
                {path.numbers.map((n, k) => {
                  const flaw = stumbling && pickedFlaw?.index === k;
                  return (
                    <span
                      key={k}
                      className={`cp-pad${n === null ? " cp-pad--unlit" : ""}${path.noObject?.includes(k) ? " cp-pad--empty" : ""}${k < lit && n !== null ? " cp-pad--lit" : ""}${flaw ? ` cp-pad--flaw cp-pad--${pickedFlaw.kind}` : ""}`}
                      aria-hidden="true"
                    >
                      {scene.emoji !== undefined && !path.noObject?.includes(k) && (
                        <span className="cp-obj">{scene.emoji}</span>
                      )}
                      {n !== null && <span className="cp-num">{n}</span>}
                      {showDots && n !== null && scene.emoji === undefined && (
                        <span className="cp-dots">
                          {Array.from({ length: n }, (_, d) => (
                            <span key={d} className="cp-dot" />
                          ))}
                        </span>
                      )}
                    </span>
                  );
                })}
                {stumbling && pickedFlaw?.kind === "skip" && (
                  <span
                    className="cp-ghost"
                    aria-hidden="true"
                    style={{ left: `${(((pickedFlaw.index + 1) / columns) * 100).toFixed(2)}%` }}
                  >
                    {pickedFlaw.index + 1}
                  </span>
                )}
                <span
                  className={`cp-frog cp-frog--${frog % 2 === 0 ? "a" : "b"}${stumbling ? " cp-frog--stumble" : ""}`}
                  aria-hidden="true"
                  style={{ left: at(frog + 1) }}
                >
                  🐸
                </span>
                {stumbling && (
                  <span className="cp-splash" aria-hidden="true" style={{ left: at(frog + 1) }}>
                    💦
                  </span>
                )}
              </span>
            </button>
            {caption && (
              <p role="status" className="cp-caption">
                {t(caption)}
              </p>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

/** Which kind of wrong number a keypad press was, as an i18n key (079 F2). */
export function keypadFlaw(pressed: number, expected: number, previous: number | undefined, down: boolean): string {
  if (previous !== undefined && pressed === previous) return "scene.count-path.hint.repeat";
  if (down ? pressed > expected : pressed < expected) return "scene.count-path.hint.wrongWay";
  return "scene.count-path.hint.skip";
}

/**
 * Touch-once stepping stones (051 F6): one path of stones; the last `tap.target` shown stones are
 * tapped in order (each lights up and says its number, so the child counts along), then a "?" stone
 * waits for the answer controls. `direction: "down"` stacks the stones as a countdown launch pad.
 * 079 F2: `tap.speak` also speaks the number word; `tap.gaps` blanks some numerals until tapped;
 * `tap.keypad` replaces tapping the stone by pressing the next number on a keypad (a wrong number
 * gets a kind hint: said already / wrong way / jumped over); `theme: "launch"` makes the pad a rocket.
 */
function CountPathTap({ scene, outcome, reducedMotion, onReady }: SceneRendererProps<CountPathSceneData>) {
  const tap = scene.tap!;
  const { t, lang } = useTranslation();
  const word = useNumberWord();
  const { announce, region } = useAnnounce();
  const numbers = (scene.paths[0]?.numbers ?? []).filter((n): n is number => n !== null);
  const required = Math.max(0, Math.min(tap.target ?? numbers.length, numbers.length));
  const firstTappable = numbers.length - required;
  const [tapped, setTapped] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const done = tapped >= required;
  const answered = outcome !== "pending";
  const readyFired = useRef(false);
  const keypad = tap.keypad;
  const down = tap.direction === "down";

  useEffect(() => {
    if (done && !readyFired.current) {
      readyFired.current = true;
      onReady?.();
    }
  }, [done, onReady]);

  function advance(index: number) {
    setTapped(tapped + 1);
    setHint(null);
    const n = numbers[index]!;
    announce(t("scene.tap.said", { n }));
    if (tap.speak === true) speak(word(n), lang);
  }

  function press(index: number) {
    if (answered || keypad !== undefined || index !== firstTappable + tapped) return;
    advance(index);
  }

  function pressKey(value: number) {
    if (answered || done) return;
    const index = firstTappable + tapped;
    const expected = numbers[index]!;
    if (value === expected) {
      advance(index);
      return;
    }
    const flaw = keypadFlaw(value, expected, numbers[index - 1], down);
    setHint(flaw);
  }

  const launched = scene.theme === "launch" && done;
  const hiddenNumeral = (index: number, lit: boolean): boolean =>
    !lit && index >= firstTappable && (keypad !== undefined || tap.tags !== "numbers" || tap.gaps?.includes(index) === true);
  return (
    <div
      className={`scene-count-path cp-tap${down ? " cp-tap--down" : ""}${scene.theme === "launch" ? " cp-tap--launch" : ""}${launched ? " cp-tap--launched" : ""}${reducedMotion ? " cp-tap--still" : ""}`}
      data-tapped={tapped}
      data-required={required}
    >
      <div className="cp-tap-track">
        {numbers.map((n, index) => {
          const lit = index < firstTappable + tapped;
          const isNext = index === firstTappable + tapped && !answered;
          const isLast = lit && index === firstTappable + tapped - 1;
          const blank = hiddenNumeral(index, lit);
          return (
            <button
              key={index}
              type="button"
              className={[
                "sk-target cp-stone cp-pad",
                lit ? "cp-pad--lit" : "",
                isNext ? "cp-stone--next" : "",
                isLast && tap.highlightLast === true ? "cp-stone--last" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-label={blank ? t("scene.count-path.stoneBlank") : t("scene.tap.stoneAria", { n })}
              aria-pressed={lit}
              disabled={answered || !isNext || keypad !== undefined}
              onClick={() => press(index)}
            >
              <span className="cp-num" aria-hidden="true">
                {blank ? "" : n}
              </span>
            </button>
          );
        })}
        <span
          className="cp-stone cp-pad cp-stone--ask"
          role="img"
          aria-label={t("scene.tap.askStone")}
        >
          <span className="cp-num" aria-hidden="true">
            {launched ? "🚀" : "?"}
          </span>
        </span>
      </div>
      {keypad !== undefined && (
        <div className="cp-keypad" role="group" aria-label={t("scene.count-path.keypadLabel")}>
          {Array.from({ length: keypad.max + 1 }, (_, value) => (
            <button
              key={value}
              type="button"
              className="sk-target cp-key"
              aria-label={t("scene.count-path.keyAria", { n: value })}
              disabled={answered || done}
              onClick={() => pressKey(value)}
            >
              {value}
            </button>
          ))}
        </div>
      )}
      {hint !== null && (
        <p className="cp-caption" role="status">
          {t(hint as PlainStringKey)}
        </p>
      )}
      {launched && (
        <p className="cp-caption" role="status">
          {t("scene.count-path.launched")}
        </p>
      )}
      {region}
    </div>
  );
}
