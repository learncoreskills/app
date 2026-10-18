import type { ReactNode } from "react";

export interface TrayProps {
  /** Drop id for drag releases (see useDragTap). */
  id: string;
  /** Accessible name, already translated. */
  label: string;
  children?: ReactNode;
}

/** A group of items (pile, plate, bin...). Wraps French text and grows with its content. */
export function Tray({ id, label, children }: TrayProps) {
  return (
    <div className="sk-tray" role="group" aria-label={label} data-drop-id={id}>
      {children}
    </div>
  );
}
