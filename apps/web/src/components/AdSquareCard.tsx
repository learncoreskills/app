import { useEffect } from "react";

import { useTranslation } from "../i18n/useTranslation.js";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const AD_CLIENT = "ca-pub-2503112416832365";
const AD_SLOT = "9683901947";
const AD_SCRIPT_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CLIENT}`;

/** AdSense policy: no ads on screens without substantial publisher content. An ad may only render
 *  beneath a long-form article (blog post) with at least this many words of real text. */
export const MIN_AD_CONTENT_WORDS = 300;

export function hasAdEligibleContent(content: string): boolean {
  return content.split(/s+/).filter(Boolean).length >= MIN_AD_CONTENT_WORDS;
}

/** The adsbygoogle.js loader is injected only when an eligible article actually shows an ad, so it
 *  never loads (nor can Auto ads act) on hubs, activities, parent area, 404s or loading states. */
function loadAdScript(): void {
  if (document.querySelector(`script[src="${AD_SCRIPT_SRC}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = AD_SCRIPT_SRC;
  script.crossOrigin = "anonymous";
  document.head.appendChild(script);
}

/** Ad card shown only below a blog post with enough original text (see hasAdEligibleContent).
 *  Renders nothing when `content` is too short. Child-directed treatment is always requested.
 *  In local dev, `adsbygoogle.js` won't get real ad fill for an unapproved (localhost) domain
 *  anyway, and requesting real ads from a dev machine risks being flagged as invalid traffic —
 *  so `import.meta.env.DEV` swaps in a static mock of the same 200x200 footprint instead of
 *  calling into adsbygoogle at all. */
export function AdSquareCard({ content }: { content: string }) {
  const { t } = useTranslation();
  const eligible = hasAdEligibleContent(content);

  useEffect(() => {
    if (!eligible || import.meta.env.DEV) return;
    try {
      loadAdScript();
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script may be blocked (ad blockers, offline) — the card still renders, just empty.
    }
  }, [eligible]);

  if (!eligible) return null;

  return (
    <div className="card ad-card">
      <span className="ad-card-label">{t("adCard.label")}</span>
      {import.meta.env.DEV ? (
        <div className="ad-card-placeholder" title={t("adCard.devPlaceholder")}>
          <span className="ad-card-placeholder-size">200 × 200</span>
        </div>
      ) : (
        <ins
          className="adsbygoogle"
          style={{ display: "inline-block", width: 200, height: 200 }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={AD_SLOT}
          data-tag-for-child-directed-treatment="1"
        />
      )}
    </div>
  );
}
