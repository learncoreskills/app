import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { blogPosts } from "../content/index.js";
import { siteConfig, type SiteConfig } from "../config/siteConfig.js";
import { adRouteKindForPath, type AdRouteKind } from "./adPolicy.js";
import { setConsentDefaults } from "./consent.js";

/** Adult-facing screens, the only ones that may be measured (FR-019). Home is left out on purpose:
 *  it is where a child picks who is playing. Activities and the syllabus/activity lists are child
 *  screens and never carry analytics. */
const ANALYTICS_KINDS: ReadonlySet<AdRouteKind> = new Set(["parent", "docs", "legal", "article", "news"]);

export function isAnalyticsRoute(pathname: string, newsIds: ReadonlySet<string> = new Set()): boolean {
  return ANALYTICS_KINDS.has(adRouteKindForPath(pathname, newsIds));
}

let gtmLoaded = false;

export function isAnalyticsLoaded(): boolean {
  return gtmLoaded;
}

/** Test-only. */
export function resetAnalyticsForTests(): void {
  gtmLoaded = false;
}

export function gtmScriptSrc(config: Pick<SiteConfig, "gtmId"> = siteConfig): string {
  return `https://www.googletagmanager.com/gtm.js?id=${config.gtmId}`;
}

/** Loads Google Tag Manager once, after the consent-mode defaults are set. Never when no GTM id is
 *  configured. */
export function loadAnalytics(config: SiteConfig = siteConfig): boolean {
  if (config.gtmId === "") return false;
  if (gtmLoaded) return true;
  setConsentDefaults();
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = gtmScriptSrc(config);
  document.head.appendChild(script);
  gtmLoaded = true;
  return true;
}

/** Mounted once in the app shell. GTM loads on the first adult-facing route. A loaded script cannot
 *  be unloaded, so leaving an adult-facing route for a child screen after it loaded is a full
 *  document load (the same rule as the ad script), which leaves the child screen without GTM.
 *  `hardLoad` is the full-document load (injectable for tests). */
export function useAnalytics(
  config: SiteConfig = siteConfig,
  hardLoad: (url: string) => void = (url) => window.location.assign(url),
): void {
  const { pathname } = useLocation();
  const previousWasAnalytics = useRef<boolean | undefined>(undefined);

  useEffect(() => {
    const newsIds = new Set(blogPosts.filter((p) => p.kind === "news").map((p) => p.id));
    const analyticsRoute = isAnalyticsRoute(pathname, newsIds);
    const before = previousWasAnalytics.current;
    previousWasAnalytics.current = analyticsRoute;
    if (analyticsRoute) {
      loadAnalytics(config);
    } else if (before === true && gtmLoaded) {
      hardLoad(window.location.href);
    }
  }, [pathname, config, hardLoad]);
}
