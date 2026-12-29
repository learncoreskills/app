declare global {
  interface Window {
    dataLayer?: unknown[];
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

/** Test-only. */
export function resetConsentForTests(): void {
  defaultsSet = false;
  delete window.dataLayer;
}

/** 058-adsense-compliance (FR-017/FR-019): consent-mode defaults, set BEFORE any Google tag loads.
 *  Ad storage and ad personalisation are denied everywhere (the site has no ads); analytics storage
 *  is denied in the consent regions, granted elsewhere. Idempotent. */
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
