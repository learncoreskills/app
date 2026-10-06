import { describe, expect, it } from "vitest";

import { checkProductionConfig } from "./checkProductionConfig.js";

const good = { adsEnabled: true, region: "Quebec, Canada", contactEmail: "hi@example.com", adClient: "ca-pub-1" };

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
});
