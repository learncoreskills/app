import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { siteConfig, type SiteConfig } from "../config/siteConfig.js";

/** Adult-facing screens, the only ones that may be measured (FR-019). Home is measured only while
 *  no child is active (the landing view a parent or new visitor sees); once a child is playing it is
 *  a child screen. Activities and the syllabus/activity lists are child screens and never carry
 *  analytics. */
const ANALYTICS_SECTIONS: ReadonlySet<string> = new Set(["parent", "docs", "blog", "privacy", "about", "contact", "terms"]);

export function isAnalyticsRoute(pathname: string, childActive = false): boolean {
  // The backup page handles a GitHub token and a passphrase (090), the community page a player id (099): no
  // third-party script there.
  if (/^\/(?:en\/|fr\/)?parent\/(?:backup|community)\/?$/.test(pathname)) return false;
  const segments = pathname.split("/").filter((s) => s.length > 0);
  if (segments[0] === "en" || segments[0] === "fr") segments.shift();
  const first = segments[0];
  return first === undefined ? !childActive : ANALYTICS_SECTIONS.has(first);
}

export const BEACON_SRC = "https://static.cloudflareinsights.com/beacon.min.js";

let loaded = false;

/** Test-only. */
export function resetAnalyticsForTests(): void {
  loaded = false;
}

/** Loads Cloudflare Web Analytics once: no cookie, no identifier, no consent message needed. `spa: false` keeps it
 *  to the page that was loaded, so later in-app navigation is not reported. Never when no token is configured. */
export function loadAnalytics(config: SiteConfig = siteConfig): boolean {
  if (config.analyticsToken === "") return false;
  if (loaded) return true;
  const script = document.createElement("script");
  script.type = "module";
  script.src = BEACON_SRC;
  script.setAttribute("data-cf-beacon", JSON.stringify({ token: config.analyticsToken, spa: false }));
  document.head.appendChild(script);
  loaded = true;
  return true;
}

/** Mounted once in the app shell. The beacon loads on the first adult-facing route. A loaded script cannot
 *  be unloaded, so leaving an adult-facing route for a child screen after it loaded is a full
 *  document load, which leaves the child screen without it.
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
    const analyticsRoute = isAnalyticsRoute(pathname, childActiveRef.current);
    const before = previousWasAnalytics.current;
    previousWasAnalytics.current = analyticsRoute;
    if (analyticsRoute) {
      loadAnalytics(config);
    } else if (before === true && loaded) {
      hardLoad(window.location.href);
    }
  }, [pathname, config, hardLoad]);
}
