import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TenFrameScene } from "../src/scenes/TenFrameScene.js";

const scene = { type: "ten-frame", filled: 4, emoji: "🐞", hidden: 2 } as const;

function leaves(container: HTMLElement) {
  return Array.from(container.querySelectorAll(".scene-leaf"));
}

describe("TenFrameScene hidden counters", () => {
  it("covers every cell after the visible counters with a leaf while the question is open", () => {
    const { container } = render(<TenFrameScene scene={scene} outcome="pending" reducedMotion />);
    expect(leaves(container)).toHaveLength(6);
    expect(leaves(container).some((l) => l.classList.contains("scene-leaf--lifted"))).toBe(false);
    expect(container.querySelector(".scene-leaf")?.textContent).toBe("🍃");
  });

  it("lifts the leaves and shows the hidden counters once answered", () => {
    const { container } = render(<TenFrameScene scene={scene} outcome="correct" reducedMotion />);
    expect(leaves(container).every((l) => l.classList.contains("scene-leaf--lifted"))).toBe(true);
    expect(container.querySelectorAll(".scene-item")).toHaveLength(6);
  });

  it("draws no leaf for an ordinary ten-frame", () => {
    const { container } = render(<TenFrameScene scene={{ type: "ten-frame", filled: 4 }} outcome="pending" reducedMotion />);
    expect(leaves(container)).toHaveLength(0);
  });
});
