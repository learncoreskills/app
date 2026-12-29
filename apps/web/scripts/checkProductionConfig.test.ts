import { describe, expect, it } from "vitest";

import { checkProductionConfig, findSampleMarkers } from "./checkProductionConfig.js";

const good = { adsEnabled: true, region: "Quebec, Canada", contactEmail: "hi@learncoreskills.ca", adClient: "ca-pub-1" };

describe("checkProductionConfig", () => {
  it("passes with real values", () => {
    expect(checkProductionConfig(good)).toEqual([]);
  });

  it("fails on a placeholder region", () => {
    expect(checkProductionConfig({ ...good, region: "__REGION__" })).toHaveLength(1);
  });

  it("fails on a placeholder contact email", () => {
    expect(checkProductionConfig({ ...good, contactEmail: "__CONTACT_EMAIL__" })).toHaveLength(1);
  });

  it("fails when ads are enabled without an adClient", () => {
    expect(checkProductionConfig({ ...good, adClient: "" })).toHaveLength(1);
  });

  it("allows an unset adClient when ads are disabled", () => {
    expect(checkProductionConfig({ ...good, adsEnabled: false, adClient: "" })).toEqual([]);
  });

  it("rejects sample-looking values", () => {
    expect(checkProductionConfig({ ...good, contactEmail: "sample@example.com" }).length).toBeGreaterThan(0);
    expect(checkProductionConfig({ ...good, region: "SAMPLE region" }).length).toBeGreaterThan(0);
    expect(checkProductionConfig({ ...good, donationUrl: "https://example.com/donate" }).length).toBeGreaterThan(0);
  });

  it("allows an empty donationUrl", () => {
    expect(checkProductionConfig({ ...good, donationUrl: "" })).toEqual([]);
  });

  it("flags SAMPLE-annotated owner fields in the config source", () => {
    const src = `  region: "Canada", // SAMPLE\n  contactEmail: "a@b.ca",\n  donationUrl: "", // SAMPLE\n  adSlot: "1", // SAMPLE`;
    expect(findSampleMarkers(src)).toEqual([
      "siteConfig.region is still a SAMPLE value",
      "siteConfig.donationUrl is still a SAMPLE value",
    ]);
  });
});
