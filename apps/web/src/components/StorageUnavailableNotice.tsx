import { useStorageAvailable } from "../hooks/useStorageAvailable.js";
import { useTranslation } from "../i18n/useTranslation.js";

/** Renders nothing while storage is available (the common case) — only surfaces once
 *  `useStorageAvailable` resolves `false` (FR-015, spec Edge Cases). */
export function StorageUnavailableNotice() {
  const available = useStorageAvailable();
  const { t } = useTranslation();

  if (available) return null;

  return <div className="storage-unavailable-notice">{t("storageUnavailable.notice")}</div>;
}
