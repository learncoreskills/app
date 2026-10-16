import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { encodeClockTime, type ClockFaceScene as ClockFaceData } from "@learncoreskills/plugin-engine";
import { useTranslation } from "../../i18n/useTranslation.js";
import { DoneButton, useAnnounce } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";

type Hand = "hour" | "minute";

const NUMERALS = Array.from({ length: 12 }, (_, i) => i + 1);
const TICKS = Array.from({ length: 60 }, (_, i) => i);

/** Clock angle in degrees (0 = 12 o'clock, clockwise) of the hour hand: it creeps on with the minutes. */
export const hourHandAngle = (hour: number, minute: number): number => (hour % 12) * 30 + minute / 2;
export const minuteHandAngle = (minute: number): number => minute * 6;

/** Point at `angle` degrees and `radius` percent of the clock's width, as CSS percent left/top. */
function at(angle: number, radius: number): { left: string; top: string } {
  const rad = (angle * Math.PI) / 180;
  return { left: `${(50 + radius * Math.sin(rad)).toFixed(2)}%`, top: `${(50 - radius * Math.cos(rad)).toFixed(2)}%` };
}

/** Snaps a pointer angle to the hour (1-12) or to the nearest 5 minutes (0-55). */
export function snapAngle(hand: Hand, angle: number): number {
  const step = Math.round((((angle % 360) + 360) % 360) / 30) % 12;
  return hand === "hour" ? step || 12 : step * 5;
}

/**
 * "Read / set the clock" (072). `show` draws the hands (display only). `set` lets the child move the editable
 * hand(s): drag a hand's knob round the face, or pick the hand and tap a numeral (hour n, or n x 5 minutes);
 * arrow keys step a focused knob. Done submits `H:MM`. A hand that is not editable stays where the scene put it.
 */
