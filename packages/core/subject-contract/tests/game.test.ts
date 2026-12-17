import { describe, expect, it } from "vitest";

import type { GameItem } from "../src/game.js";
import { GAME_CSP, itemToMasterySignal, parseGameMessage, withGameCsp } from "../src/game.js";

const item = {
  v: 1, type: "item", competencyId: "math.time.five-minutes-quarter-hour", correct: true, attempts: 1,
  hintsUsed: 0, questionId: "q1", correctAnswer: "4:35", submittedAnswer: "4:35", timeMs: 4200,
};

describe("parseGameMessage", () => {
  it("accepts every valid message kind", () => {
    expect(parseGameMessage({ v: 1, type: "hello" })).toEqual({ v: 1, type: "hello" });
    expect(parseGameMessage({ v: 1, type: "ready" })).toEqual({ v: 1, type: "ready" });
    expect(parseGameMessage(item)).toMatchObject({ type: "item", questionId: "q1" });
    expect(parseGameMessage({ v: 1, type: "result", score: 0.8, items: 10, correct: 8, total: 20, durationMs: 90000, final: false })).toBeDefined();
    expect(parseGameMessage({ v: 1, type: "error", message: "x".repeat(900) })).toMatchObject({ type: "error" });
  });
  it.each([
    ["null", null], ["wrong version", { v: 2, type: "ready" }], ["unknown type", { v: 1, type: "navigate" }],
    ["string", "ready"], ["item without competency", { ...item, competencyId: "" }],
    ["item attempts 0", { ...item, attempts: 0 }], ["item negative hints", { ...item, hintsUsed: -1 }],
    ["item NaN time", { ...item, timeMs: NaN }], ["score above 1", { v: 1, type: "result", score: 1.5, items: 1, correct: 1, total: 1, durationMs: 0, final: true }],
    ["correct above items", { v: 1, type: "result", score: 1, items: 1, correct: 2, total: 1, durationMs: 0, final: true }],
    ["items above total", { v: 1, type: "result", score: 1, items: 3, correct: 3, total: 2, durationMs: 0, final: true }],
    ["result without final", { v: 1, type: "result", score: 1, items: 1, correct: 1, total: 1, durationMs: 0 }],
    ["error without message", { v: 1, type: "error" }],
  ])("rejects %s", (_n, data) => expect(parseGameMessage(data)).toBeUndefined());
  it("truncates an oversized error message", () => {
    const m = parseGameMessage({ v: 1, type: "error", message: "x".repeat(900) });
    expect(m && m.type === "error" && m.message.length).toBe(500);
  });
});

describe("itemToMasterySignal", () => {
  const base = item as unknown as GameItem;
  const ctx = { gameId: "chronia-station-clock-g2", grade: 3, now: 1000 };
  it("counts a first-try, hint-free correct as correct", () => {
    expect(itemToMasterySignal(base, ctx)).toMatchObject({ correct: true, endReason: "correct", activityKey: ctx.gameId, grade: 3 });
  });
  it("does not count a retry or a hint as a clean correct", () => {
    expect(itemToMasterySignal({ ...base, attempts: 2 }, ctx).correct).toBe(false);
    expect(itemToMasterySignal({ ...base, hintsUsed: 1 }, ctx).correct).toBe(false);
  });
  it("does not count a wrong item as correct", () => {
    expect(itemToMasterySignal({ ...base, correct: false }, ctx).endReason).toBe("wrong-answer");
  });
});

describe("withGameCsp", () => {
  it("injects the CSP first inside head", () => {
    expect(withGameCsp("<html><head><title>x</title></head></html>")).toContain(`<head><meta http-equiv="Content-Security-Policy" content="${GAME_CSP}">`);
  });
  it("prepends it when there is no head", () => {
    expect(withGameCsp("<p>hi</p>").startsWith("<meta http-equiv")).toBe(true);
  });
  it("blocks network and external loads", () => {
    expect(GAME_CSP).toContain("connect-src 'none'");
    expect(GAME_CSP).toContain("default-src 'none'");
    expect(GAME_CSP).not.toMatch(/https?:/);
  });
});
