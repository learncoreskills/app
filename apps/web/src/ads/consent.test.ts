import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { siteConfig } from "../config/siteConfig.js";
import {
  CONSENT_REGIONS,
  consentScriptSrc,
  isConsentManagerLoaded,
  loadConsentManager,
  reopenConsent,
  resetConsentForTests,
  setConsentDefaults,
} from "./consent.js";

const ON = { ...siteConfig, adsEnabled: true };
const OFF = { ...siteConfig, adsEnabled: false };
const managerScripts = (): NodeListOf<Element> => document.querySelectorAll('script[src*="fundingchoicesmessages"]');

/** gtag pushes the `arguments` object; flatten each to a plain array for assertions. */
const commands = (): unknown[][] => (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));

beforeEach(() => {
  resetConsentForTests();
  managerScripts().forEach((s) => s.remove());
});

afterEach(() => {
  managerScripts().forEach((s) => s.remove());
  delete window.googlefc;
});

describe("setConsentDefaults", () => {
  it("denies storage in the consent regions and ad storage everywhere, before any Google tag", () => {
    setConsentDefaults();
    const [regional, general] = commands();
    expect(regional?.slice(0, 2)).toEqual(["consent", "default"]);
    expect(regional?.[2]).toMatchObject({
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
      region: [...CONSENT_REGIONS],
    });
    expect(general?.[2]).toMatchObject({ ad_storage: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    expect(general?.[2]).not.toHaveProperty("region");
    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
  });

  it("is idempotent", () => {
    setConsentDefaults();
    setConsentDefaults();
    expect(commands()).toHaveLength(2);
  });

  it("denies analytics and ad storage by default in Quebec but keeps US on the general default", () => {
    setConsentDefaults();
    const [regional, general] = commands();
    const regional2 = regional?.[2] as { region: string[]; analytics_storage: string; ad_storage: string };
    expect(regional2.region).toContain("CA-QC");
    expect(regional2.region).not.toContain("US");
    expect(regional2.analytics_storage).toBe("denied");
    expect(regional2.ad_storage).toBe("denied");
    expect(general?.[2]).toMatchObject({ analytics_storage: "granted", ad_storage: "denied" });
  });

  it("covers the EEA, the UK and Switzerland", () => {
    for (const code of ["FR", "DE", "GB", "CH", "NO"]) expect(CONSENT_REGIONS).toContain(code);
  });
});

describe("loadConsentManager", () => {
  it("sets the defaults first, then loads Google's consent message once", () => {
    expect(loadConsentManager(ON)).toBe(true);
    expect(loadConsentManager(ON)).toBe(true);
    expect(managerScripts()).toHaveLength(1);
    expect(managerScripts()[0]).toHaveAttribute("src", consentScriptSrc(ON));
    expect(commands()[0]?.slice(0, 2)).toEqual(["consent", "default"]);
    expect(isConsentManagerLoaded()).toBe(true);
  });

  it("derives the publisher id from the ad client", () => {
    expect(consentScriptSrc({ adClient: "ca-pub-123" })).toBe("https://fundingchoicesmessages.google.com/i/pub-123?ers=1");
  });

  it("does nothing when ads are disabled", () => {
    expect(loadConsentManager(OFF)).toBe(false);
    expect(managerScripts()).toHaveLength(0);
    expect(window.dataLayer).toBeUndefined();
    expect(isConsentManagerLoaded()).toBe(false);
  });
});

describe("reopenConsent", () => {
  it("asks the consent message to reopen when it is present", () => {
    const show = vi.fn();
    window.googlefc = { showRevocationMessage: show };
    reopenConsent();
    expect(show).toHaveBeenCalledTimes(1);
  });

  it("is a no-op when the consent message is not loaded", () => {
    expect(() => reopenConsent()).not.toThrow();
  });
});
