import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DoneButton, Slot, Tray, pairingSteps, useAnnounce, useDragTap, useRevealStep } from "../src/scene-kit/index.js";

function Probe({
  onActivate,
  onDrop,
  disabled,
}: {
  onActivate: () => void;
  onDrop?: (id: string) => void;
  disabled?: boolean;
}) {
  const props = useDragTap({
    onActivate,
    ...(onDrop && { onDrop }),
    ...(disabled !== undefined && { disabled }),
  });
  return (
    <div {...props} className="sk-target" aria-label="item">
      item
    </div>
  );
}

afterEach(() => vi.useRealTimers());

describe("useDragTap", () => {
  it("tap, Enter and Space all activate (parity)", async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    render(<Probe onActivate={onActivate} />);
    const item = screen.getByRole("button", { name: "item" });
    await user.click(item);
    item.focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onActivate).toHaveBeenCalledTimes(3);
  });

  it("does nothing when disabled and is removed from the tab order", async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    render(<Probe onActivate={onActivate} disabled />);
    const item = screen.getByRole("button", { name: "item" });
    await user.click(item);
    fireEvent.keyDown(item, { key: "Enter" });
    expect(onActivate).not.toHaveBeenCalled();
    expect(item).toHaveAttribute("tabindex", "-1");
  });

  it("a drag released over a drop target drops instead of activating; a short move is a tap", () => {
    const onActivate = vi.fn();
    const onDrop = vi.fn();
    document.elementFromPoint = vi.fn(() => document.querySelector("[data-drop-id]"));
    render(
      <>
        <Probe onActivate={onActivate} onDrop={onDrop} />
        <Tray id="plate" label="plate" />
      </>,
    );
    const item = screen.getByRole("button", { name: "item" });
    fireEvent.pointerDown(item, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(item, { clientX: 100, clientY: 0 });
    fireEvent.click(item);
    expect(onDrop).toHaveBeenCalledExactlyOnceWith("plate");
    expect(onActivate).not.toHaveBeenCalled();
    fireEvent.pointerDown(item, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(item, { clientX: 2, clientY: 0 });
    fireEvent.click(item);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });
});

describe("kit components", () => {
  it("DoneButton is a real button that respects disabled", async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <DoneButton onClick={onClick} disabled>
        Done
      </DoneButton>,
    );
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
    rerender(<DoneButton onClick={onClick}>Done</DoneButton>);
    await userEvent.setup().click(screen.getByRole("button", { name: "Done" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Done" })).toHaveClass("sk-done");
  });

  it("Slot places via keyboard and fixed slots are inert", async () => {
    const onActivate = vi.fn();
    render(
      <>
        <Slot id="s1" label="slot 1" onActivate={onActivate} />
        <Slot id="s2" label="slot 2" fixed onActivate={onActivate}>
          x
        </Slot>
      </>,
    );
    screen.getByLabelText("slot 1").focus();
    await userEvent.setup().keyboard("{Enter}");
    fireEvent.click(screen.getByLabelText("slot 2"));
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("slot 2")).toHaveClass("sk-slot--filled", "sk-slot--fixed");
  });

  it("useAnnounce renders a polite live region with the latest message", () => {
    function A() {
      const { announce, region } = useAnnounce();
      return (
        <>
          <button type="button" onClick={() => announce("3 on the plate")}>
            go
          </button>
          {region}
        </>
      );
    }
    render(<A />);
    fireEvent.click(screen.getByText("go"));
    expect(screen.getByRole("status")).toHaveTextContent("3 on the plate");
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
  });
});

describe("reveal helpers", () => {
  it("reduced motion jumps to the end state at once", () => {
    const { result } = renderHook(() => useRevealStep(4, true, true));
    expect(result.current).toBe(4);
  });

  it("with motion it steps up over time and resets when inactive", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ active }) => useRevealStep(3, active, false, 100), {
      initialProps: { active: true },
    });
    expect(result.current).toBe(0);
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe(2);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe(3);
    rerender({ active: false });
    expect(result.current).toBe(0);
  });

  it("pairs up to the shorter side", () => {
    expect(pairingSteps(3, 5)).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
  });
});