export function ClockFaceScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<ClockFaceData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const setting = scene.mode === "set";
  const editable = scene.editable ?? "both";
  const canHour = setting && editable !== "minute";
  const canMinute = setting && editable !== "hour";
  const [hour, setHour] = useState(canHour ? 12 : scene.hour);
  const [minute, setMinute] = useState(canMinute ? 0 : scene.minute);
  const [active, setActive] = useState<Hand>(canHour ? "hour" : "minute");
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const faceRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<Hand | null>(null);
  const locked = submitted || outcome !== "pending" || onAnswer === undefined;

  const shownHour = setting ? hour : scene.hour;
  const shownMinute = setting ? minute : scene.minute;
  const words = t("scene.clock-face.time", { hour: shownHour, minute: shownMinute });

  function move(hand: Hand, value: number) {
    if (locked) return;
    const nextHour = hand === "hour" ? value : hour;
    const nextMinute = hand === "minute" ? value : minute;
    if (hand === "hour") setHour(value);
    else setMinute(value);
    setTouched(true);
    announce(t("scene.clock-face.set", { time: t("scene.clock-face.time", { hour: nextHour, minute: nextMinute }) }));
  }

  function onMove(e: PointerEvent) {
    const hand = dragging.current;
    const face = faceRef.current;
    if (hand === null || face === null || locked) return;
    const rect = face.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    if (dx === 0 && dy === 0) return;
    const value = snapAngle(hand, (Math.atan2(dx, -dy) * 180) / Math.PI);
    if (value !== (hand === "hour" ? hour : minute)) move(hand, value);
  }

  function grab(hand: Hand, e: PointerEvent) {
    if (locked) return;
    setActive(hand);
    dragging.current = hand;
    try {
      faceRef.current?.setPointerCapture?.(e.pointerId);
    } catch {
      // Pointer capture is a nicety (keeps the drag when the finger leaves the face).
    }
  }

  function release() {
    dragging.current = null;
  }

  function step(hand: Hand, e: KeyboardEvent) {
    const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (dir === 0) return;
    e.preventDefault();
    if (hand === "hour") move("hour", ((hour - 1 + dir + 12) % 12) + 1);
    else move("minute", (minute + dir * 5 + 60) % 60);
  }

  function pickNumeral(n: number) {
    if (active === "hour") move("hour", n);
    else move("minute", (n * 5) % 60);
  }

  function submit() {
    if (locked || !touched || onAnswer === undefined) return;
    setSubmitted(true);
    onAnswer(encodeClockTime(hour, minute));
  }

  const hourAngle = hourHandAngle(shownHour, shownMinute);
  const minuteAngle = minuteHandAngle(shownMinute);
  const handName = (hand: Hand) => t(hand === "hour" ? "scene.clock-face.hourHand" : "scene.clock-face.minuteHand");
  const grips: { hand: Hand; angle: number; radius: number; on: boolean }[] = [
    { hand: "hour", angle: hourAngle, radius: 12, on: canHour },
    { hand: "minute", angle: minuteAngle, radius: 26, on: canMinute },
  ];

  return (
    <div className={`scene-clock-face cf-${scene.mode}${reducedMotion ? " cf-still" : ""}${outcome === "correct" ? " cf-correct" : ""}`} data-mode={scene.mode}>
      <div
        ref={faceRef}
        className="cf-face"
        role={setting ? "group" : "img"}
        aria-label={scene.ariaLabel ?? t("scene.clock-face.showing", { time: words })}
        onPointerMove={onMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <svg className="cf-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <circle className="cf-rim" cx="50" cy="50" r="48" />
          {TICKS.map((i) => (
            <line
              key={i}
              className={i % 5 === 0 ? "cf-tick cf-tick--hour" : "cf-tick"}
              x1="50"
              y1="4"
              x2="50"
              y2={i % 5 === 0 ? "9" : "7"}
              transform={`rotate(${(i * 6).toString()} 50 50)`}
            />
          ))}
          <g className={`cf-hand cf-hand--hour${reducedMotion ? "" : " cf-hand--anim"}`} data-angle={hourAngle} style={{ transform: `rotate(${hourAngle.toString()}deg)` }}>
            <line x1="50" y1="50" x2="50" y2="28" />
          </g>
          <g className={`cf-hand cf-hand--minute${reducedMotion ? "" : " cf-hand--anim"}`} data-angle={minuteAngle} style={{ transform: `rotate(${minuteAngle.toString()}deg)` }}>
            <line x1="50" y1="50" x2="50" y2="14" />
          </g>
          <circle className="cf-pin" cx="50" cy="50" r="2.5" />
        </svg>
        {NUMERALS.map((n) =>
          setting ? (
            <button
              key={n}
              type="button"
              className="sk-target cf-num"
              style={at(n * 30, 40)}
              disabled={locked}
              aria-label={active === "hour" ? t("scene.clock-face.targetHour", { n }) : t("scene.clock-face.targetMinute", { n: (n * 5) % 60 })}
              onClick={() => pickNumeral(n)}
            >
              {n}
            </button>
          ) : (
            <span key={n} className="cf-num cf-num--plain" style={at(n * 30, 40)} aria-hidden="true">
              {n}
            </span>
          ),
        )}
        {grips
          .filter((g) => g.on)
          .map((g) => (
            <button
              key={g.hand}
              type="button"
              className={`sk-target cf-grip cf-grip--${g.hand}${active === g.hand ? " cf-grip--active" : ""}`}
              style={at(g.angle, g.radius)}
              data-hand={g.hand}
              disabled={locked}
              aria-pressed={active === g.hand}
              aria-label={t("scene.clock-face.handAt", { hand: handName(g.hand), value: g.hand === "hour" ? hour : minute })}
              onPointerDown={(e) => grab(g.hand, e)}
              onClick={() => setActive(g.hand)}
              onKeyDown={(e) => step(g.hand, e)}
            />
          ))}
      </div>
      {setting && (
        <div className="cf-actions">
          <DoneButton onClick={submit} disabled={locked || !touched}>
            {t("scene.button.done")}
          </DoneButton>
        </div>
      )}
      {outcome === "wrong" && submitted && (
        <p className="cf-flaw" role="status">
          {t("scene.clock-face.wrong")}
        </p>
      )}
      {region}
    </div>
  );
}
