import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import {
  endScreenActions,
  type EndScreenAction,
  type NavCurriculum,
  type PagePosition,
} from "../domain/curriculum/navContext.js";
import { SessionEndScreen, type SessionEndScreenProps } from "./SessionEndScreen.js";

const curriculum: NavCurriculum = {
  topicIdsForTier: (tier) => (tier === "K" || tier === "G1" ? ["ns", "geo"] : ["ns"]),
  skillsForTier: () => [
    { slug: "s1", topic: "ns", activitySlugs: ["a1", "a2"] },
    { slug: "s2", topic: "ns", activitySlugs: ["b1"] },
    { slug: "g1", topic: "geo", activitySlugs: ["c1"] },
  ],
};

function position(overrides: Partial<PagePosition>): PagePosition {
  return { grade: "K", topic: "ns", skill: "s1", activity: "a1", view: "activity", ...overrides };
}

function renderEndView(actions: EndScreenAction[], props: Partial<SessionEndScreenProps> = {}, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/x`]}>
      <Routes>
        <Route path="/:lang/*" element={<SessionEndScreen summary={{ correct: 7, total: 10 }} actions={actions} onAction={vi.fn()} {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderEnd(actions: EndScreenAction[], onAction = vi.fn(), lang: "en" | "fr" = "en") {
  renderEndView(actions, { onAction }, lang);
  return onAction;
}

const texts = () => screen.getAllByRole("button").map((button) => button.textContent?.replace(/^\P{L}+/u, ""));
const mainButtons = () => [...document.querySelectorAll(".sea-go")].map((b) => b.textContent);

describe("SessionEndScreen (060 US2, 095 FRAME-5)", () => {
  it("says the score in words a child understands: right answers, never stars", () => {
    renderEnd(endScreenActions(position({}), curriculum));
    expect(screen.getByRole("heading", { name: "7 right out of 10" })).toBeInTheDocument();
    expect(screen.queryByText(/out of 10 stars/)).toBeNull();
  });

  it("shows one main button, the next activity, and the others as secondary", () => {
    renderEnd(endScreenActions(position({}), curriculum));
    expect(mainButtons()).toEqual(["Next activity"]);
    expect(texts()).toEqual(expect.arrayContaining(["Next skill", "Harder level", "Another topic", "Play again", "Back to list"]));
  });

  it("falls back to another topic, then to playing again, for the main button", () => {
    const { unmount } = renderEndView(endScreenActions(position({ skill: "s2", activity: "b1" }), curriculum));
    expect(mainButtons()).toEqual(["Another topic"]);
    unmount();
    renderEndView(endScreenActions(position({ grade: "G2", topic: "geo", skill: "g1", activity: "c1" }), curriculum));
    expect(mainButtons()).toEqual(["Play again"]);
  });

  it("reports the clicked action", async () => {
    const actions = endScreenActions(position({}), curriculum);
    const onAction = renderEnd(actions);
    await userEvent.setup().click(screen.getByRole("button", { name: /Harder level/ }));
    expect(onAction).toHaveBeenCalledWith(actions.find((action) => action.kind === "harderLevel"));
  });

  it("shows the stars of the round, what is new, and a kind word for a low score", () => {
    renderEndView(endScreenActions(position({}), curriculum), { summary: { correct: 1, total: 10 }, stars: { earned: 1, gained: 1, helped: false } });
    expect(screen.getByRole("img", { name: "1 of 3 stars" })).toBeInTheDocument();
    expect(screen.getByText("You won a star!")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/^Good try!/);
  });

  it("uses French words", () => {
    renderEnd(endScreenActions(position({}), curriculum), vi.fn(), "fr");
    expect(screen.getByRole("heading", { name: "7 bonnes réponses sur 10" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Niveau plus difficile/ })).toBeInTheDocument();
  });
});
