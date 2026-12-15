import { render } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { siteConfig } from "../config/siteConfig.js";
import { isConsentManagerLoaded, resetConsentForTests } from "./consent.js";
import {
  gtmScriptSrc,
  isAnalyticsLoaded,
  isAnalyticsRoute,
  loadAnalytics,
  resetAnalyticsForTests,
  useAnalytics,
} from "./analytics.js";

const gtmScripts = (): NodeListOf<Element> => document.querySelectorAll('script[src*="googletagmanager"]');

beforeEach(() => {
  resetAnalyticsForTests();
  resetConsentForTests();
  gtmScripts().forEach((s) => s.remove());
});

afterEach(() => {
  gtmScripts().forEach((s) => s.remove());
});

describe("isAnalyticsRoute", () => {
  it.each([
    ["/en/parent", true],
    ["/en/parent/backup", false],
    ["/fr/parent/backup", false],
    ["/fr/docs/product-vision", true],
    ["/en/privacy", true],
    ["/en/blog", true],
    ["/en/blog/2026-10-20-place-value.en", true],
    ["/en/", true],
    ["/en/mathematics", false],
    ["/en/mathematics/g1", false],
    ["/en/mathematics/g1/activity", false],
    ["/en/mathematics/g1/num/count-to-10/activities/counting-game", false],
  ])("%s -> %s", (path, expected) => {
    expect(isAnalyticsRoute(path)).toBe(expected);
  });
});

describe("loadAnalytics", () => {
  it("sets consent defaults before the tag loads, then loads GTM once", () => {
    expect(loadAnalytics(siteConfig)).toBe(true);
    expect(loadAnalytics(siteConfig)).toBe(true);
    expect(gtmScripts()).toHaveLength(1);
    expect(gtmScripts()[0]).toHaveAttribute("src", gtmScriptSrc(siteConfig));
    const first = Array.from((window.dataLayer?.[0] ?? []) as ArrayLike<unknown>);
    expect(first.slice(0, 2)).toEqual(["consent", "default"]);
    expect(isAnalyticsLoaded()).toBe(true);
  });

  it("never loads without a GTM id", () => {
    expect(loadAnalytics({ ...siteConfig, gtmId: "" })).toBe(false);
    expect(gtmScripts()).toHaveLength(0);
  });
});

describe("useAnalytics", () => {
  let go: (to: string) => void = () => undefined;

  function Harness({ hardLoad }: { hardLoad: (url: string) => void }) {
    go = useNavigate();
    useAnalytics(siteConfig, hardLoad);
    return null;
  }

  const mount = (start: string, hardLoad = vi.fn()) => {
    render(
      <MemoryRouter initialEntries={[start]}>
        <Harness hardLoad={hardLoad} />
      </MemoryRouter>,
    );
    return hardLoad;
  };

  it("loads no GTM on an activity route", () => {
    mount("/en/mathematics/g1/activity");
    expect(gtmScripts()).toHaveLength(0);
  });

  it("loads no GTM on a syllabus list", () => {
    mount("/en/mathematics/g1");
    expect(gtmScripts()).toHaveLength(0);
  });

  it("loads no GTM on the child home (061 FR-016)", () => {
    // The home carries an ad (and so the consent message) but not analytics once a child is active.
    expect(isAnalyticsRoute("/en/", new Set(), true)).toBe(false);
    expect(isAnalyticsRoute("/en/mathematics/g1", new Set(), true)).toBe(false);
  });

  it("loads GTM and the consent message on the landing home, but not once a child is active", () => {
    expect(isAnalyticsRoute("/en/", new Set(), true)).toBe(false);
    mount("/en/");
    expect(gtmScripts()).toHaveLength(1);
    expect(isConsentManagerLoaded()).toBe(true);
  });

  it("loads GTM on a parent-facing route", () => {
    mount("/en/parent");
    expect(gtmScripts()).toHaveLength(1);
  });

  it("does a full document load when leaving a measured route for a child screen", async () => {
    const hardLoad = mount("/en/parent");
    go("/en/mathematics/g1/activity");
    await vi.waitFor(() => expect(hardLoad).toHaveBeenCalledTimes(1));
  });

  it("does not reload between two measured routes", async () => {
    const hardLoad = mount("/en/parent");
    go("/en/docs");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hardLoad).not.toHaveBeenCalled();
    expect(gtmScripts()).toHaveLength(1);
  });

  it("does not reload when GTM never loaded", async () => {
    const hardLoad = mount("/en/mathematics/g1");
    go("/en/mathematics/g1/activity");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hardLoad).not.toHaveBeenCalled();
  });
});
