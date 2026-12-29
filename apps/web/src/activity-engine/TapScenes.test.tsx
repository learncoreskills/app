import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { CountersScene, CountPathScene, TenFrameScene } from "@learncoreskills/plugin-engine";

import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { keyParityGaps, keysWithPrefix } from "../i18n/keyParity.js";
import { ActivityStage } from "./ActivityStage.js";
import { SceneView } from "@learncoreskills/activity-ui";
import { tapTag } from "@learncoreskills/activity-ui";
import type { SceneOutcome } from "@learncoreskills/activity-ui";

const counters = (extra: Partial<CountersScene> = {}): CountersScene => ({
  type: "counters",
  groups: [{ emoji: "🍎", count: 4 }],
  tap: { tags: "numbers", highlightLast: true },
  ...extra,
});

function view(
  scene: CountersScene | CountPathScene | TenFrameScene,
  opts: { outcome?: SceneOutcome; reducedMotion?: boolean; onAnswer?: (a: string) => void; onReady?: () => void } = {},
) {
  return render(
    <SceneView
      scene={scene}
      label="scene"
      outcome={opts.outcome ?? "pending"}
      reducedMotion={opts.reducedMotion ?? true}
      {...(opts.onAnswer && { onAnswer: opts.onAnswer })}
      {...(opts.onReady && { onReady: opts.onReady })}
    />,
  );
}

const objects = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLButtonElement>(".tap-obj"));
const tags = (c: HTMLElement) => Array.from(c.querySelectorAll(".tap-tag")).map((t) => t.textContent);

describe("counters tap mode", () => {
  it("tags each tapped object with the number said, in tap order, and highlights the last one", async () => {
    const user = userEvent.setup();
    const { container } = view(counters());
    expect(objects(container)).toHaveLength(4);
    await user.click(objects(container)[2]!);
    await user.click(objects(container)[0]!);
    expect(tags(container)).toEqual(["2", "1"]);
    expect(objects(container)[0]!.className).toContain("tap-obj--last");
    expect(objects(container)[2]!.className).not.toContain("tap-obj--last");
    expect(screen.getByRole("status")).toHaveTextContent("2");
  });

  it("touches each object once and reports ready only after every required tap", async () => {
    const user = userEvent.setup();
    const onReady = vi.fn();
    const { container } = view(counters(), { onReady });
    await user.click(objects(container)[0]!);
    expect(objects(container)[0]).toBeDisabled();
    for (const i of [1, 2]) await user.click(objects(container)[i]!);
    expect(onReady).not.toHaveBeenCalled();
    await user.click(objects(container)[3]!);
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(objects(container).every((o) => o.disabled)).toBe(true);
  });

  it("stops at `target` taps", async () => {
    const user = userEvent.setup();
    const onReady = vi.fn();
    const { container } = view(counters({ tap: { tags: "numbers", target: 2 } }), { onReady });
    await user.click(objects(container)[0]!);
    await user.click(objects(container)[1]!);
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(objects(container)[2]).toBeDisabled();
  });

  it("covers `hidden` objects with a badge cloth and counts on from them", async () => {
    const user = userEvent.setup();
    const onReady = vi.fn();
    const { container } = view(counters({ groups: [{ emoji: "⭐", count: 5 }], tap: { tags: "numbers", hidden: 3 } }), {
      onReady,
    });
    expect(screen.getByRole("img", { name: "3 under the cloth" })).toHaveTextContent("3");
    expect(objects(container)).toHaveLength(2);
    await user.click(objects(container)[0]!);
    expect(tags(container)).toEqual(["4"]);
    await user.click(objects(container)[1]!);
    expect(tags(container)).toEqual(["4", "5"]);
    expect(onReady).toHaveBeenCalled();
  });

  it("counts down and removes tapped objects without tags", async () => {
    const user = userEvent.setup();
    expect(tapTag(1, 5, 0, "down")).toBe(5);
    expect(tapTag(2, 5, 0, "up")).toBe(2);
    expect(tapTag(2, 5, 3, "up")).toBe(5);
    const { container } = view(counters({ tap: { tags: "none", remove: true, target: 2 } }));
    await user.click(objects(container)[1]!);
    expect(objects(container)[1]!.className).toContain("tap-obj--gone");
    expect(tags(container)).toEqual([]);
    expect(screen.getByRole("status")).toHaveTextContent("taken away");
  });

  it("is deterministic in scatter layout and still labels every object", () => {
    const scene = counters({ layout: "scatter", layoutSeed: 7, groups: [{ emoji: "🍎", count: 6 }] });
    const a = view(scene).container.innerHTML;
    const b = view(scene).container.innerHTML;
    expect(a).toBe(b);
    const { container } = view(counters({ layout: "clusters", groups: [{ emoji: "🍎", count: 5 }] }));
    expect(container.querySelectorAll(".tap-cluster")).toHaveLength(2);
    expect(objects(container).map((o) => o.getAttribute("aria-label"))).toContain("Object 5 of 5");
  });

  it("renders exactly as before without the new fields (Count in Order, Touch Once unchanged)", () => {
    const { container } = view({ type: "counters", groups: [{ emoji: "🍎", count: 3 }] });
    expect(container.querySelector(".scene-counters")).not.toBeNull();
    expect(container.querySelector(".tap-obj")).toBeNull();
    expect(container.querySelectorAll(".scene-item")).toHaveLength(3);
  });

  it("has no animation hook under reduced motion", () => {
    const { container } = view(counters(), { reducedMotion: true });
    expect(container.querySelector(".tap--still")).not.toBeNull();
  });
});

