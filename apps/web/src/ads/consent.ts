import { useSyncExternalStore } from "react";

import { siteConfig, type SiteConfig } from "../config/siteConfig.js";

declare global {
  interface Window {
    dataLayer?: unknown[];
    googlefc?: { showRevocationMessage?: () => void };
  }
}

/** Regions where consent is required before analytics storage (EEA, UK, Switzerland, and Canada/Quebec
 *  (Law 25), which the privacy policy already promises). */
export const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT",
  "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH", "CA", "CA-QC",
] as const;

/** Google's `gtag` command queue. GTM only understands the `arguments` object, not an array. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the rest parameter only types the call; the body pushes `arguments`
function gtag(..._args: unknown[]): void {
  window.dataLayer = window.dataLayer ?? [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

let defaultsSet = false;
let managerLoaded = false;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Test-only. */
export function resetConsentForTests(): void {
  defaultsSet = false;
  managerLoaded = false;
  listeners.clear();
  delete window.dataLayer;
}

/** 058-adsense-compliance (FR-017/FR-019): consent-mode defaults, set BEFORE any Google tag loads.
 *  Ad storage and ad personalisation are denied everywhere (ads here are contextual only); analytics
 *  storage is denied in the consent regions until the visitor agrees, granted elsewhere. Idempotent. */
export function setConsentDefaults(): void {
  if (defaultsSet) return;
  defaultsSet = true;
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    region: [...CONSENT_REGIONS],
    wait_for_update: 500,
  });
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
}

export function consentScriptSrc(config: Pick<SiteConfig, "adClient"> = siteConfig): string {
  return `https://fundingchoicesmessages.google.com/i/${config.adClient.replace(/^ca-/, "")}?ers=1`;
}

/** Loads Google's certified consent message (AdSense Privacy & messaging) once. Called from the app
 *  shell on every route (research.md section 11, primary path); never when ads are disabled. */
export function loadConsentManager(config: SiteConfig = siteConfig): boolean {
  if (!config.adsEnabled) return false;
  if (managerLoaded) return true;
  setConsentDefaults();
  const script = document.createElement("script");
  script.async = true;
  script.src = consentScriptSrc(config);
  document.head.appendChild(script);
  managerLoaded = true;
  notify();
  return true;
}

export function isConsentManagerLoaded(): boolean {
  return managerLoaded;
}

/** Re-opens the consent message so a visitor can change their choice (footer link). */
export function reopenConsent(): void {
  window.googlefc?.showRevocationMessage?.();
}

/** True while the consent message is active on this page (drives the footer "Privacy choices" link). */
export function useConsentActive(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isConsentManagerLoaded,
    () => false,
  );
}
