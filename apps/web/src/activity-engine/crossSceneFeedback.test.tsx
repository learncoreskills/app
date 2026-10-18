import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { keyParityGaps } from "../i18n/keyParity.js";
import { strings } from "../i18n/strings.js";
import { ActivityStage } from "./ActivityStage.js";
import { NEW_SCENES } from "../../../../packages/core/activity-ui/tests/sceneFixtures.js";
import { SceneView } from "@learncoreskills/activity-ui";
import type { SceneOutcome } from "@learncoreskills/activity-ui";

// 051 T110: for every new scene, a wrong answer shows its specific misconception message, leaves the
// scene ready to try again (a new question mounts fresh, never a dead end), keeps explaining across
// repeated misses and shows the finished picture, and a correct answer marks the stage as correct.

const en = strings.en as Record<string, string>;
const hintKeys = NEW_SCENES.map((f) => f.wrongHint!);

function mount(f: (typeof NEW_SCENES)[number], outcome: SceneOutcome, onAnswer = vi.fn()) {
  return (
    <SceneView scene={f.scene} label={f.label} outcome={outcome} reducedMotion onAnswer={onAnswer} />
  );
}

describe("misconception feedback for every new scene", () => {
  it("has an English and French message for every scripted misconception", () => {
    const gaps = keyParityGaps(hintKeys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });

  for (const f of NEW_SCENES) {
    describe(f.name, () => {
      it("names the specific mistake with its own message after a wrong answer", async () => {
        const user = userEvent.setup();
        const { container, rerender } = render(mount(f, "pending"));
        expect(container.querySelector("[role='status']:not(.sk-live)")).toBeNull();
        await f.answerWrong!(user, container);
        rerender(mount(f, "wrong"));
        expect(screen.getByText(en[f.wrongHint!]!)).toBeInTheDocument();
      });

      it("never dead-ends: a retry question mounts interactive, and repeated misses keep explaining", async () => {
        const user = userEvent.setup();
        for (let attempt = 0; attempt < 3; attempt++) {
          // Each new question re-keys the stage (ActivityStage does the same), so state starts fresh.
          const view = render(<div key={attempt}>{mount(f, "pending")}</div>);
          const done = screen.getByRole("button", { name: "Done" });
          expect(done).toBeDisabled();
          await f.answerWrong!(user, view.container);
          view.rerender(<div key={attempt}>{mount(f, "wrong")}</div>);
          expect(screen.getByText(en[f.wrongHint!]!)).toBeInTheDocument();
          // After the miss the answer is locked for this question (no double submit) ...
          expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
          view.unmount();
        }
      });

      it("sets data-outcome=correct on the stage for a correct answer, and wrong for a miss", () => {
        const presentation: QuestionPresentation = { kind: "equation", equation: f.label, scene: f.scene };
        for (const outcome of ["correct", "wrong"] as const) {
          const { container, unmount } = render(
            <ActivityStage questionId={`${f.name}-${outcome}`} presentation={presentation} outcome={outcome} onAnswer={vi.fn()}>
              <span />
            </ActivityStage>,
          );
          expect(container.querySelector(".activity-stage")).toHaveAttribute("data-outcome", outcome);
          unmount();
        }
      });
    });
  }

  it("escalates to a reveal of the answer once a miss is final (measure-compare shows why)", async () => {
    const f = NEW_SCENES.find((x) => x.name === "measure-compare")!;
    const user = userEvent.setup();
    const { container, rerender } = render(mount(f, "pending"));
    expect(container.querySelector(".mc-reveal")).toBeNull();
    await f.answerWrong!(user, container);
    rerender(mount(f, "wrong"));
    expect(container.querySelector(".mc-reveal")).not.toBeNull();
  });

  it("every misconception key follows the scene.<type>.<kind> or <pluginId>.<kind> pattern", () => {
    for (const f of NEW_SCENES) {
      expect(f.wrongHint, f.name).toMatch(/^(scene\.[a-z-]+\.[A-Za-z.]+|[A-Za-z-]+\.[A-Za-z.]+)$/);
    }
  });
});
