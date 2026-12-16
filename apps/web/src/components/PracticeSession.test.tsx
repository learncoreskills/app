import { getRecentAnswers } from "@learncoreskills/progress-store";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { act, configure, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getExerciseByKey } from "../domain/session/exerciseRegistry.js";
import { addSignal } from "../storage/progressCache.js";
import { PracticeSession, type PracticeSessionProps } from "./PracticeSession.js";

// Feedback is asserted while it is on screen, then awaited away: on a slow machine a 50 ms hold ends before the
// assertion runs. Hold it long enough, and give waitFor room beyond the hold.
const HOLD_MS = 600;
configure({ asyncUtilTimeout: 4000 });

// submitAnswer persists via progress-store's recordAnswer fire-and-forget (FR-015) — tests await
// one microtask turn (after any `waitFor`) so the write lands before asserting against it.
function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function subjectIdFor(exerciseKey: string): string {
  return getExerciseByKey(exerciseKey).competency.subjectId;
}

function makeAdditionSignal(overrides: Partial<MasterySignal> = {}): MasterySignal {
  return {
    competencyId: getExerciseByKey("addition").competency.id,
    grade: 1,
    correct: true,
    timeMs: 1000,
    timestamp: Date.now(),
    questionId: "seed-q1",
    correctAnswer: 7,
    submittedAnswer: 7,
    ...overrides,
  };
}

/** `PracticeSession` calls `useTranslation()` (needs router `:lang` context) — renders under
 *  `/:lang/*` like the real app, defaulting to English unless a test asks for French. */
