import type { ReactNode } from "react";

import { useDragTap } from "./useDragTap.js";

export interface SlotProps {
  id: string;
  /** Accessible name, already translated (e.g. "Slot 2, empty"). */
  label: string;
  onActivate: () => void;
  disabled?: boolean;
  /** Pre-filled by the puzzle: not interactive. */
  fixed?: boolean;
  children?: ReactNode;
}

/** A target that holds at most one item; tap/Enter/Space to place or clear, or drop onto it. */
export function Slot({ id, label, onActivate, disabled = false, fixed = false, children }: SlotProps) {
  const props = useDragTap({ onActivate, disabled: disabled || fixed });
  return (
    <div
      {...props}
      className={`sk-target sk-slot${children ? " sk-slot--filled" : ""}${fixed ? " sk-slot--fixed" : ""}`}
      aria-label={label}
      data-drop-id={id}
    >
      {children}
    </div>
  );
}