describe("activity stage gating", () => {
  const presentation = (scene: NonNullable<QuestionPresentation["scene"]>): QuestionPresentation => ({
    kind: "choice",
    prompt: "How many?",
    options: [{ id: "4", label: "4" }],
    scene,
  });

  it("keeps the answer controls back until the child has tapped every object", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ActivityStage
        questionId="q"
        presentation={presentation(counters({ groups: [{ emoji: "🍎", count: 2 }] }))}
        outcome="pending"
      >
        <button type="button">answer 4</button>
      </ActivityStage>,
    );
    expect(screen.queryByText("answer 4")).toBeNull();
    await user.click(objects(container)[0]!);
    expect(screen.queryByText("answer 4")).toBeNull();
    await user.click(objects(container)[1]!);
    expect(screen.getByText("answer 4")).toBeInTheDocument();
  });

  it("shows the controls straight away for an ordinary scene", () => {
    render(
      <ActivityStage
        questionId="q"
        presentation={presentation({ type: "counters", groups: [{ emoji: "🍎", count: 2 }] })}
        outcome="pending"
      >
        <button type="button">answer 4</button>
      </ActivityStage>,
    );
    expect(screen.getByText("answer 4")).toBeInTheDocument();
  });
});

describe("count-path tap mode", () => {
  const stones = (extra: Partial<NonNullable<CountPathScene["tap"]>> = {}): CountPathScene => ({
    type: "count-path",
    paths: [{ optionId: "tap", numbers: [11, 12, 13, 14] }],
    tap: { tags: "numbers", target: 2, ...extra },
  });

  it("makes the child tap the last stones in order, then asks for the next one", async () => {
    const user = userEvent.setup();
    const onReady = vi.fn();
    const { container } = view(stones(), { onReady });
    const buttons = () => Array.from(container.querySelectorAll<HTMLButtonElement>(".cp-stone:not(.cp-stone--ask)"));
    expect(buttons().map((b) => b.disabled)).toEqual([true, true, false, true]);
    await user.click(buttons()[3]!);
    expect(onReady).not.toHaveBeenCalled();
    await user.click(buttons()[2]!);
    await user.click(buttons()[3]!);
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("14");
    expect(container.querySelector(".cp-stone--ask")).toHaveTextContent("?");
  });

  it("draws a countdown tower for direction down", () => {
    const { container } = view(stones({ direction: "down" }));
    expect(container.querySelector(".cp-tap--down")).not.toBeNull();
  });
});

describe("ten-frame tapFill mode", () => {
  const fill = (target: number, prefilled = 0): TenFrameScene => ({
    type: "ten-frame",
    filled: prefilled,
    emoji: "🐞",
    tapFill: { target, prefilled },
  });
  const cells = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLButtonElement>(".tf-cell"));

  it("adds counters on tap, takes them back, and submits how many were ADDED", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    const { container } = view(fill(10, 3), { onAnswer });
    expect(cells(container).filter((c) => c.getAttribute("aria-pressed") === "true")).toHaveLength(3);
    expect(cells(container)[0]).toBeDisabled();
    for (let i = 0; i < 5; i++) await user.click(cells(container)[3 + i]!);
    await user.click(cells(container)[7]!);
    expect(container.querySelector(".tf-count")).toHaveTextContent("7 so far");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("4");
  });

  it("never overfills: a full frame bounces back softly and says so", async () => {
    const user = userEvent.setup();
    const { container } = view(fill(9, 8), { onAnswer: vi.fn() });
    await user.click(cells(container)[8]!);
    await user.click(cells(container)[9]!);
    expect(container.querySelector(".tf-count")).toHaveTextContent("9 so far");
    expect(screen.getByRole("status")).toHaveTextContent("The frame is full!");
  });

  it("announces filled and empty counts and uses the real Done button; locked once answered", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    const { container } = view(fill(10), { onAnswer, reducedMotion: true });
    await user.click(cells(container)[0]!);
    expect(screen.getByRole("status")).toHaveTextContent("1 filled, 9 empty");
    expect(screen.getByRole("group", { name: "1 filled, 9 empty" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
    expect(onAnswer).toHaveBeenCalledWith("1");
    expect(container.querySelector(".tf-cell--bounce")).toBeNull();
  });

  it("keeps the plain display ten-frame unchanged", () => {
    const { container } = view({ type: "ten-frame", filled: 4 });
    expect(container.querySelector(".tf-cell")).toBeNull();
    expect(container.querySelectorAll(".scene-item")).toHaveLength(4);
  });
});

describe("tap strings", () => {
  it("has English and French for every scene.tap / scene.tapFill key", () => {
    const keys = [...keysWithPrefix("scene.tap."), ...keysWithPrefix("scene.tapFill.")];
    expect(keys.length).toBeGreaterThanOrEqual(10);
    const gaps = keyParityGaps(keys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});

describe("F6 activity hints", () => {
  const prefixes = [
    "howManyLastTag.",
    "howManyAllTogether.",
    "emptyBasket.",
    "countOn.",
    "count.thirty.",
    "count.back.",
    "makeTen.",
    "estimate.",
    "tenFrame.feedback.fullRow",
    "tenFrame.feedback.countEmpty",
  ];

  it("has an English and a French line for every hint the nine redesigned activities can show", () => {
    const keys = prefixes.flatMap((p) => keysWithPrefix(p));
    expect(keys.length).toBeGreaterThanOrEqual(26);
    const gaps = keyParityGaps(keys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
    expect(gaps.identical).toEqual([]);
  });
});
