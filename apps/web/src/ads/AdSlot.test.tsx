import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { SiteConfig } from "../config/siteConfig.js";
import { siteConfig } from "../config/siteConfig.js";
import { AdSlot } from "./AdSlot.js";
import { isAdLoaderInjected, resetAdScriptForTests } from "./adScript.js";
import { isConsentManagerLoaded, resetConsentForTests } from "./consent.js";

const LONG_TEXT = Array.from({ length: 320 }, (_, i) => `word${i}`).join(" ");
const SHORT_TEXT = "just a few words here";
const ON: SiteConfig = { ...siteConfig, adsEnabled: true };
const OFF: SiteConfig = { ...siteConfig, adsEnabled: false };

function renderSlot(props: Partial<React.ComponentProps<typeof AdSlot>>, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/x`]}>
      <Routes>
        <Route
          path="/:lang/x"
          element={<AdSlot kind="article" visibleText={LONG_TEXT} config={ON} dev={false} {...props} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

const adScripts = (): NodeListOf<Element> => document.querySelectorAll('script[src*="adsbygoogle"]');

describe("AdSlot", () => {
  beforeEach(() => {
    resetAdScriptForTests();
    resetConsentForTests();
    document.head.querySelectorAll('script[src*="adsbygoogle"], script[src*="fundingchoices"]').forEach((s) => s.remove());
    delete (window as { adsbygoogle?: unknown[] }).adsbygoogle;
  });

  afterEach(() => {
    document.head.querySelectorAll('script[src*="adsbygoogle"]').forEach((s) => s.remove());
  });

  it("tags the ad with the age-treatment attribute and never the deprecated one (FR-016)", () => {
    const { container } = renderSlot({});
    const ins = container.querySelector("ins.adsbygoogle");
    expect(ins).not.toBeNull();
    expect(ins).toHaveAttribute("data-tag-for-age-treatment", "1");
    expect(ins).not.toHaveAttribute("data-tag-for-child-directed-treatment");
    expect(ins).not.toHaveAttribute("data-ad-format");
  });

  it("tags every <ins> it renders, for each eligible kind", () => {
    for (const kind of ["article", "syllabusList"] as const) {
      const { container, unmount } = renderSlot({ kind });
      for (const ins of container.querySelectorAll("ins")) {
        expect(ins).toHaveAttribute("data-tag-for-age-treatment", "1");
      }
      expect(container.querySelectorAll("ins")).toHaveLength(1);
      unmount();
    }
  });

  it("renders exactly one slot, labelled in English and in French", () => {
    const en = renderSlot({});
    expect(en.container.querySelectorAll(".ad-card")).toHaveLength(1);
    expect(screen.getByText("Advertisement")).toBeInTheDocument();
    en.unmount();

    renderSlot({}, "fr");
    expect(screen.getByText("Publicité")).toBeInTheDocument();
  });

  it("injects the loader once, when an eligible slot mounts", () => {
    expect(isAdLoaderInjected()).toBe(false);
    renderSlot({});
    expect(adScripts()).toHaveLength(1);
    expect(adScripts()[0]).toHaveAttribute("src", expect.stringContaining(`client=${siteConfig.adClient}`));
    renderSlot({});
    expect(adScripts()).toHaveLength(1);
  });

  it("loads the consent message with the first eligible slot, and nowhere else", () => {
    expect(isConsentManagerLoaded()).toBe(false);
    renderSlot({ kind: "activity" });
    expect(isConsentManagerLoaded()).toBe(false);
    renderSlot({});
    expect(isConsentManagerLoaded()).toBe(true);
    expect(document.querySelectorAll('script[src*="fundingchoicesmessages"]')).toHaveLength(1);
  });

  it.each(["home", "activity", "parent", "docs", "legal", "news", "notFound", "redirect", "loading"] as const)(
    "an ineligible %s screen renders no wrapper and injects no script",
    (kind) => {
      const { container } = renderSlot({ kind });
      expect(container.querySelector(".ad-card")).toBeNull();
      expect(container.querySelector("ins")).toBeNull();
      expect(adScripts()).toHaveLength(0);
      expect(isAdLoaderInjected()).toBe(false);
    },
  );

  it("renders nothing and injects nothing when the page has too little text", () => {
    const { container } = renderSlot({ visibleText: SHORT_TEXT });
    expect(container.querySelector(".ad-card")).toBeNull();
    expect(adScripts()).toHaveLength(0);
  });

  it("adsEnabled=false leaves no wrapper, no placeholder, no script (FR-015, SC-005)", () => {
    for (const dev of [false, true]) {
      const { container, unmount } = renderSlot({ config: OFF, dev });
      expect(container.querySelector(".ad-card")).toBeNull();
      expect(container.querySelector(".ad-card-placeholder")).toBeNull();
      expect(container.querySelector("ins")).toBeNull();
      expect(adScripts()).toHaveLength(0);
      expect(isAdLoaderInjected()).toBe(false);
      expect(isConsentManagerLoaded()).toBe(false);
      expect(document.querySelector('script[src*="fundingchoices"]')).toBeNull();
      unmount();
    }
  });

  it("a development build shows a static placeholder and never contacts Google", () => {
    const { container } = renderSlot({ dev: true });
    expect(container.querySelector(".ad-card-placeholder")).not.toBeNull();
    expect(container.querySelector("ins")).toBeNull();
    expect(adScripts()).toHaveLength(0);
  });

  it("collapses the wrapper when the ad script is blocked", () => {
    const { container } = renderSlot({});
    expect(container.querySelector(".ad-card")).not.toBeNull();
    act(() => {
      adScripts()[0]?.dispatchEvent(new Event("error"));
    });
    expect(container.querySelector(".ad-card")).toBeNull();
  });
});
