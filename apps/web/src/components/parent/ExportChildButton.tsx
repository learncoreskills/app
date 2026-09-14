import { exportChild } from "../../io/exportChild.js";

export interface ExportChildButtonProps {
  childId: string | null;
}

/** Downloads the active child as a ChildExportFileV1 (FR-004). Disabled with no active child. */
export function ExportChildButton({ childId }: ExportChildButtonProps) {
  return (
    <button type="button" disabled={childId === null} onClick={() => childId !== null && exportChild(childId)}>
      Export this child's data
    </button>
  );
}
