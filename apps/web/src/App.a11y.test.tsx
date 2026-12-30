import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App.js";
import { DEFAULT_CAPTAIN } from "./domain/sea/captain.js";
import { updateQuest } from "./storage/quest.js";
import { birthYearForGrade } from "./testBirthYear.js";

beforeEach(() => {
  window.localStorage.clear();
  const child = createChildProfile(window.localStorage, "Alex", birthYearForGrade(2)).id;
  updateQuest(child, (q) => ({ ...q, captain: DEFAULT_CAPTAIN, friends: ["tizon"], crew: ["tizon"], backfilled: true }));
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })));
});

/** Blueprint §9: automated accessibility checks. Contrast and layout need a real browser, so they are not covered. */
describe("main pages have no accessibility violations", () => {
  it.each(["/en/", "/fr/", "/en/mathematics", "/en/collection", "/en/parent", "/en/parent/backup", "/en/privacy"])("%s", async (path) => {
    window.history.pushState({}, "", path);
    render(<App />);
    await screen.findAllByRole("heading");
    // jsdom loads no CSS: drop what sea.css hides while a sea is open.
    if (document.body.classList.contains("sea-open")) document.querySelectorAll<HTMLElement>(".app-nav, .site-footer, .build-info").forEach((e) => (e.style.display = "none"));

    const { violations } = await axe.run(document.body, { rules: { "color-contrast": { enabled: false } } });

    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ").slice(0, 300)}`)).toEqual([]);
  });
});
