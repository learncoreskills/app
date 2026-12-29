import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { MeasureCompareScene as MeasureCompareData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { measureCompareFlaw } from "../src/scenes/MeasureCompareScene.js";
import { SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

const base: MeasureCompareData = {
  type: "measure-compare",
  kind: "length",
  a: { id: "a", art: "shape:rect:wide", value: 6 },
  b: { id: "b", art: "shape:rect", value: 3 },
  reveal: "align",
  question: "longer",
  correctId: "a",
};

function renderScene(scene: MeasureCompareData, opts: { outcome?: SceneOutcome; reducedMotion?: boolean } = {}) {
  const onAnswer = vi.fn();
  const utils = render(
    <SceneView
      scene={scene}
      label="Which is longer?"
      outcome={opts.outcome ?? "pending"}
      reducedMotion={opts.reducedMotion ?? true}
      onAnswer={onAnswer}
    />,
  );
  return { ...utils, onAnswer };
}

describe("measure-compare scene", () => {
  it("shows two options, no Same button unless allowed, and a disabled Done", () => {
    renderScene(base);
    expect(screen.getByRole("group", { name: "Which is longer?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^First/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Second/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Same" })).toBeNull();
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  });

  it("submits the picked option id", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene(base);
    await user.click(screen.getByRole("button", { name: /^Second/ }));
    expect(screen.getByRole("button", { name: /^Second/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("b");
  });

  it("submits same when a tie is allowed", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene({ ...base, allowSame: true, correctId: "same", b: { ...base.b, value: 6 } });
    await user.click(screen.getByRole("button", { name: "Same" }));
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("same");
  });

  it("locks after answering so a second answer cannot be sent", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene(base);
    await user.click(screen.getByRole("button", { name: /^First/ }));
    await user.click(screen.getByRole("button", { name: "Done" }));
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it("under reduced motion the reveal appears at once, finished, and names the winner", () => {
    const { container } = renderScene(base, { outcome: "correct", reducedMotion: true });
    const reveal = container.querySelector(".mc-reveal");
    expect(reveal).not.toBeNull();
    expect(reveal).toHaveAttribute("data-step", "2");
    expect(reveal).toHaveAccessibleName(/longer/i);
    const bars = Array.from(container.querySelectorAll<HTMLElement>(".mc-bar")).map((b) => b.style.width);
    expect(bars).toEqual(["100%", "50%"]);
  });

  it.each(["align", "pour", "tip", "race", "apply"] as const)("renders the %s reveal", (reveal) => {
    const { container } = renderScene({ ...base, reveal }, { outcome: "correct" });
    expect(container.querySelector(`.mc-reveal[data-reveal="${reveal}"]`)).not.toBeNull();
  });

  it("explains a wrong answer with the kind's hint and offers no reveal before an answer", async () => {
    const { container, rerender } = renderScene(base);
    expect(container.querySelector(".mc-reveal")).toBeNull();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Second/ }));
    await user.click(screen.getByRole("button", { name: "Done" }));
    rerender(<SceneView scene={base} label="Which is longer?" outcome="wrong" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByText(/Line them up at the start/)).toBeInTheDocument();
  });

  it("picks the flaw by what went wrong", () => {
    expect(measureCompareFlaw(base, "same")).toBe("scene.measure-compare.flaw.same");
    expect(measureCompareFlaw({ ...base, correctId: "same" }, "a")).toBe("scene.measure-compare.flaw.notSame");
    expect(measureCompareFlaw({ ...base, kind: "weight" }, "b")).toBe("scene.measure-compare.flaw.weight");
  });

  it("has every string in English and French", () => {
    const gaps = keyParityGaps(keysWithPrefix("scene.measure-compare."));
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
