import { createChildProfile } from "@learncoreskills/profiles";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App.js";
import { DEFAULT_CAPTAIN } from "./domain/sea/captain.js";
import { getExerciseByKey } from "./domain/session/exerciseRegistry.js";
import { seedSubjectForTests } from "./domain/session/subjectLoader.js";
import { fetchSubjectsIndex } from "./domain/session/subjectsIndex.js";
import { fakeScience } from "./domain/session/test-fixtures/fakeScienceSubject.js";
import { getQuest, updateQuest } from "./storage/quest.js";
import { birthYearForGrade } from "./testBirthYear.js";

let child = "";
beforeEach(() => {
  window.localStorage.clear();
  child = createChildProfile(window.localStorage, "Alex", birthYearForGrade(2)).id;
  updateQuest(child, (q) => ({ ...q, captain: DEFAULT_CAPTAIN, friends: ["tizon"], crew: ["tizon"], backfilled: true, stars: { "G2/addition": 1 } }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function visit(path: string, science: ReturnType<typeof fakeScience>) {
  const index = { subjects: [{ subjectId: "math", displayName: "Mathematics", competencyIds: [] }, science.summary], generatedAt: "" };
  vi.stubGlobal("fetch", vi.fn(async (url: string) => (String(url).endsWith("/subjects/index.json") ? { ok: true, status: 200, json: async () => index } : { ok: false, status: 404, json: async () => ({}) })));
  seedSubjectForTests("science", science.mod);
  // What the app does when it starts, which in a test file is before the first test.
  await fetchSubjectsIndex();
  window.history.pushState({}, "", path);
  return render(<App />);
}

/** The app has no code about science: all it knows comes from the published list and the module (096, W4 "Done when"). */
describe("a second subject, with no change to the app", () => {
  it("has its own door on the main page and leaves the mist", async () => {
    await visit("/en/", fakeScience());
    expect(await screen.findByRole("link", { name: /The Science Sea/ })).toHaveAttribute("href", "/en/science");
    expect(screen.getByRole("link", { name: /The Math Sea/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Science, coming later/ })).toBeNull();
  });

  it("opens as a sea of islands, in both languages", async () => {
    await visit("/fr/science", fakeScience());
    expect(await screen.findByRole("heading", { level: 1, name: "La mer des sciences" })).toBeInTheDocument();
    expect([...document.querySelectorAll<HTMLElement>("[data-isle]")].map((e) => [e.dataset["isle"], e.getAttribute("href")])).toEqual([
      ["science:ns", "/fr/science/plants"],
      ["science:air", "/fr/science/air"],
    ]);
  });

  it("brings its own friend, with its name and drawing, kept apart from the app's friends", async () => {
    updateQuest(child, (q) => ({ ...q, friends: ["tizon", "science:pip"] }));
    await visit("/en/collection/science:pip", fakeScience());
    expect(await screen.findByRole("heading", { name: "Pip" })).toBeInTheDocument();
    expect(document.querySelector("image")?.getAttribute("href")).toMatch(/^data:image\/svg\+xml/);
    expect(getQuest(child).friends).toEqual(["tizon", "science:pip"]);
  });

  it("downloads a game, plays a round and saves its stars apart from the maths activity of the same name", async () => {
    const science = fakeScience({ missing: true });
    await visit("/en/science/plants/g2/addition", science);
    expect(await screen.findByText("Question 1?")).toBeInTheDocument();
    expect(science.prepared.flat()).toContain("addition");
    expect(getExerciseByKey("addition").competency.id).toMatch(/^math\./);
    vi.useFakeTimers();
    for (let n = 1; n <= 10; n += 1) {
      expect(screen.getByText(`Question ${n}?`)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Yes" }));
      act(() => void vi.advanceTimersByTime(3000));
    }
    expect(getQuest(child).stars).toEqual({ "G2/addition": 1, "G2/science:addition": 3 });
    expect(document.querySelector(".sea-stars span")?.textContent).toBe("3");
  });

  it("says so when the game cannot be downloaded, with a way to try again", async () => {
    await visit("/en/science/plants/g2/addition", fakeScience({ missing: true, fail: true }));
    expect(await screen.findByText("The game did not arrive. Is the internet on?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
