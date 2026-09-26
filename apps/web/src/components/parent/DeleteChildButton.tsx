import { useState } from "react";

import { useProfiles } from "../../hooks/useProfiles.js";
import { useTranslation } from "../../i18n/useTranslation.js";

export interface DeleteChildButtonProps {
  childId: string;
}

/**
 * Deletes the active child and all their progress (043-delete-child-profile). Never deletes on the
 * first click — opens a confirmation dialog naming the child, same dialog shape as
 * ImportConflictDialog.
 */
export function DeleteChildButton({ childId }: DeleteChildButtonProps) {
  const { t } = useTranslation();
  const { children, deleteProfile } = useProfiles();
  const [confirming, setConfirming] = useState(false);
  const alias = children.find((c) => c.id === childId)?.alias ?? "";

  return (
    <>
      <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
        {t("deleteChildButton.label")}
      </button>
      {confirming && (
        <div role="dialog" aria-label={t("deleteChildButton.dialogAriaLabel")}>
          <p>{t("deleteChildButton.confirmMessage", { alias })}</p>
          <button type="button" className="btn btn-danger" onClick={() => void deleteProfile(childId)}>
            {t("deleteChildButton.confirm")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
            {t("deleteChildButton.cancel")}
          </button>
        </div>
      )}
    </>
  );
}
