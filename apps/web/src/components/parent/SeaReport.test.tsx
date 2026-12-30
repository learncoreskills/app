import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { deriveAtlas } from "../../report/atlasModel.js";
import { allCompetencies } from "../../domain/curriculum/curriculum.js";
import { seedSubjectForTests } from "../../domain/session/subjectLoader.js";
import { fetchSubjectsIndex } from "../../domain/session/subjectsIndex.js";
import { fakeScience } from "../../domain/session/test-fixtures/fakeScienceSubject.js";
import { getQuest, recordRound } from "../../storage/quest.js";
import { SeaReport } from "./SeaReport.js";

let child = "";
const show = () =>
  render(
    <MemoryRouter initialEntries={["/en/parent"]}>
      <Routes>
        <Route path="/:lang/*" element={<SeaReport childId={child} />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  window.localStorage.clear();
  child = createChildProfile(window.localStorage, "Alex").id;
});

afterEach(() => vi.unstubAllGlobals());

describe("SeaReport (095: the Parent Area agrees with the map)", () => {
  it("shows a first round, even one that went badly", () => {
    const stop = deriveAtlas([], allCompetencies, "en").worlds.find((w) => w.id === "ns")!.continents.find((c) => c.tier === "G2")!.countries[0]!;
    recordRound(child, "G2", stop.key, { correct: 1, total: 10 });
    show();
    expect(screen.getAllByText("★ 1").length).toBeGreaterThan(0);
    expect(screen.getByText(new RegExp(`${stop.activityLabel.replace(/[()?+.*]/g, "\\$&")}.*★`))).toBeInTheDocument();
  });

  it("shows each subject apart, under its own name (099 US5)", async () => {
    const science = fakeScience();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ subjects: [science.summary], generatedAt: "" }) })));
    seedSubjectForTests("science", science.mod);
    await fetchSubjectsIndex();
    recordRound(child, "G2", "science:addition", { correct: 10, total: 10 });
    show();
    const section = (await screen.findByRole("heading", { name: "The Science Sea" })).closest("section")!;
    expect(section.textContent).toContain("★ 3");
    expect(screen.getByRole("heading", { name: /^(The )?Math( Sea)?$/ }).closest("section")!.textContent).not.toContain("★ 3");
  });

  it("lets a parent turn the timer on", async () => {
    show();
    const box = screen.getByRole("checkbox", { name: /30-second timer/ });
    expect(box).not.toBeChecked();
    await userEvent.setup().click(box);
    expect(getQuest(child).timer).toBe(true);
  });
});
