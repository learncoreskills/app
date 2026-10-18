import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { ActivityStage } from "./ActivityStage.js";
import type { SceneOutcome } from "@learncoreskills/activity-ui";
import { linedPoint, scatterPoints, seededRandom, shuffled } from "@learncoreskills/activity-ui";

const presentation: QuestionPresentation = {
  kind: "choice",
  prompt: "Which has FEWER?",
  options: [
    { id: "a", label: "🎈🎈🎈" },
    { id: "b", label: "🐤🐤🐤🐤🐤" },
  ],
  scene: {
    type: "pick-group",
    groups: [
      { optionId: "a", emoji: "🎈", count: 3 },
      { optionId: "b", emoji: "🐤", count: 5 },
    ],
    layoutSeed: 1234,
  },
};

function renderPick(
  outcome: SceneOutcome = "pending",
  answerHandler: ((a: string) => void) | null = vi.fn(),
) {
  const onAnswer = answerHandler ?? undefined;
  const utils = render(
    <ActivityStage
      questionId="q1"
      presentation={presentation}
      outcome={outcome}
      {...(onAnswer && { onAnswer })}
    >
      <button type="button">default option</button>
    </ActivityStage>,
  );
  const items = () => Array.from(utils.container.querySelectorAll<HTMLElement>(".pick-item"));
  return { ...utils, items, onAnswer };
}

