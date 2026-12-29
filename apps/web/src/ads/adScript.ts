import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { blogPosts } from "../content/blogStore.js";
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
 *  an ineligible one is a full document load, because the script cannot be unloaded and could
 *  otherwise act on the next screen. Eligible to eligible stays a normal SPA transition, and so does
 *  starting an activity (060-fluid-navigation FR-012: one load, zero redirects; the activity route
 *  renders no ad slot, so the already-injected script has nothing to act on). */
export function shouldHardLoad(from: AdRouteKind, to: AdRouteKind, injected: boolean): boolean {
  return injected && AD_POLICY[from] !== "none" && AD_POLICY[to] === "none" && to !== "activity";
}

/** Mounted once in the app shell. `hardLoad` is the full-document load (injectable for tests).
 *  `childPlaying`: the home page is then the child's main page (096), so it counts as a screen without ads even
 *  though its address stays the same. */
export function useAdNavigationGuard(
  hardLoad: (url: string) => void = (url) => window.location.assign(url),
  childPlaying = false,
): void {
  const { pathname } = useLocation();
  const previous = useRef<AdRouteKind | undefined>(undefined);

  useEffect(() => {
    const newsIds = new Set(blogPosts.filter((p) => p.kind === "news").map((p) => p.id));
    const page = adRouteKindForPath(pathname, newsIds);
    const kind = page === "home" && childPlaying ? "syllabusDeep" : page;
    const from = previous.current;
    previous.current = kind;
    if (from !== undefined && shouldHardLoad(from, kind, loaderInjected)) {
      hardLoad(window.location.href);
    }
  }, [pathname, childPlaying]);
}
