import { useRef, type KeyboardEvent, type PointerEvent } from "react";

/** Pointer travel (px) beyond which a press counts as a drag instead of a tap. */
export const DRAG_THRESHOLD_PX = 8;

export interface UseDragTapOptions {
  /** Tap, Enter or Space on the element. This is the primary, always-available way to act. */
  onActivate: () => void;
  /** Optional drag: called with the `data-drop-id` of the element the pointer was released over. */
  onDrop?: (dropId: string) => void;
  disabled?: boolean;
}

export interface DragTapProps {
  role: "button";
  tabIndex: number;
  "aria-disabled": boolean;
  onClick: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPointerDown: (e: PointerEvent) => void;
  onPointerUp: (e: PointerEvent) => void;
}

/**
 * Tap-or-drag with full keyboard parity (051 R6): a tap, Enter or Space all call `onActivate`; a
 * pointer drag released over a `[data-drop-id]` element calls `onDrop(id)` instead. Spread the result
 * on a >=48px element (class `sk-target`). A completed drag swallows the click that follows it.
 */
export function useDragTap({ onActivate, onDrop, disabled = false }: UseDragTapOptions): DragTapProps {
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  return {
    role: "button",
    tabIndex: disabled ? -1 : 0,
    "aria-disabled": disabled,
    onClick: () => {
      if (disabled) return;
      if (dragged.current) {
        dragged.current = false;
        return;
      }
      onActivate();
    },
    onKeyDown: (e) => {
      if (disabled) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onActivate();
      }
    },
    onPointerDown: (e) => {
      start.current = { x: e.clientX, y: e.clientY };
      dragged.current = false;
    },
    onPointerUp: (e) => {
      const from = start.current;
      start.current = null;
      if (disabled || !onDrop || !from) return;
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < DRAG_THRESHOLD_PX) return;
      dragged.current = true;
      const target = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-drop-id]");
      const id = target?.getAttribute("data-drop-id");
      if (id) onDrop(id);
    },
  };
}
