import type { ReactNode } from "react";

export interface DoneButtonProps {
  onClick: () => void;
  /** Enabled only when the scene's answer string is meaningful. */
  disabled?: boolean;
  children: ReactNode;
}

/** The one primary action of a scene (>=56px, class `sk-done`); submits the encoded answer. */
export function DoneButton({ onClick, disabled = false, children }: DoneButtonProps) {
  return (
    <button type="button" className="sk-done" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}
