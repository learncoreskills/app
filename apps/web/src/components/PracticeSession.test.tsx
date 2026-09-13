import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { readMasterySignals } from "../storage/masterySignals.js";
import { PracticeSession } from "./PracticeSession.js";

beforeEach(() => {
  window.localStorage.clear();
});

describe("PracticeSession", () => {
  it("starts on question 1 with no visible timer element", () => {
    render(
      <PracticeSession childId="alex" tier={1} onComplete={vi.fn()} feedbackDelayMs={0} />,
    );
    expect(screen.getByText("Question 1 of 10")).toBeInTheDocument();
    expect(screen.queryByText(/timer/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });

  it("shows correct feedback and advances after a correct answer", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession childId="alex" tier={1} onComplete={vi.fn()} feedbackDelayMs={50} />,
    );

    const answerInput = screen.getByLabelText("answer");
    const question = screen.getByText(/\+.*=/).textContent ?? "";
    const digits = question.match(/\d+/g)!.map(Number);
    const sum = digits[0]! + digits[1]!;
    await user.type(answerInput, String(sum));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText("Correct!")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")).toHaveLength(1);
    expect(readMasterySignals("alex")[0]?.correct).toBe(true);
  });

  it("reveals the correct answer and advances after a wrong answer", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession childId="alex" tier={1} onComplete={vi.fn()} feedbackDelayMs={50} />,
    );

    const answerInput = screen.getByLabelText("answer");
    await user.type(answerInput, "-99999");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText(/Not quite/)).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")[0]?.correct).toBe(false);
  });

  it("calls onComplete exactly once after all 10 questions are answered", async () => {
    const onComplete = vi.fn();
    const user = userEvent.setup();
    render(
      <PracticeSession childId="alex" tier={1} onComplete={onComplete} feedbackDelayMs={0} />,
    );

    for (let i = 0; i < 10; i++) {
      const answerInput = screen.getByLabelText("answer");
      await user.type(answerInput, "0");
      await user.click(screen.getByRole("button", { name: "Submit" }));
      if (i < 9) {
        await waitFor(() => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument());
      }
    }

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(readMasterySignals("alex")).toHaveLength(10);
  });
});
