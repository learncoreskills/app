import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { blogPosts } from "../content/blogStore.js";
import { siteConfig, type SiteConfig } from "../config/siteConfig.js";
import { adRouteKindForPath, type AdRouteKind } from "./adPolicy.js";
import { loadConsentManager, setConsentDefaults } from "./consent.js";

/** Adult-facing screens, the only ones that may be measured (FR-019). Home is measured only while
 *  no child is active (the landing view a parent or new visitor sees); once a child is playing it is
 *  a child screen. Activities and the syllabus/activity lists are child screens and never carry
 *  analytics. */
const ANALYTICS_KINDS: ReadonlySet<AdRouteKind> = new Set(["parent", "docs", "legal", "article", "news"]);

export function isAnalyticsRoute(
  pathname: string,
  newsIds: ReadonlySet<string> = new Set(),
  childActive = false,
): boolean {
  // The backup page handles a GitHub token and a passphrase: no third-party script there (090).
  if (/^\/(?:en\/|fr\/)?parent\/backup\/?$/.test(pathname)) return false;
  const kind = adRouteKindForPath(pathname, newsIds);
  return kind === "home" ? !childActive : ANALYTICS_KINDS.has(kind);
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

/** Loads Google Tag Manager once, after the consent-mode defaults are set, together with the consent
 *  message so visitors in the consent regions can agree or refuse. Never when no GTM id is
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
  loadConsentManager(config);
  return true;
}

/** Mounted once in the app shell. GTM loads on the first adult-facing route. A loaded script cannot
 *  be unloaded, so leaving an adult-facing route for a child screen after it loaded is a full
 *  document load (the same rule as the ad script), which leaves the child screen without GTM.
 *  `hardLoad` is the full-document load (injectable for tests). `childActive` is read at navigation
 *  time only: creating a child on the home screen does not reload the page, but the next navigation
 *  to a child screen does. */
export function useAnalytics(
  config: SiteConfig = siteConfig,
  hardLoad: (url: string) => void = (url) => window.location.assign(url),
  childActive = false,
): void {
  const { pathname } = useLocation();
  const childActiveRef = useRef(childActive);
  childActiveRef.current = childActive;
  const previousWasAnalytics = useRef<boolean | undefined>(undefined);

  useEffect(() => {
    const newsIds = new Set(blogPosts.filter((p) => p.kind === "news").map((p) => p.id));
    const analyticsRoute = isAnalyticsRoute(pathname, newsIds, childActiveRef.current);
    const before = previousWasAnalytics.current;
    previousWasAnalytics.current = analyticsRoute;
    if (analyticsRoute) {
      loadAnalytics(config);
    } else if (before === true && gtmLoaded) {
      hardLoad(window.location.href);
    }
  }, [pathname, config, hardLoad]);
}
