import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ListenScene as ListenData } from "@learncoreskills/plugin-engine";

import { isAnsweringScene, SceneView } from "../src/SceneView.js";

const scene: ListenData = {
  type: "listen",
  say: "le chat",
  lang: "fr",
  options: [
    { id: "cat", label: "chat", emoji: "🐱" },
    { id: "dog", label: "chien" },
  ],
};

/** A device with these voices. */
function device(...langs: string[]) {
  const speak = vi.fn();
  vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; constructor(public text: string) {} });
  vi.stubGlobal("speechSynthesis", { speak, cancel: vi.fn(), getVoices: () => langs.map((lang) => ({ lang })), addEventListener: vi.fn(), removeEventListener: vi.fn() });
  return speak;
}
afterEach(() => vi.unstubAllGlobals());

const show = (onAnswer = vi.fn()) => {
  render(<SceneView scene={scene} label="Listen" outcome="pending" reducedMotion onAnswer={onAnswer} />);
  return onAnswer;
};

describe("listening scene (099 US5)", () => {
  it("reads in the sea's language, can be heard again, and does not write the words", async () => {
    const speak = device("en-US", "fr-CA");
    show();
    expect(speak).toHaveBeenLastCalledWith(expect.objectContaining({ text: "le chat", lang: "fr-FR" }));
    expect(screen.queryByText("le chat")).toBeNull();
    speak.mockClear();
    await userEvent.click(screen.getByRole("button", { name: /scene\.replay|Hear it again/ }));
    expect(speak).toHaveBeenCalledOnce();
  });

  it("shows the words when the device has no voice for that language", () => {
    const speak = device("en-US");
    show();
    expect(screen.getByText("le chat")).toHaveAttribute("lang", "fr");
    expect(screen.queryByRole("button", { name: /scene\.replay|Hear it again/ })).toBeNull();
    expect(speak).not.toHaveBeenCalled();
  });

  it("submits the tapped option once", async () => {
    device();
    const onAnswer = show();
    await userEvent.click(screen.getByRole("button", { name: "chat" }));
    await userEvent.click(screen.getByRole("button", { name: "chien" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("cat");
    expect(isAnsweringScene(scene)).toBe(true);
  });
});
