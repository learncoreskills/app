import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { enableSignals, loadSignals } from "../storage/practiceSignals.js";
import { MIN_ABANDON_MS, useItemSignals } from "./useItemSignals.js";

const item = (n: number) => ({ itemId: `add-2-${n}`, seed: n, level: "2", activityId: "add", competencyId: "math.add" });

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

function render(answered = false) {
  return renderHook((props: { n: number; answered: boolean }) => useItemSignals("c1", item(props.n), props.answered), {
    initialProps: { n: 1, answered },
  });
}

describe("useItemSignals", () => {
  it("does nothing while the parent has not turned the notes on", () => {
    const view = render();
    expect(view.result.current.enabled).toBe(false);
    act(() => view.result.current.mark());
    vi.advanceTimersByTime(MIN_ABANDON_MS);
    view.unmount();
    expect(loadSignals("c1")).toBeNull();
  });

  it("marks the question on screen as confusing, per question", () => {
    enableSignals("c1");
    const view = render();
    act(() => view.result.current.mark());
    expect(view.result.current.marked).toBe(true);
    expect(loadSignals("c1")!.confusing.map((i) => i.itemId)).toEqual(["add-2-1"]);
    view.rerender({ n: 2, answered: false });
    expect(view.result.current.marked).toBe(false);
  });

  it("notes an unanswered question as abandoned when the screen is left", () => {
    enableSignals("c1");
    const view = render();
    vi.advanceTimersByTime(MIN_ABANDON_MS);
    view.unmount();
    expect(loadSignals("c1")!.abandoned.map((i) => i.itemId)).toEqual(["add-2-1"]);
  });

  it("notes it on pagehide too, once", () => {
    enableSignals("c1");
    const view = render();
    vi.advanceTimersByTime(MIN_ABANDON_MS);
    window.dispatchEvent(new Event("pagehide"));
    view.unmount();
    expect(loadSignals("c1")!.abandoned).toHaveLength(1);
  });

  it("ignores an answered question and one left at once", () => {
    enableSignals("c1");
    const answered = render(true);
    vi.advanceTimersByTime(MIN_ABANDON_MS);
    answered.unmount();
    render().unmount();
    expect(loadSignals("c1")!.abandoned).toEqual([]);
  });

  it("times a new question from when it appeared", () => {
    enableSignals("c1");
    const view = render();
    vi.advanceTimersByTime(MIN_ABANDON_MS);
    view.rerender({ n: 2, answered: false });
    view.unmount();
    expect(loadSignals("c1")!.abandoned).toEqual([]);
  });
});
