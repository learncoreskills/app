import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { ClockFaceScene as ClockFaceData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { hourHandAngle, minuteHandAngle, snapAngle } from "../src/scenes/ClockFaceScene.js";
import { isAnsweringScene, isSceneSupported, SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

const set: ClockFaceData = { type: "clock-face", hour: 3, minute: 30, mode: "set", layoutSeed: 1 };
const show: ClockFaceData = { ...set, mode: "show" };

function renderScene(scene: ClockFaceData, opts: { outcome?: SceneOutcome; reducedMotion?: boolean; answer?: boolean } = {}) {
  const onAnswer = opts.answer === false ? undefined : vi.fn();
  const utils = render(
    <SceneView
      scene={scene}
      label="Set the clock"
      outcome={opts.outcome ?? "pending"}
      reducedMotion={opts.reducedMotion ?? true}
      {...(onAnswer && { onAnswer })}
    />,
  );
  return { ...utils, onAnswer };
}

const done = () => screen.getByRole("button", { name: "Done" });
const hand = (container: HTMLElement, name: "hour" | "minute") => container.querySelector<HTMLElement>(`.cf-hand--${name}`)!;

describe("clock-face scene", () => {
  it("is a registered scene; only `set` mode is answering", () => {
    expect(isSceneSupported(set)).toBe(true);
    expect(isAnsweringScene(set)).toBe(true);
    expect(isAnsweringScene(show)).toBe(false);
  });

  it("show mode draws a face with 12 numerals, 60 ticks and both hands, with no controls", () => {
    const { container } = renderScene(show);
    expect(screen.getByRole("img", { name: "Set the clock" })).toBeInTheDocument();
    expect(container.querySelectorAll(".cf-tick")).toHaveLength(60);
    expect(container.querySelectorAll(".cf-num")).toHaveLength(12);
    expect(container.querySelector("button")).toBeNull();
    expect(hand(container, "minute")).toHaveAttribute("data-angle", "180");
    // Half past three: the hour hand sits half way between 3 and 4.
    expect(hand(container, "hour")).toHaveAttribute("data-angle", "105");
  });

  it("computes hand angles so the hour hand moves with the minutes", () => {
    expect(hourHandAngle(12, 0)).toBe(0);
    expect(hourHandAngle(3, 0)).toBe(90);
    expect(hourHandAngle(6, 30)).toBe(195);
    expect(minuteHandAngle(15)).toBe(90);
    expect(snapAngle("minute", 92)).toBe(15);
    expect(snapAngle("minute", 359)).toBe(0);
    expect(snapAngle("hour", 0)).toBe(12);
    expect(snapAngle("hour", 95)).toBe(3);
    expect(snapAngle("hour", -30)).toBe(11);
  });

  it("names the clock time in words for assistive technology unless the scene gives its own label", () => {
    const { container, rerender } = renderScene(show);
    expect(container.querySelector(".cf-face")).toHaveAttribute("aria-label", "Clock showing half past 3");
    rerender(<SceneView scene={{ ...show, ariaLabel: "Clock A" }} label="x" outcome="pending" reducedMotion />);
    expect(container.querySelector(".cf-face")).toHaveAttribute("aria-label", "Clock A");
  });

  it("starts both hands at 12 and keeps Done off until the child moves a hand", async () => {
    const user = userEvent.setup();
    const { container, onAnswer } = renderScene(set);
    expect(hand(container, "hour")).toHaveAttribute("data-angle", "0");
    expect(hand(container, "minute")).toHaveAttribute("data-angle", "0");
    expect(done()).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Hour 3" }));
    expect(done()).toBeEnabled();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("taps a hand, then a numeral: the hour hand snaps to the hour, the minute hand to n x 5", async () => {
    const user = userEvent.setup();
    const { container, onAnswer } = renderScene(set);
    await user.click(screen.getByRole("button", { name: "Hour 3" }));
    await user.click(screen.getByRole("button", { name: /^Minute hand/ }));
    expect(screen.getByRole("button", { name: /^Minute hand/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "30 minutes" }));
    expect(hand(container, "hour")).toHaveAttribute("data-angle", "105");
    expect(hand(container, "minute")).toHaveAttribute("data-angle", "180");
    expect(screen.getByRole("status")).toHaveTextContent("Clock set to half past 3");
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("3:30");
    expect(done()).toBeDisabled();
  });

  it("submits a padded minute (12:05) and a different time for a wrong setting", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene(set);
    await user.click(screen.getByRole("button", { name: "Hour 12" }));
    await user.click(screen.getByRole("button", { name: /^Minute hand/ }));
    await user.click(screen.getByRole("button", { name: "5 minutes" }));
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("12:05");
    expect(onAnswer).not.toHaveBeenCalledWith("12:00");
  });

  it("drags a hand round the face and snaps: minute to 5s, hour to the hour", () => {
    const { container, onAnswer } = renderScene(set);
    const face = container.querySelector<HTMLElement>(".cf-face")!;
    face.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });
    const minuteGrip = screen.getByRole("button", { name: /^Minute hand/ });
    fireEvent.pointerDown(minuteGrip, { clientX: 100, clientY: 60 });
    // Pointer to the right of the centre (3 o'clock), slightly off: snaps to 15 minutes.
    fireEvent.pointerMove(face, { clientX: 190, clientY: 105 });
    expect(hand(container, "minute")).toHaveAttribute("data-angle", "90");
    fireEvent.pointerUp(face);
    fireEvent.pointerMove(face, { clientX: 100, clientY: 190 }); // no drag in progress: ignored
    expect(hand(container, "minute")).toHaveAttribute("data-angle", "90");

    const hourGrip = screen.getByRole("button", { name: /^Hour hand/ });
    fireEvent.pointerDown(hourGrip, { clientX: 100, clientY: 90 });
    fireEvent.pointerMove(face, { clientX: 100, clientY: 190 }); // straight down: 6
    fireEvent.pointerUp(face);
    fireEvent.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("6:15");
  });

  it("steps a focused knob with the arrow keys", async () => {
    const user = userEvent.setup();
    const { container } = renderScene(set);
    screen.getByRole("button", { name: /^Minute hand/ }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(hand(container, "minute")).toHaveAttribute("data-angle", "60");
    await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    expect(hand(container, "minute")).toHaveAttribute("data-angle", "330");
    screen.getByRole("button", { name: /^Hour hand/ }).focus();
    await user.keyboard("{ArrowRight}");
    expect(hand(container, "hour")).toHaveAttribute("data-angle", "57.5");
  });

  it("leaves a fixed hand alone and offers no knob for it", async () => {
    const user = userEvent.setup();
    const { container, onAnswer } = renderScene({ ...set, hour: 4, minute: 0, editable: "minute" });
    expect(screen.queryByRole("button", { name: /^Hour hand/ })).toBeNull();
    expect(hand(container, "hour")).toHaveAttribute("data-angle", "120");
    await user.click(screen.getByRole("button", { name: "30 minutes" }));
    expect(hand(container, "hour")).toHaveAttribute("data-angle", "135");
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("4:30");
  });

  it("with only the hour editable the minute hand stays where the scene put it", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene({ ...set, hour: 1, minute: 0, editable: "hour" });
    expect(screen.queryByRole("button", { name: /^Minute hand/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Hour 7" }));
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("7:00");
  });

  it("is read-only after the outcome is known and shows the hint after a miss", async () => {
    const user = userEvent.setup();
    const { rerender } = renderScene(set);
    await user.click(screen.getByRole("button", { name: "Hour 3" }));
    await user.click(done());
    rerender(<SceneView scene={set} label="x" outcome="wrong" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByText("Not quite. Look at where each hand points.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hour 4" })).toBeDisabled();
  });

  it("does not take answers without an onAnswer handler", async () => {
    const user = userEvent.setup();
    renderScene(set, { answer: false });
    await user.click(screen.getByRole("button", { name: "Hour 3" }));
    expect(done()).toBeDisabled();
  });

  it("sweeps the hands only when motion is allowed, with 44px targets", () => {
    const reduced = renderScene(set, { reducedMotion: true });
    expect(reduced.container.querySelector(".cf-hand--anim")).toBeNull();
    reduced.unmount();
    const moving = renderScene(set, { reducedMotion: false });
    expect(moving.container.querySelectorAll(".cf-hand--anim")).toHaveLength(2);
    for (const b of moving.container.querySelectorAll(".cf-num, .cf-grip")) expect(b).toHaveClass("sk-target");
  });

  it("has en and fr strings for every clock-face key", () => {
    const keys = keysWithPrefix("scene.clock-face.");
    expect(keys).toContain("scene.clock-face.label");
    const gaps = keyParityGaps(keys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
