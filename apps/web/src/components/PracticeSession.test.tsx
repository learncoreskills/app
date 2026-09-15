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
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "addition", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={0}
      />,
    );
    expect(screen.getByText("Question 1 of 10")).toBeInTheDocument();
    expect(screen.queryByText(/timer/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });

  it("shows correct feedback and advances after a correct answer", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "addition", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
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
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "addition", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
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
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "addition", grade: 1 }]}
        onComplete={onComplete}
        feedbackDelayMs={0}
      />,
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

  it.each([
    { exerciseKey: "subtraction", equationPattern: /-.*=/, competencyId: "math.subtraction.mental" },
    {
      exerciseKey: "multiplication",
      equationPattern: /×.*=/,
      competencyId: "math.multiplication.mental",
    },
    { exerciseKey: "division", equationPattern: /÷.*=/, competencyId: "math.division.mental" },
  ])(
    "supports the $exerciseKey operation end to end",
    async ({ exerciseKey, equationPattern, competencyId }) => {
      const user = userEvent.setup();
      render(
        <PracticeSession
          childId="alex"
          selections={[{ exerciseKey, grade: 1 }]}
          onComplete={vi.fn()}
          feedbackDelayMs={50}
        />,
      );

      const equationText = screen.getByText(equationPattern).textContent ?? "";
      const [left, right] = equationText.match(/\d+/g)!.map(Number);
      const answer =
        exerciseKey === "subtraction"
          ? left! - right!
          : exerciseKey === "multiplication"
            ? left! * right!
            : left! / right!;

      await user.type(screen.getByLabelText("answer"), String(answer));
      await user.click(screen.getByRole("button", { name: "Submit" }));

      expect(screen.getByText("Correct!")).toBeInTheDocument();
      await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
      expect(readMasterySignals("alex")[0]?.competencyId).toBe(competencyId);
      expect(readMasterySignals("alex")[0]?.correct).toBe(true);
    },
  );

  it("mixes operations in one session, recording each answered question under its own competencyId", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[
          { exerciseKey: "addition", grade: 1 },
          { exerciseKey: "subtraction", grade: 1 },
        ]}
        onComplete={vi.fn()}
        feedbackDelayMs={0}
      />,
    );

    const seenCompetencyIds = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const equationText = screen.getByText(/=/).textContent ?? "";
      const isAddition = equationText.includes("+");
      const digits = equationText.match(/\d+/g)!.map(Number);
      const answer = isAddition ? digits[0]! + digits[1]! : digits[0]! - digits[1]!;

      await user.type(screen.getByLabelText("answer"), String(answer));
      await user.click(screen.getByRole("button", { name: "Submit" }));
      if (i < 9) {
        await waitFor(() => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument());
      }
    }

    const signals = readMasterySignals("alex");
    expect(signals).toHaveLength(10);
    for (const signal of signals) {
      expect(signal.correct).toBe(true);
      seenCompetencyIds.add(signal.competencyId);
    }
    expect(seenCompetencyIds).toEqual(
      new Set(["math.addition.mental", "math.subtraction.mental"]),
    );
  });

  it("supports a baseline 'equation'-kind question end to end (concrete-addition-subtraction)", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "baseline-concrete-addition-subtraction", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
    );

    const equationText = (screen.getByText(/[+-]/).textContent ?? "").replace(/ = \?$/, "");
    const operator = equationText.includes(" + ") ? "+" : "-";
    const [leftPart, rightPart] = equationText.split(` ${operator} `);
    const leftCount = Array.from(leftPart!).length;
    const rightCount = Array.from(rightPart!).length;
    const answer = operator === "+" ? leftCount + rightCount : leftCount - rightCount;

    await user.type(screen.getByLabelText("answer"), String(answer));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText("Correct!")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")[0]?.competencyId).toBe("math.addition.baseline-concrete");
    expect(readMasterySignals("alex")[0]?.correct).toBe(true);
  });

  it("supports a baseline 'choice'-kind question end to end (shape-recognition), never revealing a raw option id", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "baseline-shape-recognition", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
    );

    const optionButtons = screen
      .getAllByRole("button")
      .filter((button): button is HTMLButtonElement => button instanceof HTMLButtonElement);
    expect(optionButtons.length).toBeGreaterThanOrEqual(2);
    const optionLabels = optionButtons.map((button) => button.textContent);

    await user.click(optionButtons[0]!);

    const correctBanner = screen.queryByText("Correct!");
    if (correctBanner) {
      expect(correctBanner).toBeInTheDocument();
    } else {
      const incorrectBanner = screen.getByText(/Not quite/);
      const revealedAnswer = incorrectBanner.textContent ?? "";
      // The revealed answer must be one of the option labels shown, never a raw option id
      // (contracts/question-presentation.contract.md rule 3).
      expect(optionLabels.some((label) => label && revealedAnswer.includes(label))).toBe(true);
      expect(revealedAnswer).not.toMatch(/shape-\w+/);
    }

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")[0]?.competencyId).toBe("math.geometry.baseline-shapes");
  });

  it("supports a number-sense 'equation'-kind question end to end (counting-range), whichever of its randomly-drawn question kinds appears first", async () => {
    // number-sense-counting-range mixes three question kinds (next/previous -> "equation",
    // compare -> "choice") within one session, and PracticeSession seeds its session from
    // Date.now() rather than a fixed test seed, so which kind lands first is not controllable
    // here — branch on whichever presentation actually renders (mirrors how the existing
    // 'choice'-kind test below doesn't know the correct answer in advance either).
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "number-sense-counting-range", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
    );

    const answerInput = screen.queryByLabelText("answer");
    if (answerInput) {
      const equationText = (screen.getByText(/ = \?$/).textContent ?? "").replace(/ = \?$/, "");
      const match = equationText.match(/^(-?\d+) ([+-]) 1$/);
      expect(match).not.toBeNull();
      const [, nStr, operator] = match!;
      const n = Number(nStr);
      const answer = operator === "+" ? n + 1 : n - 1;
      await user.type(answerInput, String(answer));
      await user.click(screen.getByRole("button", { name: "Submit" }));
    } else {
      const optionButtons = screen
        .getAllByRole("button")
        .filter((button): button is HTMLButtonElement => button instanceof HTMLButtonElement);
      expect(optionButtons.length).toBeGreaterThanOrEqual(2);
      await user.click(optionButtons[0]!);
    }

    expect(
      screen.queryByText("Correct!") ?? screen.getByText(/Not quite/),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")[0]?.competencyId).toBe("math.number-sense.counting-range");
  });

  it("supports a number-sense 'choice'-kind question end to end (odd-even), never revealing a raw option id", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "number-sense-odd-even", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
    );

    const optionButtons = screen
      .getAllByRole("button")
      .filter((button): button is HTMLButtonElement => button instanceof HTMLButtonElement);
    expect(optionButtons.length).toBeGreaterThanOrEqual(2);
    const optionLabels = optionButtons.map((button) => button.textContent);

    await user.click(optionButtons[0]!);

    const correctBanner = screen.queryByText("Correct!");
    if (correctBanner) {
      expect(correctBanner).toBeInTheDocument();
    } else {
      const incorrectBanner = screen.getByText(/Not quite/);
      const revealedAnswer = incorrectBanner.textContent ?? "";
      expect(optionLabels.some((label) => label && revealedAnswer.includes(label))).toBe(true);
      expect(revealedAnswer).not.toMatch(/^(odd|even)$/);
    }

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")[0]?.competencyId).toBe("math.number-sense.odd-even");
  });

  it("supports a place-value 'choice'-kind question end to end (rounding), never revealing a raw option id", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "place-value-rounding", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
    );

    const optionButtons = screen
      .getAllByRole("button")
      .filter((button): button is HTMLButtonElement => button instanceof HTMLButtonElement);
    expect(optionButtons.length).toBeGreaterThanOrEqual(2);
    const optionLabels = optionButtons.map((button) => button.textContent);

    await user.click(optionButtons[0]!);

    const correctBanner = screen.queryByText("Correct!");
    if (correctBanner) {
      expect(correctBanner).toBeInTheDocument();
    } else {
      const incorrectBanner = screen.getByText(/Not quite/);
      const revealedAnswer = incorrectBanner.textContent ?? "";
      expect(optionLabels.some((label) => label && revealedAnswer.includes(label))).toBe(true);
      expect(revealedAnswer).not.toMatch(/^opt-\d$/);
    }

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")[0]?.competencyId).toBe("math.place-value.rounding");
  });

  it("supports a place-value 'equation'-kind question end to end (powers-of-ten)", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "place-value-powers-of-ten", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={50}
      />,
    );

    const answerInput = screen.getByLabelText("answer");
    const equationText = (screen.getByText(/ = \?$/).textContent ?? "").replace(/ = \?$/, "");
    const match = equationText.match(/^(-?\d+) ([+-]) (\d+)$/);
    expect(match).not.toBeNull();
    const [, operandStr, operator, magnitudeStr] = match!;
    const operand = Number(operandStr);
    const magnitude = Number(magnitudeStr);
    const answer = operator === "+" ? operand + magnitude : operand - magnitude;
    await user.type(answerInput, String(answer));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText("Correct!")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    expect(readMasterySignals("alex")).toHaveLength(1);
    expect(readMasterySignals("alex")[0]?.correct).toBe(true);
    expect(readMasterySignals("alex")[0]?.competencyId).toBe("math.place-value.powers-of-ten");
  });

  it("shows the topic name and grade alongside every question in a single-topic session (019-per-topic-grade-progression User Story 5)", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "addition", grade: 3 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={0}
      />,
    );

    for (let i = 0; i < 10; i++) {
      expect(screen.getByText("Addition · Grade 3")).toBeInTheDocument();
      await user.type(screen.getByLabelText("answer"), "0");
      await user.click(screen.getByRole("button", { name: "Submit" }));
      if (i < 9) {
        await waitFor(() => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument());
      }
    }
  });

  it("shows each question's own topic and grade in a mixed session, changing as topics interleave (spec.md SC-006)", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[
          { exerciseKey: "addition", grade: 3 },
          { exerciseKey: "subtraction", grade: 1 },
        ]}
        onComplete={vi.fn()}
        feedbackDelayMs={0}
      />,
    );

    const seenIndicators = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const equationText = screen.getByText(/=/).textContent ?? "";
      const isAddition = equationText.includes("+");
      const expectedIndicator = isAddition ? "Addition · Grade 3" : "Subtraction · Grade 1";
      expect(screen.getByText(expectedIndicator)).toBeInTheDocument();
      seenIndicators.add(expectedIndicator);

      const digits = equationText.match(/\d+/g)!.map(Number);
      const answer = isAddition ? digits[0]! + digits[1]! : digits[0]! - digits[1]!;
      await user.type(screen.getByLabelText("answer"), String(answer));
      await user.click(screen.getByRole("button", { name: "Submit" }));
      if (i < 9) {
        await waitFor(() => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument());
      }
    }

    // A 10-question session mixing two topics is overwhelmingly likely to include both at least
    // once; asserting both were seen catches a bug where the indicator got stuck on one topic.
    expect(seenIndicators).toEqual(new Set(["Addition · Grade 3", "Subtraction · Grade 1"]));
  });

  it("shows 'P' (not 'Grade P') for a single-level baseline topic's indicator", () => {
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "baseline-shape-recognition", grade: "P" }]}
        onComplete={vi.fn()}
        feedbackDelayMs={0}
      />,
    );
    expect(screen.getByText("Shape Recognition · P")).toBeInTheDocument();
  });

  it("disables submit button for equation questions when answer is empty", () => {
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "addition", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={0}
      />,
    );

    const submitButton = screen.getByRole("button", { name: "Submit" });
    expect(submitButton).toBeDisabled();
  });

  it("enables submit button for equation questions when answer is provided", async () => {
    const user = userEvent.setup();
    render(
      <PracticeSession
        childId="alex"
        selections={[{ exerciseKey: "addition", grade: 1 }]}
        onComplete={vi.fn()}
        feedbackDelayMs={0}
      />,
    );

    const submitButton = screen.getByRole("button", { name: "Submit" });
    const answerInput = screen.getByLabelText("answer");

    expect(submitButton).toBeDisabled();

    await user.type(answerInput, "5");
    expect(submitButton).not.toBeDisabled();

    await user.clear(answerInput);
    expect(submitButton).toBeDisabled();
  });
});
