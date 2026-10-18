import { afterEach, describe, expect, it } from "vitest";

import { setUiTranslation, useTranslation } from "../src/translation.js";

describe("ui translation", () => {
  afterEach(() => setUiTranslation(null));

  it("returns the key until a host hook is registered, then delegates to it", () => {
    setUiTranslation(null);
    expect(useTranslation().t("scene.done")).toBe("scene.done");
    expect(useTranslation().lang).toBe("en");
    setUiTranslation(() => ({ lang: "fr", t: (k) => `fr:${k}` }));
    expect(useTranslation()).toMatchObject({ lang: "fr" });
    expect(useTranslation().t("a")).toBe("fr:a");
  });
});
