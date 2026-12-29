import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CountPathScene as CountPathData } from "@learncoreskills/plugin-engine";

import { strings } from "@web-i18n/strings.js";
import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { keypadFlaw } from "../src/scenes/CountPathScene.js";
import { speak } from "../src/speech.js";
import { SceneView } from "../src/SceneView.js";

const stones = (numbers: number[], tap: NonNullable<CountPathData["tap"]>, extra: Partial<CountPathData> = {}): CountPathData => ({
  type: "count-path",
  paths: [{ optionId: "p", numbers }],
  tap,
  ...extra,
});

function renderScene(scene: CountPathData, onReady = vi.fn()) {
  const utils = render(<SceneView scene={scene} label="Count" outcome="pending" reducedMotion onReady={onReady} />);
  return { ...utils, onReady };
}

afterEach(() => vi.unstubAllGlobals());

describe("count-path F2 extensions", () => {
  it("has a word for every number 0-100 in en and fr", () => {
    const keys = Array.from({ length: 101 }, (_, n) => `numberWord.${n.toString()}`);
    const gaps = keyParityGaps(keys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
    expect(strings.en["numberWord.21"]).toBe("twenty-one");
    expect(strings.fr["numberWord.21"]).toBe("vingt et un");
    expect(strings.fr["numberWord.71"]).toBe("soixante et onze");
    expect(strings.fr["numberWord.80"]).toBe("quatre-vingts");
    expect(keysWithPrefix("scene.count-path.").length).toBeGreaterThanOrEqual(7);
    expect(keyParityGaps(keysWithPrefix("scene.count-path.")).fr).toEqual([]);
  });

  it("speaks the number word on each tap through the shared speak path", async () => {
    const speakFn = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak: speakFn, cancel });
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} lang = "" });
    const user = userEvent.setup();
    renderScene(stones([5, 6, 7], { tags: "numbers", speak: true }));
    await user.click(screen.getByRole("button", { name: "Stone 5" }));
    expect(speakFn).toHaveBeenCalledOnce();
    expect(speakFn.mock.calls[0]![0]).toMatchObject({ text: "five", lang: "en-US" });
  });

  it("does nothing (and does not throw) when speech is unavailable", () => {
    expect(() => speak("five", "en")).not.toThrow();
  });

  it("blanks gap numerals until they are tapped, in order, from the keyboard too", async () => {
    const user = userEvent.setup();
    const { container, onReady } = renderScene(stones([1, 2, 3], { tags: "numbers", gaps: [1] }));
    const nums = () => Array.from(container.querySelectorAll(".cp-stone:not(.cp-stone--ask) .cp-num")).map((n) => n.textContent);
    expect(nums()).toEqual(["1", "", "3"]);
    screen.getByRole("button", { name: "Stone 1" }).focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "Stone, number hidden" }));
    expect(nums()).toEqual(["1", "2", "3"]);
    await user.click(screen.getByRole("button", { name: "Stone 3" }));
    expect(onReady).toHaveBeenCalled();
  });

  it("counts down on the launch pad with a keypad, hinting kindly on a wrong key", async () => {
    const user = userEvent.setup();
    const { onReady, container } = renderScene(
      stones([3, 2, 1, 0], { tags: "none", direction: "down", keypad: { max: 5 } }, { theme: "launch" }),
    );
    expect(container.querySelector(".cp-tap--launch")).not.toBeNull();
    const key = (n: number) => screen.getByRole("button", { name: `Number ${n.toString()}` });
    expect(key(0).className).toContain("sk-target");
    await user.click(key(2));
    expect(container.querySelector(".cp-caption")).toHaveTextContent("You jumped over a number");
    await user.click(key(4));
    expect(container.querySelector(".cp-caption")).toHaveTextContent("other way");
    for (const n of [3, 2]) await user.click(key(n));
    await user.click(key(2));
    expect(container.querySelector(".cp-caption")).toHaveTextContent("already");
    await user.click(key(1));
    expect(onReady).not.toHaveBeenCalled();
    await user.click(key(0));
    expect(onReady).toHaveBeenCalledOnce();
    expect(container.querySelector(".cp-tap--launched")).not.toBeNull();
    expect(container.textContent).toContain("Lift off!");
  });

  it("names the kind of wrong number", () => {
    expect(keypadFlaw(5, 4, 5, false)).toBe("scene.count-path.hint.repeat");
    expect(keypadFlaw(2, 4, 3, false)).toBe("scene.count-path.hint.wrongWay");
    expect(keypadFlaw(6, 4, 3, false)).toBe("scene.count-path.hint.skip");
    expect(keypadFlaw(5, 3, 4, true)).toBe("scene.count-path.hint.wrongWay");
    expect(keypadFlaw(1, 3, 4, true)).toBe("scene.count-path.hint.skip");
  });
});
