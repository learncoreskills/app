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
import { SessionEndScreen } from "./SessionEndScreen.js";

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

function renderEnd(actions: EndScreenAction[], onAction = vi.fn(), lang: "en" | "fr" = "en") {
  render(
    <MemoryRouter initialEntries={[`/${lang}/x`]}>
      <Routes>
        <Route
          path="/:lang/*"
          element={<SessionEndScreen summary={{ correct: 7, total: 10 }} actions={actions} onAction={onAction} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  return onAction;
}

const labels = () => screen.getAllByRole("button").map((button) => button.textContent?.replace(/^\S+\s/u, ""));

describe("SessionEndScreen (060 US2)", () => {
  it("shows the stars summary above the actions", () => {
    renderEnd(endScreenActions(position({}), curriculum));
    expect(screen.getByRole("status")).toHaveTextContent("7 out of 10 stars");
  });

  it("mid-skill at K with the topic at G1: next activity primary, harder level offered, another topic offered", () => {
    renderEnd(endScreenActions(position({}), curriculum));
    expect(labels()).toEqual(["Next activity", "Next skill", "Harder level", "Another topic", "Play again", "Back to list"]);
    expect(screen.getByRole("button", { name: /Next activity/ })).toHaveClass("session-end-primary");
    expect(screen.getByRole("button", { name: /Play again/ })).not.toHaveClass("session-end-primary");
  });

  it("last activity of the last skill: no next activity or skill, primary falls back to another topic", () => {
    renderEnd(endScreenActions(position({ skill: "s2", activity: "b1" }), curriculum));
    expect(screen.queryByRole("button", { name: /Next activity/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Next skill/ })).toBeNull();
    expect(screen.getByRole("button", { name: /Another topic/ })).toHaveClass("session-end-primary");
  });

  it("topic missing at the next grade hides harder level; last topic of the level hides another topic; play again becomes primary", () => {
    renderEnd(endScreenActions(position({ grade: "G2", topic: "geo", skill: "g1", activity: "c1" }), curriculum));
    expect(labels()).toEqual(["Play again", "Back to list"]);
    expect(screen.getByRole("button", { name: /Play again/ })).toHaveClass("session-end-primary");
  });

  it("reports the clicked action", async () => {
    const actions = endScreenActions(position({}), curriculum);
    const onAction = renderEnd(actions);
    await userEvent.setup().click(screen.getByRole("button", { name: /Harder level/ }));
    expect(onAction).toHaveBeenCalledWith(actions.find((action) => action.kind === "harderLevel"));
  });

  it("uses French labels", () => {
    renderEnd(endScreenActions(position({}), curriculum), vi.fn(), "fr");
    expect(screen.getByRole("status")).toHaveTextContent("7 étoiles sur 10");
    expect(screen.getByRole("button", { name: /Niveau plus difficile/ })).toBeInTheDocument();
  });
});
