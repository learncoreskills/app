import { Link } from "react-router-dom";

import "../../docs.css";
import { siteConfig, type SiteConfig } from "../../config/siteConfig.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { BuildInfo } from "../BuildInfo.js";
import { SeaReport } from "./SeaReport.js";
import { AdvancementReport } from "./AdvancementReport.js";
import { DeleteChildButton } from "./DeleteChildButton.js";
import { ExportChildButton } from "./ExportChildButton.js";
import { ImportChildButton } from "./ImportChildButton.js";
import { PracticeSignalsCard } from "./PracticeSignalsCard.js";

/**
 * The parent-facing area (/parent) — advancement report and data export/import for the active
 * child. Reuses docs.css's professional theme (010-docs-and-blog), not the child-facing playful
 * one. The advancement report and export require an active child profile; import does not — a
 * parent restoring a backup onto a brand-new device has zero profiles yet (spec User Story 2,
 * AS-2: "a device with zero or more existing child profiles"), so ImportChildButton must stay
 * reachable even in that state.
 *
 * 023-persistent-nav-menu: the "Parent Area"/back-to-app nav formerly rendered here is now
 * provided by the persistent AppNav (mounted in App.tsx), not duplicated here.
 */
export function ParentArea({ config = siteConfig }: { config?: SiteConfig }) {
  const { activeChildId, refresh } = useProfiles();
  const { t, lang } = useTranslation();

  return (
    <div className="docs-theme">
      <main className="docs-main">
        <div className="card">
          <h1>{t("parentArea.heading")}</h1>
          <p>{t("parentArea.intro")}</p>
          <p>
            <Link to={`/${lang}/parent/backup`}>{t("parentArea.backupLink")}</Link>
          </p>
          {config.communityEnabled && (
            <p>
              <Link to={`/${lang}/parent/community`}>{t("parentArea.communityLink")}</Link>
            </p>
          )}
          {config.donationUrl !== "" && (
            <p>
              <a href={config.donationUrl} target="_blank" rel="noopener noreferrer">
                {t("parentArea.support")}
              </a>
            </p>
          )}
        </div>
        {activeChildId === null ? (
          <div className="card">
            <p>
              {t("parentArea.noActiveChild")}{" "}
              <Link to={`/${lang}/`}>{t("parentArea.createProfileFirstLink")}</Link>
              {t("parentArea.importBelowSuffix")}
            </p>
            <ImportChildButton onImported={refresh} />
          </div>
        ) : (
          <section aria-label={t("parentArea.activeChildAriaLabel")}>
            <AdvancementReport childId={activeChildId} />
            <SeaReport childId={activeChildId} />
            <ExportChildButton childId={activeChildId} />
            <DeleteChildButton childId={activeChildId} />
            <ImportChildButton onImported={refresh} />
            <PracticeSignalsCard key={activeChildId} childId={activeChildId} />
          </section>
        )}
      </main>
      <BuildInfo />
    </div>
  );
}
