import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ExerciseDefinition } from "../domain/session/exerciseRegistry.js";
import { persistSignal } from "../domain/session/practiceSession.js";
import { formatDuration, GameSession } from "./GameSession.js";

vi.mock("../domain/session/practiceSession.js", () => ({ persistSignal: vi.fn() }));

const COMP = "math.time.five-minutes-quarter-hour";
const exercise = {
  key: "chronia-station-clock-g2", label: "Station Master", icon: "🚂", pluginId: "chronia-station-clock-g2",
  competency: { id: COMP, subjectId: "math", targetGrade: 2 }, competencies: [{ id: COMP, subjectId: "math", targetGrade: 2 }],
  game: { src: "/subjects/mathematics/games/chronia-station-clock-g2/game.html", tier: 3, questionCount: 20, labels: { en: "Station Master", fr: "Chef de gare" } },
  createSession: () => { throw new Error("no"); }, createMasterySignal: () => { throw new Error("no"); },
} as unknown as ExerciseDefinition;

const item = (over: Record<string, unknown> = {}) => ({
  v: 1, type: "item", competencyId: COMP, correct: true, attempts: 1, hintsUsed: 0, questionId: "q1", correctAnswer: "4:35", submittedAnswer: "4:35", timeMs: 800, ...over,
});

/** Delivers a message as the game's iframe would send it. */
function fromGame(data: unknown) {
  const frame = document.querySelector("iframe")!;
  act(() => { window.dispatchEvent(new MessageEvent("message", { data, source: frame.contentWindow })); });
}

/** Waits for the game frame, then lets React attach the frame's `message` listener (a passive effect that can lag the DOM). */
async function frameListening() {
  await waitFor(() => expect(document.querySelector("iframe")).not.toBeNull());
  await act(async () => {});
}
beforeEach(() => vi.clearAllMocks());

describe("GameSession", () => {
  it("fetches the static page, then runs it in a sandboxed frame titled with the game", async () => {
    const loadHtml = vi.fn().mockResolvedValue("<html><head></head><body>game</body></html>");
    render(<GameSession childId="c1" exercise={exercise} grade={2} onComplete={vi.fn()} loadHtml={loadHtml} seed={5} />);
    expect(screen.getByText("Getting the game ready…")).toBeTruthy();
    const frame = await waitFor(() => { const f = document.querySelector("iframe"); expect(f).not.toBeNull(); return f!; });
    expect(loadHtml).toHaveBeenCalledWith("/subjects/mathematics/games/chronia-station-clock-g2/game.html");
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame.getAttribute("title")).toBe("Game: Station Master");
  });

  it("stores each item as a mastery signal for the child under the game's key", async () => {
    render(<GameSession childId="c1" exercise={exercise} grade={2} onComplete={vi.fn()} loadHtml={() => Promise.resolve("<html></html>")} />);
    await frameListening();
    fromGame(item());
    fromGame(item({ questionId: "q2", correct: false, attempts: 3, hintsUsed: 2 }));
    expect(persistSignal).toHaveBeenCalledTimes(2);
    expect(persistSignal).toHaveBeenNthCalledWith(1, "c1", "math", "chronia-station-clock-g2", expect.objectContaining({ competencyId: COMP, grade: 2, correct: true, questionId: "q1" }));
    expect(vi.mocked(persistSignal).mock.calls[1]![3]).toMatchObject({ correct: false, endReason: "wrong-answer" });
  });

  it("ignores items for a competency the exercise does not declare", async () => {
    render(<GameSession childId="c1" exercise={exercise} grade={2} onComplete={vi.fn()} loadHtml={() => Promise.resolve("<html></html>")} />);
    await frameListening();
    fromGame(item({ competencyId: "math.other" }));
    expect(persistSignal).not.toHaveBeenCalled();
  });

  it("shows score and time when the game finishes, and Continue hands the summary on", async () => {
    const onComplete = vi.fn();
    render(<GameSession childId="c1" exercise={exercise} grade={2} onComplete={onComplete} loadHtml={() => Promise.resolve("<html></html>")} />);
    await frameListening();
    for (let i = 0; i < 20; i++) fromGame(item({ questionId: `q${i}`, correct: i < 16, attempts: i === 0 ? 2 : 1, hintsUsed: i === 1 ? 1 : 0 }));
    fromGame({ v: 1, type: "result", score: 0.5, items: 4, correct: 2, total: 20, durationMs: 30000, final: false });
    expect(screen.queryByText("Continue")).toBeNull();
    fromGame({ v: 1, type: "result", score: 0.85, items: 20, correct: 15, total: 20, durationMs: 552000, final: true });
    expect(screen.getByText("Score 85% · Time 9:12")).toBeTruthy();
    fireEvent.click(screen.getByText("Continue"));
    expect(onComplete).toHaveBeenCalledWith({ correct: 15, total: 20, helped: true });
  });

  it("scores the round from what was reported, not from the total the game declares", async () => {
    const onComplete = vi.fn();
    render(<GameSession childId="c1" exercise={exercise} grade={2} onComplete={onComplete} loadHtml={() => Promise.resolve("<html></html>")} />);
    await frameListening();
    fromGame(item());
    fromGame({ v: 1, type: "result", score: 1, items: 20, correct: 20, total: 20, durationMs: 1000, final: true });
    fireEvent.click(screen.getByText("Continue"));
    expect(onComplete).toHaveBeenCalledWith({ correct: 1, total: 20, helped: false });
  });

  it("shows a retry when the page cannot be fetched, and loads it again on retry", async () => {
    const loadHtml = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue("<html></html>");
    render(<GameSession childId="c1" exercise={exercise} grade={2} onComplete={vi.fn()} loadHtml={loadHtml} />);
    await screen.findByRole("alert");
    fireEvent.click(screen.getByText("Try again"));
    await frameListening();
    expect(loadHtml).toHaveBeenCalledTimes(2);
  });

  it("falls back to the retry screen when the game reports a fatal error", async () => {
    render(<GameSession childId="c1" exercise={exercise} grade={2} onComplete={vi.fn()} loadHtml={() => Promise.resolve("<html></html>")} />);
    await frameListening();
    fromGame({ v: 1, type: "error", message: "boom" });
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("formats a duration as m:ss", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(29_400)).toBe("0:29");
    expect(formatDuration(552_000)).toBe("9:12");
    expect(formatDuration(-5)).toBe("0:00");
  });
});
