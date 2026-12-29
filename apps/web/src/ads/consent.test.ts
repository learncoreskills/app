import { beforeEach, describe, expect, it } from "vitest";

import { CONSENT_REGIONS, resetConsentForTests, setConsentDefaults } from "./consent.js";

/** gtag pushes the `arguments` object; flatten each to a plain array for assertions. */
const commands = (): unknown[][] => (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));

beforeEach(() => {
  resetConsentForTests();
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
