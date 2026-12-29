import type { ReactNode } from "react";

import { usePrepared } from "../../hooks/usePrepared.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { OwlSays } from "./SeaFrame.js";

/**
 * Shows an activity once its code is here. When the download fails, trying again reloads the page: the game may have
 * been published again since the page was opened, and then only a new page knows its address.
 */
export function Prepared({ keys, children }: { keys: readonly string[]; children: () => ReactNode }) {
  const { t } = useTranslation();
  const state = usePrepared(keys);
  if (state === "ready") return children();
  if (state === "failed") return <OwlSays say={t("sea.play.noDownload")} action={{ label: t("sea.play.tryAgain"), onClick: () => window.location.reload() }} />;
  return (
    <p className="sea-preparing" role="status">
      {t("sea.play.preparing")}
    </p>
  );
}
