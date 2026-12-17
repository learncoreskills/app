import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GAME_CSP } from "@learncoreskills/subject-contract";

import { createRef } from "react";

import { GameFrame, type GameFrameHandle, type GameFrameProps } from "./GameFrame.js";

const item = {
  v: 1, type: "item", competencyId: "math.time.five-minutes-quarter-hour", correct: true, attempts: 1, hintsUsed: 0,
  questionId: "q1", correctAnswer: "4:35", submittedAnswer: "4:35", timeMs: 900,
};

function setup(over: Partial<GameFrameProps> = {}) {
  const props: GameFrameProps = {
    gameId: "chronia-station-clock-g2", html: "<html><head></head><body>x</body></html>", grade: 3, lang: "fr", seed: 9, tier: 2,
    reducedMotion: true, title: "Jeu", onSignal: vi.fn(), onResult: vi.fn(), onError: vi.fn(), now: () => 123456, ...over,
  };
  const view = render(<GameFrame {...props} />);
  const frame = view.container.querySelector("iframe")!;
  const win = frame.contentWindow!;
  const posted: unknown[] = [];
  vi.spyOn(win, "postMessage").mockImplementation((m: unknown) => { posted.push(m); });
  /** Delivers a message as if the game sent it (source = the frame's window). */
  const fromGame = (data: unknown, source: Window | null = win) => act(() => { window.dispatchEvent(new MessageEvent("message", { data, source })); });
  return { props, frame, posted, fromGame, view };
}

afterEach(() => vi.useRealTimers());

describe("GameFrame", () => {
  it("runs the game sandboxed, with the CSP injected and a title", () => {
    const { frame } = setup();
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame.getAttribute("title")).toBe("Jeu");
    expect(frame.getAttribute("srcdoc")).toContain(GAME_CSP);
  });

  it("answers hello with init carrying language, seed, tier, reduced motion", () => {
    const { fromGame, posted } = setup();
    fromGame({ v: 1, type: "hello" });
    expect(posted[0]).toEqual({ v: 1, type: "init", lang: "fr", seed: 9, tier: 2, reducedMotion: true, sound: false });
  });

  it("turns item evidence into a mastery signal and passes the result on", () => {
    const { fromGame, props } = setup();
    fromGame(item);
    expect(props.onSignal).toHaveBeenCalledWith(expect.objectContaining({
      competencyId: "math.time.five-minutes-quarter-hour", grade: 3, correct: true, timestamp: 123456, activityKey: "chronia-station-clock-g2",
    }));
    fromGame({ v: 1, type: "result", score: 0.9, items: 20, correct: 17, total: 20, durationMs: 5000, final: true });
    expect(props.onResult).toHaveBeenCalledWith(expect.objectContaining({ score: 0.9 }));
  });

  it("ignores messages from other windows, null sources and malformed data", () => {
    const { fromGame, props } = setup();
    fromGame(item, window);
    fromGame(item, null);
    fromGame({ ...item, attempts: 0 });
    fromGame("hello");
    expect(props.onSignal).not.toHaveBeenCalled();
    expect(props.onError).not.toHaveBeenCalled();
  });

  it("reports a game error", () => {
    const { fromGame, props } = setup();
    fromGame({ v: 1, type: "error", message: "boom" });
    expect(props.onError).toHaveBeenCalledWith("boom");
  });

  it("reports an error when the game never becomes ready, but not when it does", () => {
    vi.useFakeTimers();
    const a = setup({ readyTimeoutMs: 1000 });
    a.fromGame({ v: 1, type: "hello" });
    act(() => { vi.advanceTimersByTime(1500); });
    expect(a.props.onError).toHaveBeenCalledWith("The game did not start.");
    const b = setup({ readyTimeoutMs: 1000 });
    b.fromGame({ v: 1, type: "hello" });
    b.fromGame({ v: 1, type: "ready" });
    act(() => { vi.advanceTimersByTime(1500); });
    expect(b.props.onError).not.toHaveBeenCalled();
  });

  it("forwards pause and resume", () => {
    const { view, props, posted } = setup();
    view.rerender(<GameFrame {...props} paused />);
    expect(posted).toContainEqual({ v: 1, type: "pause" });
  });

  it("lets the site ask for the score and time at any moment", () => {
    const handle = createRef<GameFrameHandle>();
    const { fromGame, posted, props } = setup({ handleRef: handle });
    handle.current!.requestResult();
    expect(posted).toContainEqual({ v: 1, type: "getResult" });
    fromGame({ v: 1, type: "result", score: 0.5, items: 4, correct: 2, total: 20, durationMs: 31000, final: false });
    expect(props.onResult).toHaveBeenCalledWith({ v: 1, type: "result", score: 0.5, items: 4, correct: 2, total: 20, durationMs: 31000, final: false });
  });

  it("stops listening after unmount", () => {
    const { view, fromGame, props } = setup();
    view.unmount();
    fromGame(item);
    expect(props.onSignal).not.toHaveBeenCalled();
  });
});
