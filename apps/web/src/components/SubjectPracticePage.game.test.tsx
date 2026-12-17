import { createChildProfile } from "@learncoreskills/profiles";
import { syllabus } from "@learncoreskills/subject-math";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { skillUrlSlug } from "../domain/curriculum/subjectPaths.js";
import { exercises, type GameInfo } from "../domain/session/exerciseRegistry.js";
import { ProfilesProvider } from "../hooks/useProfiles.js";
import { SubjectPracticePage } from "./SubjectPracticePage.js";

// 094: a game exercise plays through GameSession; both session screens are replaced by buttons so only the routing is tested.
vi.mock("./PracticeSession.js", () => ({ PracticeSession: () => <p>question session</p> }));
vi.mock("./GameSession.js", () => ({
  GameSession: ({ exercise, grade, onComplete }: { exercise: { key: string }; grade: unknown; onComplete: (s: { correct: number; total: number }) => void }) => (
    <button type="button" onClick={() => onComplete({ correct: 17, total: 20 })}>
      {`game ${exercise.key} grade ${String(grade)}`}
    </button>
  ),
}));

const skill = syllabus.skills.find((s) => s.id === "K-OP-1");
const SKILL_ACTIVITIES = `/en/mathematics/k/op/${skill === undefined ? "" : skillUrlSlug(skill)}/activities`;
const GAME: GameInfo = { src: "/g.html", tier: 3, questionCount: 20, labels: { en: "Game", fr: "Jeu" } };

function renderPage() {
  render(
    <MemoryRouter initialEntries={[SKILL_ACTIVITIES]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/:subjectId/:grade/:topic/:skill/activities" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic/:skill/activities/:activitySlug" element={<SubjectPracticePage />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

async function startFirst(user: ReturnType<typeof userEvent.setup>) {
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
afterEach(() => { for (const e of exercises) delete e.game; });

describe("SubjectPracticePage with a standalone game (094)", () => {
  it("runs a game exercise through GameSession, then the normal end screen", async () => {
    for (const e of exercises) e.game = GAME;
    const user = userEvent.setup();
    renderPage();
    await startFirst(user);

    await user.click(await screen.findByRole("button", { name: /^game .+ grade 1$|^game .+ grade P$|^game .+ grade K$/ }));

    expect(screen.queryByText("question session")).toBeNull();
    expect(screen.getByText("17 out of 20 stars")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Back to list/ })).toBeInTheDocument();
  });

  it("keeps using the question session for an ordinary exercise", async () => {
    const user = userEvent.setup();
    renderPage();
    await startFirst(user);
    expect(await screen.findByText("question session")).toBeInTheDocument();
  });
});
