import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { deriveAtlas } from "../../report/atlasModel.js";
import { allCompetencies } from "../../domain/curriculum/curriculum.js";
import { getQuest, recordReview, recordRound } from "../../storage/quest.js";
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

describe("SeaReport (095: the Parent Area agrees with the map)", () => {
  it("shows a first round, even one that went badly", () => {
    const stop = deriveAtlas([], allCompetencies, "en").worlds.find((w) => w.id === "ns")!.continents.find((c) => c.tier === "G2")!.countries[0]!;
    recordRound(child, "G2", stop.key, { correct: 1, total: 10 });
    show();
    expect(screen.getAllByText("★ 1").length).toBeGreaterThan(0);
    expect(screen.getByText(new RegExp(`${stop.activityLabel.replace(/[()?+.*]/g, "\\$&")}.*★`))).toBeInTheDocument();
  });

  it("lists review results by topic", () => {
    recordReview(child, { group: "math-1", tier: "G2", at: 1_800_000_000_000, passed: true, byWorld: { ns: { correct: 2, total: 2 }, op: { correct: 1, total: 2 } } }, "zwip");
    show();
    expect(screen.getByRole("heading", { name: /Grade 2.*passed/ })).toBeInTheDocument();
    expect(screen.getByText(/: 1\/2$/)).toBeInTheDocument();
  });

  it("lets a parent turn the timer on", async () => {
    show();
    const box = screen.getByRole("checkbox", { name: /30-second timer/ });
    expect(box).not.toBeChecked();
    await userEvent.setup().click(box);
    expect(getQuest(child).timer).toBe(true);
  });
});
