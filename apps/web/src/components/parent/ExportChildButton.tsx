import { useTranslation } from "../../i18n/useTranslation.js";
import { exportChild } from "../../io/exportChild.js";

export interface ExportChildButtonProps {
  childId: string | null;
}

/** Downloads the active child as a ChildExportFileV1 (FR-004). Disabled with no active child. */
export function ExportChildButton({ childId }: ExportChildButtonProps) {
  const { t } = useTranslation();
  return (
    <button type="button" className="btn btn-teal" disabled={childId === null} onClick={() => childId !== null && void exportChild(childId)}>
      {t("exportChildButton.label")}
    </button>
  );
}
