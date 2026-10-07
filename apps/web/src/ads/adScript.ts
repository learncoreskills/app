import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { blogPosts } from "../content/index.js";
import { siteConfig, type SiteConfig } from "../config/siteConfig.js";
import { AD_POLICY, adRouteKindForPath, type AdRouteKind } from "./adPolicy.js";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function adScriptSrc(config: Pick<SiteConfig, "adClient"> = siteConfig): string {
  return `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.adClient}`;
}

let loaderInjected = false;

/** Whether `adsbygoogle.js` has been added to this document (it cannot be removed again). */
export function isAdLoaderInjected(): boolean {
  return loaderInjected;
}

/** Test-only. */
export function resetAdScriptForTests(): void {
  loaderInjected = false;
}

/** Injects the loader once, and only when an eligible slot mounts; never when ads are disabled.
 *  `onError` fires when the script is blocked or fails, so the caller can collapse its wrapper. */
export function loadAdScript(onError?: () => void, config: SiteConfig = siteConfig): boolean {
  if (!config.adsEnabled) return false;
  if (loaderInjected) return true;
  const script = document.createElement("script");
  script.async = true;
  script.src = adScriptSrc(config);
  script.crossOrigin = "anonymous";
  if (onError !== undefined) script.addEventListener("error", onError);
  document.head.appendChild(script);
  loaderInjected = true;
  return true;
}

/** Requests one ad for the `<ins>` just rendered. */
export function pushAd(): void {
  (window.adsbygoogle = window.adsbygoogle ?? []).push({});
}

/** contracts/ad-eligibility.md section 4: once the loader has run, leaving an eligible screen for
 *  an ineligible one must be a full document load, because the script cannot be unloaded and could
 *  otherwise act on the next screen. Eligible to eligible stays a normal SPA transition. */
export function shouldHardLoad(from: AdRouteKind, to: AdRouteKind, injected: boolean): boolean {
  return injected && AD_POLICY[from] !== "none" && AD_POLICY[to] === "none";
}

const AUTOSTART_KEY = "lcs.activityAutostart";

/** The host may redirect `/x` to `/x/` between the marking page and the reloaded one. */
function withoutTrailingSlash(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

function markActivityAutostart(pathname: string): void {
  try {
    window.sessionStorage.setItem(AUTOSTART_KEY, withoutTrailingSlash(pathname));
  } catch {
    // Storage blocked: the reloaded page just shows the activity's landing view.
  }
}

/** The path this document was loaded at (module evaluation = document start). The page that set
 *  the marker is still alive until the reload lands, so only a document loaded *at* the marked path
 *  may consume it. */
const documentLoadPath = typeof window === "undefined" ? "" : window.location.pathname;

/** True once, on the page reloaded by the guard for exactly this activity path. */
export function consumeActivityAutostart(pathname: string): boolean {
  const path = withoutTrailingSlash(pathname);
  if (path !== withoutTrailingSlash(documentLoadPath)) return false;
  try {
    const marked = window.sessionStorage.getItem(AUTOSTART_KEY) === path;
    window.sessionStorage.removeItem(AUTOSTART_KEY);
    return marked;
  } catch {
    return false;
  }
}

/** Mounted once in the app shell. `hardLoad` is the full-document load (injectable for tests). */
export function useAdNavigationGuard(hardLoad: (url: string) => void = (url) => window.location.assign(url)): void {
  const { pathname } = useLocation();
  const previous = useRef<AdRouteKind | undefined>(undefined);

  useEffect(() => {
    const newsIds = new Set(blogPosts.filter((p) => p.kind === "news").map((p) => p.id));
    const kind = adRouteKindForPath(pathname, newsIds);
    const from = previous.current;
    previous.current = kind;
    if (from !== undefined && shouldHardLoad(from, kind, loaderInjected)) {
      // A session lives only in memory, so the full load would drop the activity the child just
      // started: leave a one-shot marker for the reloaded page to start it again.
      if (kind === "activity") markActivityAutostart(window.location.pathname);
      hardLoad(window.location.href);
    }
  }, [pathname]);
}