describe("pick-group scene", () => {
  it("mixes every object into one field, shows the prompt, and replaces the default answer buttons", () => {
    const { items } = renderPick();
    expect(screen.getByRole("group", { name: "Which has FEWER?" })).toBeInTheDocument();
    expect(screen.getByText("Which has FEWER?")).toBeInTheDocument();
    expect(items()).toHaveLength(8);
    expect(items().filter((el) => el.textContent === "🎈")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "default option" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3 objects" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5 objects" })).toBeInTheDocument();
  });

  it("answers with the tapped object's group, once, and highlights that group", async () => {
    const user = userEvent.setup();
    const { items, onAnswer } = renderPick();
    const chick = items().find((el) => el.textContent === "🐤")!;
    await user.click(chick);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("b");
    expect(items().filter((el) => el.classList.contains("pick-item--picked"))).toHaveLength(5);
    expect(screen.getByRole("button", { name: "5 objects" })).toHaveClass("pick-choice--picked");

    await user.click(items().find((el) => el.textContent === "🎈")!);
    await user.click(screen.getByRole("button", { name: "3 objects" }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it("can be answered with the group buttons (keyboard path)", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderPick();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("a");
  });

  it("lines the groups up after answering, marking the objects with no partner", () => {
    const { items, container } = renderPick("wrong");
    expect(container.querySelector(".pick-field")).toHaveClass("pick-field--lined");
    const extras = items().filter((el) => el.classList.contains("pick-item--extra"));
    expect(extras).toHaveLength(2);
    expect(extras.every((el) => el.textContent === "🐤")).toBe(true);
    // Paired columns: the i-th balloon and i-th chick share the same x.
    const balloonXs = items()
      .filter((el) => el.textContent === "🎈")
      .map((el) => el.style.left)
      .sort();
    const chickXs = items()
      .filter((el) => el.textContent === "🐤")
      .map((el) => el.style.left);
    expect(balloonXs.every((x) => chickXs.includes(x))).toBe(true);
    expect(screen.getByRole("button", { name: "3 objects" })).toBeDisabled();
  });

  it("keeps the same scatter for the same question and never stacks two objects", () => {
    const first = renderPick()
      .items()
      .map((el) => `${el.textContent}@${el.style.left},${el.style.top}`);
    const spots = first.map((s) => s.split("@")[1]);
    expect(new Set(spots).size).toBe(spots.length);
    document.body.innerHTML = "";
    const second = renderPick()
      .items()
      .map((el) => `${el.textContent}@${el.style.left},${el.style.top}`);
    expect(second).toEqual(first);
  });

  it("falls back to the default answer controls when the caller can't take an in-scene answer", () => {
    renderPick("pending", null);
    expect(screen.getByRole("button", { name: "default option" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3 objects" })).toBeDisabled();
  });
});

describe("seededLayout", () => {
  it("is deterministic per seed and stays in [0, 1)", () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    const values = Array.from({ length: 100 }, () => a());
    expect(values).toEqual(Array.from({ length: 100 }, () => b()));
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it("shuffles without losing or duplicating items", () => {
    expect(shuffled([1, 2, 3, 4, 5], seededRandom(3)).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("scatters inside the field, one point per object", () => {
    expect(scatterPoints(0, seededRandom(1))).toEqual([]);
    const points = scatterPoints(20, seededRandom(1));
    expect(points).toHaveLength(20);
    expect(points.every((p) => p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100)).toBe(true);
  });

  it("lines rows up evenly with aligned columns", () => {
    expect(linedPoint(0, 2, 0, 4).x).toBe(linedPoint(1, 2, 0, 4).x);
    expect(linedPoint(0, 2, 0, 4).y).toBeLessThan(linedPoint(1, 2, 0, 4).y);
  });
});

describe("pick-group 051 extensions", () => {
  function renderWith(extra: Record<string, unknown>, onAnswer = vi.fn()) {
    const p = {
      ...presentation,
      scene: { ...(presentation.scene as object), ...extra },
    } as unknown as QuestionPresentation;
    const utils = render(
      <ActivityStage questionId="q2" presentation={p} outcome="pending" onAnswer={onAnswer}>
        <button type="button">default option</button>
      </ActivityStage>,
    );
    return { ...utils, onAnswer };
  }

  it("labels each group button with its count", () => {
    renderWith({});
    expect(screen.getByRole("button", { name: "3 objects" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5 objects" })).toBeInTheDocument();
  });

  it("offers a 'Same' button (>=44px target) that answers 'same'", async () => {
    const { onAnswer } = renderWith({ allowSame: true });
    const same = screen.getByRole("button", { name: "Same" });
    expect(same.className).toContain("pick-choice");
    await userEvent.click(same);
    expect(onAnswer).toHaveBeenCalledWith("same");
  });

  it("multi: toggles groups and submits sorted ids on Done", async () => {
    const { onAnswer } = renderWith({ multi: true });
    const done = screen.getByRole("button", { name: "Done" });
    expect(done).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "5 objects" }));
    await userEvent.click(screen.getByRole("button", { name: "3 objects" }));
    expect(onAnswer).not.toHaveBeenCalled();
    await userEvent.click(done);
    expect(onAnswer).toHaveBeenCalledWith("a,b");
  });

  it("multi: tapping a selected group again deselects it", async () => {
    const { onAnswer } = renderWith({ multi: true });
    const three = screen.getByRole("button", { name: "3 objects" });
    await userEvent.click(three);
    await userEvent.click(three);
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("draws art-key glyphs instead of emoji and shows prompt cards", () => {
    const { container } = renderWith({
      groups: [
        { optionId: "a", emoji: "🔺", count: 2, glyph: "shape:triangle" },
        { optionId: "b", emoji: "⭐", count: 3, glyph: "shape:star" },
      ],
      prompts: [{ glyph: "shape:circle" }],
    });
    expect(container.querySelectorAll(".pick-item svg").length).toBe(5);
    expect(container.querySelector(".pick-prompt svg")).not.toBeNull();
  });

  it("draws a group of zero as one tappable empty placeholder that answers its own id", async () => {
    const { container, onAnswer } = renderWith({
      groups: [
        { optionId: "a", emoji: "🧺", count: 0 },
        { optionId: "b", emoji: "🍎", count: 2 },
      ],
    });
    const empty = container.querySelectorAll(".pick-item--empty");
    expect(empty).toHaveLength(1);
    expect(container.querySelectorAll(".pick-item")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "empty" })).toBeInTheDocument();
    await userEvent.click(empty[0] as HTMLElement);
    expect(onAnswer).toHaveBeenCalledWith("a");
  });
});
