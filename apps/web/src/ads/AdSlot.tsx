import { useEffect, useState } from "react";

import { siteConfig, type SiteConfig } from "../config/siteConfig.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { adSlotMode, type AdRouteKind } from "./adPolicy.js";
import { loadAdScript, pushAd } from "./adScript.js";
import { loadConsentManager } from "./consent.js";
import { readableWordCount } from "./readableWords.js";

export interface AdSlotProps {
  /** What kind of screen this is (see `adPolicy.ts`). */
  kind: AdRouteKind;
  /** The page's visible text (markdown or plain); an ad needs >= MIN_AD_CONTENT_WORDS of it. */
  visibleText: string;
  config?: SiteConfig;
  /** Development builds render a static placeholder and never contact Google. */
  dev?: boolean;
}

/**
 * The only place an ad can render (058-adsense-compliance, contracts/ad-eligibility.md section 3):
 * exactly one slot, placed after the content element, labelled, tagged for child-directed
 * treatment with Google's documented age-treatment attribute, no auto/anchor/overlay formats.
 * Renders nothing unless the policy says this screen, with this much text, may carry an ad.
 */
export function AdSlot({ kind, visibleText, config = siteConfig, dev = import.meta.env.DEV }: AdSlotProps) {
  const { t } = useTranslation();
  const mode = adSlotMode(kind, readableWordCount(visibleText), config);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (mode === "none" || dev) return;
    try {
      if (loadAdScript(() => setBlocked(true), config)) {
        loadConsentManager(config);
        pushAd();
      }
    } catch {
      setBlocked(true);
    }
  }, [mode, dev, config]);

  if (mode === "none" || blocked) return null;

  return (
    <aside className="card ad-card" aria-label={t("adCard.label")} data-ad-mode={mode}>
      <span className="ad-card-label">{t("adCard.label")}</span>
      {dev ? (
        <div className="ad-card-placeholder" title={t("adCard.devPlaceholder")}>
          <span className="ad-card-placeholder-size">200 × 200</span>
        </div>
      ) : (
        <ins
          className="adsbygoogle"
          style={{ display: "inline-block", width: 200, height: 200 }}
          data-ad-client={config.adClient}
          data-ad-slot={config.adSlot}
          data-tag-for-age-treatment="1"
        />
      )}
    </aside>
  );
}
