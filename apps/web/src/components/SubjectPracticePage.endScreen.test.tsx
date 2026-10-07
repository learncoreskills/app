import { createChildProfile } from "@learncoreskills/profiles";
import { syllabus } from "@learncoreskills/subject-math";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { skillUrlSlug } from "../domain/curriculum/subjectPaths.js";
import { ProfilesProvider } from "../hooks/useProfiles.js";
import { SubjectPracticePage } from "./SubjectPracticePage.js";

// The real session takes ~10 questions of feedback delay; here it ends on a button press so the
// page's own completion flow (060 US2) can be tested on its own.
vi.mock("./PracticeSession.js", () => ({
  PracticeSession: ({ onComplete }: { onComplete: (summary: { correct: number; total: number }) => void }) => (
    <button type="button" onClick={() => onComplete({ correct: 8, total: 10 })}>
      finish session
    </button>
  ),
}));

function LocationProbe() {
  return <output data-testid="pathname">{useLocation().pathname}</output>;
}

const skill = syllabus.skills.find((s) => s.id === "K-OP-1");
const SKILL_ACTIVITIES = `/en/mathematics/k/op/${skill === undefined ? "" : skillUrlSlug(skill)}/activities`;

function renderAtSkillActivities() {
  render(
    <MemoryRouter initialEntries={[SKILL_ACTIVITIES]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/:subjectId/:grade/:topic/:skill/activities" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic/:skill/activities/:activitySlug" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic/:skill" element={<SubjectPracticePage />} />
        </Routes>
        <LocationProbe />
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

async function startFirstActivity(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  const buttons = await waitFor(() => {
    const found = document.querySelectorAll<HTMLButtonElement>("button.activity-standalone-button");
    expect(found.length).toBeGreaterThan(0);
    return found;
  });
  await user.click(buttons[0]!);
}

beforeEach(() => {
  window.localStorage.clear();
  createChildProfile(window.localStorage, "Alex");
});

describe("SubjectPracticePage activity end screen (060 US2)", () => {
  it("shows the end screen on completion without changing the URL", async () => {
    const user = userEvent.setup();
    renderAtSkillActivities();
    await startFirstActivity(user);
    const activityPath = screen.getByTestId("pathname").textContent;
    expect(activityPath).toMatch(/\/activities\/.+/);

    await user.click(await screen.findByRole("button", { name: "finish session" }));

    expect(screen.getByText("8 out of 10 stars")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Back to list/ })).toBeInTheDocument();
    expect(screen.getByTestId("pathname")).toHaveTextContent(activityPath!);
  });

  it("Play again restarts the session on the same URL", async () => {
    const user = userEvent.setup();
    renderAtSkillActivities();
    await startFirstActivity(user);
    const activityPath = screen.getByTestId("pathname").textContent;
    await user.click(await screen.findByRole("button", { name: "finish session" }));

    await user.click(screen.getByRole("button", { name: /Play again/ }));

    expect(await screen.findByRole("button", { name: "finish session" })).toBeInTheDocument();
    expect(screen.queryByText("8 out of 10 stars")).toBeNull();
    expect(screen.getByTestId("pathname")).toHaveTextContent(activityPath!);
  });

  it("Back to list returns to where the activity was started", async () => {
    const user = userEvent.setup();
    renderAtSkillActivities();
    await startFirstActivity(user);
    await user.click(await screen.findByRole("button", { name: "finish session" }));

    await user.click(screen.getByRole("button", { name: /Back to list/ }));

    await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent(SKILL_ACTIVITIES));
    expect(screen.queryByText("8 out of 10 stars")).toBeNull();
  });

  it("a destination action (not next activity) navigates to its URL", async () => {
    const user = userEvent.setup();
    renderAtSkillActivities();
    await startFirstActivity(user);
    await user.click(await screen.findByRole("button", { name: "finish session" }));

    const destination = screen.queryByRole("button", { name: /Harder level/ }) ?? screen.queryByRole("button", { name: /Another topic/ });
    if (destination === null) return; // nothing to go to for this skill; covered by SessionEndScreen tests
    const before = screen.getByTestId("pathname").textContent;
    await user.click(destination);
    await waitFor(() => expect(screen.getByTestId("pathname").textContent).not.toBe(before));
  });
});
