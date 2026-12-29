import { render } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { siteConfig } from "../config/siteConfig.js";
import { BEACON_SRC, isAnalyticsRoute, loadAnalytics, resetAnalyticsForTests, useAnalytics } from "./webAnalytics.js";

const config = { ...siteConfig, analyticsToken: "test-token" };
const beacons = (): NodeListOf<Element> => document.querySelectorAll('script[src*="cloudflareinsights"]');

beforeEach(() => {
  resetAnalyticsForTests();
  beacons().forEach((s) => s.remove());
});

afterEach(() => {
  beacons().forEach((s) => s.remove());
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
  it("loads the cookieless beacon once, without tracking in-app navigation", () => {
    expect(loadAnalytics(config)).toBe(true);
    expect(loadAnalytics(config)).toBe(true);
    expect(beacons()).toHaveLength(1);
    expect(beacons()[0]).toHaveAttribute("src", BEACON_SRC);
    expect(beacons()[0]).toHaveAttribute("data-cf-beacon", '{"token":"test-token","spa":false}');
    expect(document.cookie).toBe("");
  });

  it("never loads without a token", () => {
    expect(loadAnalytics({ ...siteConfig, analyticsToken: "" })).toBe(false);
    expect(beacons()).toHaveLength(0);
  });
});

describe("useAnalytics", () => {
  let go: (to: string) => void = () => undefined;

  function Harness({ hardLoad }: { hardLoad: (url: string) => void }) {
    go = useNavigate();
    useAnalytics(config, hardLoad);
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

  it("loads no analytics on an activity route", () => {
    mount("/en/mathematics/g1/activity");
    expect(beacons()).toHaveLength(0);
  });

  it("loads no analytics on a syllabus list", () => {
    mount("/en/mathematics/g1");
    expect(beacons()).toHaveLength(0);
  });

  it("loads no analytics on the child home (061 FR-016)", () => {
    expect(isAnalyticsRoute("/en/", true)).toBe(false);
    expect(isAnalyticsRoute("/en/mathematics/g1", true)).toBe(false);
  });

  it("loads analytics on the landing home, but not once a child is active", () => {
    expect(isAnalyticsRoute("/en/", true)).toBe(false);
    mount("/en/");
    expect(beacons()).toHaveLength(1);
  });

  it("loads analytics on a parent-facing route", () => {
    mount("/en/parent");
    expect(beacons()).toHaveLength(1);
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
    expect(beacons()).toHaveLength(1);
  });

  it("does not reload when analytics never loaded", async () => {
    const hardLoad = mount("/en/mathematics/g1");
    go("/en/mathematics/g1/activity");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hardLoad).not.toHaveBeenCalled();
  });
});
