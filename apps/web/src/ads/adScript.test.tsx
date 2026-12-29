import { render } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { siteConfig } from "../config/siteConfig.js";
import {
  adScriptSrc,
  isAdLoaderInjected,
  loadAdScript,
  resetAdScriptForTests,
  shouldHardLoad,
  useAdNavigationGuard,
} from "./adScript.js";

const ON = { ...siteConfig, adsEnabled: true };
const OFF = { ...siteConfig, adsEnabled: false };
const scripts = (): NodeListOf<Element> => document.querySelectorAll('script[src*="adsbygoogle"]');

beforeEach(() => {
  resetAdScriptForTests();
  document.head.querySelectorAll('script[src*="adsbygoogle"]').forEach((s) => s.remove());
});

afterEach(() => {
  document.head.querySelectorAll('script[src*="adsbygoogle"]').forEach((s) => s.remove());
});

describe("loadAdScript", () => {
  it("injects the loader once and reports it", () => {
    expect(loadAdScript(undefined, ON)).toBe(true);
    expect(loadAdScript(undefined, ON)).toBe(true);
    expect(scripts()).toHaveLength(1);
    expect(isAdLoaderInjected()).toBe(true);
    expect(scripts()[0]).toHaveAttribute("src", adScriptSrc(ON));
  });

  it("never injects when ads are disabled", () => {
    expect(loadAdScript(undefined, OFF)).toBe(false);
    expect(scripts()).toHaveLength(0);
    expect(isAdLoaderInjected()).toBe(false);
  });

  it("calls back when the script fails to load", () => {
    const onError = vi.fn();
    loadAdScript(onError, ON);
    scripts()[0]?.dispatchEvent(new Event("error"));
    expect(onError).toHaveBeenCalledTimes(1);
  });
});

describe("shouldHardLoad", () => {
  it("is true only when leaving an eligible screen for an ineligible one after the loader ran", () => {
    expect(shouldHardLoad("article", "parent", true)).toBe(true);
    expect(shouldHardLoad("syllabusList", "parent", true)).toBe(true);
    expect(shouldHardLoad("article", "parent", false)).toBe(false);
    expect(shouldHardLoad("syllabusList", "activity", true)).toBe(false);
    expect(shouldHardLoad("article", "syllabusList", true)).toBe(false);
    expect(shouldHardLoad("home", "parent", true)).toBe(true);
    expect(shouldHardLoad("home", "activity", true)).toBe(false);
    expect(shouldHardLoad("home", "syllabusList", true)).toBe(false);
  });
});

describe("useAdNavigationGuard", () => {
  let go: (to: string) => void = () => undefined;

  function Harness({ hardLoad, childPlaying }: { hardLoad: (url: string) => void; childPlaying?: boolean }) {
    const navigate = useNavigate();
    go = navigate;
    useAdNavigationGuard(hardLoad, childPlaying);
    return null;
  }

  function mount(hardLoad: (url: string) => void, start: string) {
    return render(
      <MemoryRouter initialEntries={[start]}>
        <Harness hardLoad={hardLoad} />
      </MemoryRouter>,
    );
  }

  it("forces a full document load when leaving an eligible route for an ineligible non-activity one after the loader ran", () => {
    const hardLoad = vi.fn();
    loadAdScript(undefined, ON);
    mount(hardLoad, "/en/blog/2026-10-20-place-value.en");
    expect(hardLoad).not.toHaveBeenCalled();
    go("/en/parent");
    // The guard runs in an effect after the navigation commits.
    return vi.waitFor(() => expect(hardLoad).toHaveBeenCalledTimes(1));
  });

  it("forces a full document load when the home page becomes a child's page after the loader ran", async () => {
    const hardLoad = vi.fn();
    loadAdScript(undefined, ON);
    const page = (childPlaying: boolean) => (
      <MemoryRouter initialEntries={["/en/"]}>
        <Harness hardLoad={hardLoad} childPlaying={childPlaying} />
      </MemoryRouter>
    );
    const { rerender } = render(page(false));
    expect(hardLoad).not.toHaveBeenCalled();
    rerender(page(true));
    await vi.waitFor(() => expect(hardLoad).toHaveBeenCalledTimes(1));
  });

  it("starts an activity from a list as a normal in-app transition (no document load)", async () => {
    const hardLoad = vi.fn();
    loadAdScript(undefined, ON);
    mount(hardLoad, "/en/mathematics/g1");
    go("/en/mathematics/G1/add-subtract/adds-to-two-digit-number/activities/syllabus-g1-adds-to-two-digit-number");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hardLoad).not.toHaveBeenCalled();
  });

  it("still starts an activity in-app when storage is blocked", async () => {
    const hardLoad = vi.fn();
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    loadAdScript(undefined, ON);
    mount(hardLoad, "/en/mathematics/g1");
    go("/en/mathematics/G1/add-subtract/adds-to-two-digit-number/activities/syllabus-g1-adds-to-two-digit-number");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hardLoad).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("stays a normal transition between eligible routes", async () => {
    const hardLoad = vi.fn();
    loadAdScript(undefined, ON);
    mount(hardLoad, "/en/blog/2026-10-20-place-value.en");
    go("/en/mathematics/g1");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hardLoad).not.toHaveBeenCalled();
  });

  it("never reloads when no ad loader was injected", async () => {
    const hardLoad = vi.fn();
    mount(hardLoad, "/en/mathematics/g1");
    go("/en/parent");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hardLoad).not.toHaveBeenCalled();
  });
});