function renderSession(props: PracticeSessionProps, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/subjects/mathematics`]}>
      <Routes>
        <Route path="/:lang/*" element={<PracticeSession {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("PracticeSession", () => {
  it("starts on question 1 with no visible timer element", () => {
    renderSession({
      childId: "alex",
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });
    expect(screen.getByText("Question 1 of 10")).toBeInTheDocument();
    expect(screen.queryByText(/timer/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });

  it("shows no score when no attempts have been recorded yet (048-syllabus-progress-score US3)", () => {
    renderSession({
      childId: "practice-no-score-child",
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(screen.queryByText("Not yet")).not.toBeInTheDocument();
  });

  it("shows the current competency's status+score once 20+ attempts are recorded (048-syllabus-progress-score US3)", () => {
    const childId = "practice-score-fixture-child";
    for (let i = 0; i < 20; i++) {
      addSignal(childId, makeAdditionSignal({ questionId: `seed-q${i}`, correct: i < 15 }));
    }
    renderSession({
      childId,
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.getByText(/15\/20/)).toBeInTheDocument();
  });

  it("updates the displayed score after one more answer is submitted (048-syllabus-progress-score US3)", async () => {
    const user = userEvent.setup();
    const childId = "practice-score-update-child";
    for (let i = 0; i < 20; i++) {
      addSignal(childId, makeAdditionSignal({ questionId: `seed-q${i}`, correct: true }));
    }
    renderSession({
      childId,
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

    expect(screen.getByText(/Passed/)).toBeInTheDocument();
    expect(screen.getByText(/20\/20/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("answer"), "-99999");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    // Same fast-pass-window shift as usePracticeSession.test.tsx's equivalent case: one wrong
    // answer drops the oldest correct signal from the 20-wide window, so correct falls to 19/20
    // while remaining "passed" (95% is still >= the 80% threshold).
    await waitFor(() => expect(screen.getByText(/19\/20/)).toBeInTheDocument());
    expect(screen.getByText(/Passed/)).toBeInTheDocument();
  });

  it("shows correct feedback and advances after a correct answer", async () => {
    const user = userEvent.setup();
    const childId = "practice-correct-child";
    renderSession({
      childId,
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

    const answerInput = screen.getByLabelText("answer");
    const question = screen.getByText(/\+.*=/).textContent ?? "";
    const digits = question.match(/\d+/g)!.map(Number);
    const sum = digits[0]! + digits[1]!;
    await user.type(answerInput, String(sum));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText("Correct!")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor("addition"));
    expect(answers).toHaveLength(1);
    expect(answers[0]?.correct).toBe(true);
  });

  it("reveals the correct answer and advances after a wrong answer", async () => {
    const user = userEvent.setup();
    const childId = "practice-wrong-child";
    renderSession({
      childId,
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

    const answerInput = screen.getByLabelText("answer");
    await user.type(answerInput, "-99999");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText(/Not quite/)).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor("addition"));
    expect(answers[0]?.correct).toBe(false);
  });

  it("calls onComplete exactly once after all 10 questions are answered", async () => {
    const onComplete = vi.fn();
    const user = userEvent.setup();
    const childId = "practice-complete-child";
    renderSession({
      childId,
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: onComplete,
      feedbackDelayMs: 0,
    });

    for (let i = 0; i < 10; i++) {
      const answerInput = screen.getByLabelText("answer");
      await user.type(answerInput, "0");
      await user.click(screen.getByRole("button", { name: "Submit" }));
      if (i < 9) {
        await waitFor(() => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument());
      }
    }

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    await flushMicrotasks();
    expect(await getRecentAnswers(childId, subjectIdFor("addition"))).toHaveLength(10);
    // 060 US2: completion hands the caller how many answers were right (display only).
    const summary = onComplete.mock.calls[0]?.[0] as { correct: number; total: number };
    const stored = await getRecentAnswers(childId, subjectIdFor("addition"));
    expect(summary).toEqual({ correct: stored.filter((answer) => answer.correct).length, total: 10 });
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
      const childId = `practice-${exerciseKey}-child`;
      renderSession({
      childId,
      selections: [{ exerciseKey, grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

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
      await flushMicrotasks();
      const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
      expect(answers[0]?.competencyId).toBe(competencyId);
      expect(answers[0]?.correct).toBe(true);
    },
  );

  it("mixes operations in one session, recording each answered question under its own competencyId", async () => {
    const user = userEvent.setup();
    const childId = "practice-mixed-child";
    renderSession({
      childId,
      selections: [
        { exerciseKey: "addition", grade: 1 },
        { exerciseKey: "subtraction", grade: 1 },
      ],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });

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

    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor("addition"));
    expect(answers).toHaveLength(10);
    const seenCompetencyIds = new Set<string>();
    for (const answer of answers) {
      expect(answer.correct).toBe(true);
      seenCompetencyIds.add(answer.competencyId);
    }
    expect(seenCompetencyIds).toEqual(
      new Set(["math.addition.mental", "math.subtraction.mental"]),
    );
  });

  it("supports a baseline 'equation'-kind question end to end (concrete-addition-subtraction)", async () => {
    const user = userEvent.setup();
    const childId = "practice-baseline-equation-child";
    const exerciseKey = "baseline-concrete-addition-subtraction";
    renderSession({
      childId,
      selections: [{ exerciseKey, grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

    // Drawn as a counters scene (049-activity-engine); its accessible name is the equation text.
    const equationText = screen.getByRole("img", { name: / [+-] / }).getAttribute("aria-label") ?? "";
    const operator = equationText.includes(" + ") ? "+" : "-";
    const [leftPart, rightPart] = equationText.split(` ${operator} `);
    const leftCount = Array.from(leftPart!).length;
    const rightCount = Array.from(rightPart!).length;
    const answer = operator === "+" ? leftCount + rightCount : leftCount - rightCount;

    await user.type(screen.getByLabelText("answer"), String(answer));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText("Correct!")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers[0]?.competencyId).toBe("math.addition.baseline-concrete");
    expect(answers[0]?.correct).toBe(true);
  });

  it("supports answering by tapping an object in a pick-group scene end to end (which-has-more, 049)", async () => {
    const user = userEvent.setup();
    const childId = "practice-pick-group-child";
    const exerciseKey = "preschool-which-has-more";
    const { container } = renderSession({
      childId,
      selections: [{ exerciseKey, grade: "P" }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

    const field = screen.getByRole("group", { name: /^Which has (MORE|FEWER)\?$/ });
    const wantsMore = (field.getAttribute("aria-label") ?? "").includes("MORE");
    const items = Array.from(container.querySelectorAll<HTMLElement>(".pick-item"));
    const counts = new Map<string, number>();
    for (const item of items) counts.set(item.textContent!, (counts.get(item.textContent!) ?? 0) + 1);
    const [[emojiA, countA], [emojiB, countB]] = [...counts.entries()] as [[string, number], [string, number]];
    const target = (countA > countB) === wantsMore ? emojiA : emojiB;

    // No plain option buttons: the scene is the answer surface.
    expect(container.querySelector(".choice-options")).toBeNull();
    await user.click(items.find((item) => item.textContent === target)!);

    expect(screen.getByText("Correct!")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers[0]?.correct).toBe(true);
  });

  it("supports answering by tapping a lily-pad lane in a count-path scene end to end (count-in-order, 049)", async () => {
    const user = userEvent.setup();
    const childId = "practice-count-path-child";
    const exerciseKey = "preschool-count-in-order-5";
    renderSession({
      childId,
      selections: [{ exerciseKey, grade: "P" }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

    const n = Number(/Count to (\d+)\./.exec(screen.getByRole("group").getAttribute("aria-label")!)![1]);
    const right = Array.from({ length: n }, (_, i) => String(i + 1)).join(", ");
    await user.click(screen.getByRole("button", { name: right }));

    expect(await screen.findByText("Correct!")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Question 2 of 10")).toBeInTheDocument());
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers[0]?.correct).toBe(true);
  });

  it("supports a baseline 'choice'-kind question end to end (shape-recognition), never revealing a raw option id", async () => {
    const user = userEvent.setup();
    const childId = "practice-baseline-choice-child";
    const exerciseKey = "baseline-shape-recognition";
    renderSession({
      childId,
      selections: [{ exerciseKey, grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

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
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers[0]?.competencyId).toBe("math.geometry.baseline-shapes");
  });

  it("supports a number-sense 'equation'-kind question end to end (counting-range), whichever of its randomly-drawn question kinds appears first", async () => {
    // number-sense-counting-range mixes three question kinds (next/previous -> "equation",
    // compare -> "choice") within one session, and PracticeSession seeds its session from
    // Date.now() rather than a fixed test seed, so which kind lands first is not controllable
    // here — branch on whichever presentation actually renders (mirrors how the existing
    // 'choice'-kind test below doesn't know the correct answer in advance either).
    const user = userEvent.setup();
    const childId = "practice-number-sense-equation-child";
    const exerciseKey = "number-sense-counting-range";
    renderSession({
      childId,
      selections: [{ exerciseKey, grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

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
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers[0]?.competencyId).toBe("math.number-sense.counting-range");
  });

  it("supports a number-sense 'choice'-kind question end to end (odd-even), never revealing a raw option id", async () => {
    const user = userEvent.setup();
    const childId = "practice-number-sense-choice-child";
    const exerciseKey = "number-sense-odd-even";
    renderSession({
      childId,
      selections: [{ exerciseKey, grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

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
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers[0]?.competencyId).toBe("math.number-sense.odd-even");
  });

  it("supports a place-value 'choice'-kind question end to end (rounding), never revealing a raw option id", async () => {
    const user = userEvent.setup();
    const childId = "practice-place-value-choice-child";
    const exerciseKey = "place-value-rounding";
    renderSession({
      childId,
      selections: [{ exerciseKey, grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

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
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers[0]?.competencyId).toBe("math.place-value.rounding");
  });

  it("supports a place-value 'equation'-kind question end to end (powers-of-ten)", async () => {
    const user = userEvent.setup();
    const childId = "practice-place-value-equation-child";
    const exerciseKey = "place-value-powers-of-ten";
    renderSession({
      childId,
      selections: [{ exerciseKey, grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: HOLD_MS,
    });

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
    await flushMicrotasks();
    const answers = await getRecentAnswers(childId, subjectIdFor(exerciseKey));
    expect(answers).toHaveLength(1);
    expect(answers[0]?.correct).toBe(true);
    expect(answers[0]?.competencyId).toBe("math.place-value.powers-of-ten");
  });

  it("shows the topic name and grade alongside every question in a single-topic session (019-per-topic-grade-progression User Story 5)", async () => {
    const user = userEvent.setup();
    renderSession({
      childId: "alex",
      selections: [{ exerciseKey: "addition", grade: 3 }],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });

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
    renderSession({
      childId: "alex",
      selections: [
        { exerciseKey: "addition", grade: 3 },
        { exerciseKey: "subtraction", grade: 1 },
      ],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });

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
    renderSession({
      childId: "alex",
      selections: [{ exerciseKey: "baseline-shape-recognition", grade: "P" }],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });
    expect(screen.getByText("Shape Recognition · P")).toBeInTheDocument();
  });

  it("disables submit button for equation questions when answer is empty", () => {
    renderSession({
      childId: "alex",
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });

    const submitButton = screen.getByRole("button", { name: "Submit" });
    expect(submitButton).toBeDisabled();
  });

  it("enables submit button for equation questions when answer is provided", async () => {
    const user = userEvent.setup();
    renderSession({
      childId: "alex",
      selections: [{ exerciseKey: "addition", grade: 1 }],
      onComplete: vi.fn(),
      feedbackDelayMs: 0,
    });

    const submitButton = screen.getByRole("button", { name: "Submit" });
    const answerInput = screen.getByLabelText("answer");

    expect(submitButton).toBeDisabled();

    await user.type(answerInput, "5");
    expect(submitButton).not.toBeDisabled();

    await user.clear(answerInput);
    expect(submitButton).toBeDisabled();
  });

  describe("French localization (028-french-localization)", () => {
    it("renders every piece of chrome text in French: progress, seconds-remaining aria-label, grade indicator, submit, answer aria-label, and feedback", async () => {
      const user = userEvent.setup();
      renderSession(
        {
          childId: "alex",
          selections: [{ exerciseKey: "addition", grade: 3 }],
          onComplete: vi.fn(),
          feedbackDelayMs: HOLD_MS,
        },
        "fr",
      );

      expect(screen.getByText("Question 1 sur 10")).toBeInTheDocument();
      expect(screen.getByLabelText(/secondes restantes/)).toBeInTheDocument();
      expect(screen.getByText(/· Niveau 3/)).toBeInTheDocument();
      expect(screen.getByLabelText("réponse")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Valider" })).toBeInTheDocument();

      const answerInput = screen.getByLabelText("réponse");
      const question = screen.getByText(/\+.*=/).textContent ?? "";
      const digits = question.match(/\d+/g)!.map(Number);
      const sum = digits[0]! + digits[1]!;
      await user.type(answerInput, String(sum));
      await user.click(screen.getByRole("button", { name: "Valider" }));

      expect(screen.getByText("Correct !")).toBeInTheDocument();
      await waitFor(() => expect(screen.getByText("Question 2 sur 10")).toBeInTheDocument());
    });

    it("renders the incorrect-answer feedback as a full French sentence, not a spliced fragment (FR-004)", async () => {
      const user = userEvent.setup();
      renderSession(
        {
          childId: "alex",
          selections: [{ exerciseKey: "addition", grade: 1 }],
          onComplete: vi.fn(),
          feedbackDelayMs: HOLD_MS,
        },
        "fr",
      );

      await user.type(screen.getByLabelText("réponse"), "-99999");
      await user.click(screen.getByRole("button", { name: "Valider" }));

      expect(screen.getByText(/Pas tout à fait — la réponse était/)).toBeInTheDocument();
      // Let the pending feedbackDelayMs timer resolve before the test/component unmounts, same as
      // every other feedbackDelayMs-using test in this file — otherwise its setTimeout callback
      // can fire after teardown (usePracticeSession.ts's post-submit timer has no unmount cleanup).
      await waitFor(() => expect(screen.getByText("Question 2 sur 10")).toBeInTheDocument());
    });

    it('shows "Maternelle" (not "Grade P") for a single-level baseline topic\'s indicator in French', () => {
      renderSession(
        {
          childId: "alex",
          selections: [{ exerciseKey: "baseline-shape-recognition", grade: "P" }],
          onComplete: vi.fn(),
          feedbackDelayMs: 0,
        },
        "fr",
      );
      expect(screen.getByText(/· Maternelle/)).toBeInTheDocument();
    });

    it('renders the choice-kind "options de réponse" group aria-label in French', () => {
      renderSession(
        {
          childId: "alex",
          selections: [{ exerciseKey: "baseline-shape-recognition", grade: "P" }],
          onComplete: vi.fn(),
          feedbackDelayMs: 0,
        },
        "fr",
      );
      expect(screen.getByRole("group", { name: "options de réponse" })).toBeInTheDocument();
    });
  });

  describe("English/French round trip (028-french-localization, US2 FR-002/FR-007)", () => {
    it("re-rendering the same instance with :lang switched to 'en' after French shows every string in English again, with no leftover French text", () => {
      const props: PracticeSessionProps = {
        childId: "alex",
        selections: [{ exerciseKey: "addition", grade: 1 }],
        onComplete: vi.fn(),
        feedbackDelayMs: 0,
      };

      // MemoryRouter only honors `initialEntries` on mount, so switching `:lang` for the SAME
      // mounted PracticeSession instance needs an in-place navigate() call (exactly how a real
      // language switch works — LanguageFlagControl navigates, it doesn't remount the router)
      // rather than rerendering with a new MemoryRouter instance.
      let navigateTo: (path: string) => void = () => {
        throw new Error("navigate() called before router mounted");
      };
      function NavigateCapture() {
        navigateTo = useNavigate();
        return null;
      }

      render(
        <MemoryRouter initialEntries={["/fr/subjects/mathematics"]}>
          <NavigateCapture />
          <Routes>
            <Route path="/:lang/*" element={<PracticeSession {...props} />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText("Question 1 sur 10")).toBeInTheDocument();
      expect(screen.getByLabelText("réponse")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Valider" })).toBeInTheDocument();

      act(() => {
        navigateTo("/en/subjects/mathematics");
      });

      expect(screen.getByText("Question 1 of 10")).toBeInTheDocument();
      expect(screen.getByLabelText("answer")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
      expect(screen.queryByText("Question 1 sur 10")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("réponse")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Valider" })).not.toBeInTheDocument();
    });
  });
});
