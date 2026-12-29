import type { ParsedChildExport } from "@learncoreskills/child-export";

import { useTranslation } from "../../i18n/useTranslation.js";
import { importAsNewProfile, importReplacingExisting } from "../../io/importChild.js";

export interface ImportConflictDialogProps {
  parsed: ParsedChildExport;
  onResolved: (childId: string) => void;
  onFailed?: () => void;
  onCancel: () => void;
}

/**
 * Shown only when an import's profile id matches an existing local profile (research.md
 * Decision 5). Requires the parent to explicitly choose how to proceed — never silently merges
 * or overwrites (FR-008).
 */
export function ImportConflictDialog({ parsed, onResolved, onFailed, onCancel }: ImportConflictDialogProps) {
  const { t } = useTranslation();
  return (
    <div role="dialog" aria-label={t("importConflictDialog.ariaLabel")}>
      <p>{t("importConflictDialog.conflictMessage", { alias: parsed.profile.alias })}</p>
      <button type="button" className="btn btn-teal" onClick={() => void importAsNewProfile(parsed).then(onResolved, () => onFailed?.())}>
        {t("importConflictDialog.importAsNew")}
      </button>
      <button type="button" className="btn btn-danger" onClick={() => void importReplacingExisting(parsed).then(onResolved, () => onFailed?.())}>
        {t("importConflictDialog.replaceExisting")}
      </button>
      <button type="button" className="btn btn-ghost" onClick={onCancel}>
        {t("importConflictDialog.cancel")}
      </button>
    </div>
  );
}
