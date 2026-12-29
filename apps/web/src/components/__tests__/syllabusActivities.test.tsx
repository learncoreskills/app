import { createChildProfile } from "@learncoreskills/profiles";
import { syllabus } from "@learncoreskills/subject-math";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { resetMathExercisesForTests } from "../../content/prerenderMathExercises.js";
import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { SubjectPracticePage } from "../SubjectPracticePage.js";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/:subjectId/:grade/:topic" element={<SubjectPracticePage />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  createChildProfile(window.localStorage, "Alex");
});
afterEach(() => resetMathExercisesForTests());

type Skill = (typeof syllabus.skills)[number];
const built = (s: Skill) => s.activities.filter((a) => a.status === "built");
const planned = (s: Skill) => s.activities.filter((a) => a.status === "planned");
const path = (lang: string, s: Skill) => `/${lang}/mathematics/${s.level.toLowerCase()}/${s.topic.toLowerCase()}`;

// The live syllabus has no planned activities any more (every idea was built), so these tests turn
// one built activity into a planned one in memory. Two skills: one keeps a built activity beside the
// planned one, the other is planned only. Ideas differ between en and fr, as the French test needs.
beforeAll(() => {
  type Act = Skill["activities"][number] & { idea?: { en: string; fr: string } };
  const plan = (act: Act, label: string) => {
    act.status = "planned";
    act.idea = { en: `${label} idea`, fr: `idée ${label}` };
  };
  const withTwoBuilt = syllabus.skills.find((s) => built(s).length >= 2)!;
  plan(built(withTwoBuilt)[0]! as Act, "planned-beside-built");
  const plannedOnly = syllabus.skills.find((s) => s !== withTwoBuilt && built(s).length >= 1)!;
  for (const act of built(plannedOnly)) plan(act as Act, "planned-only");
});

describe("skill activities, built and planned (057 T026-T029)", () => {
  it("shows a planned activity greyed and inert, with its idea, and a built one as a button", async () => {
    const skill = syllabus.skills.find((s) => built(s).length > 0 && planned(s).length > 0)!;
    const idea = planned(skill)[0]!.idea!.en;
    renderAt(path("en", skill));
    const chip = (await screen.findByText(idea, { exact: false })).closest("[data-planned]")!;
    expect(chip).toHaveAttribute("aria-disabled", "true");
    expect(chip.tagName).not.toBe("BUTTON");
    expect(chip.querySelector("a, button")).toBeNull();
    expect(chip).not.toHaveAttribute("tabindex");
    expect(within(chip as HTMLElement).getByText("Coming soon")).toBeInTheDocument();
    const row = chip.closest("li")!;
    expect(within(row).getAllByRole("button").length).toBeGreaterThanOrEqual(1);
  });

  it("shows the coming-soon state for a skill with only planned activities", async () => {
    const skill = syllabus.skills.find((s) => built(s).length === 0 && planned(s).length > 0)!;
    renderAt(path("en", skill));
    // An idea can be listed more than once on a skill page (a reused activity), so take the first chip.
    const chip = (await screen.findAllByText(planned(skill)[0]!.idea!.en, { exact: false }))[0]!.closest("li")!;
    expect(within(chip).queryAllByRole("button")).toHaveLength(0);
    expect(within(chip).getAllByText("Coming soon").length).toBeGreaterThan(0);
  });

  it("shows the French idea in French and not the English one", async () => {
    const skill = syllabus.skills.find((s) => planned(s).length > 0 && planned(s)[0]!.idea!.fr !== planned(s)[0]!.idea!.en)!;
    const idea = planned(skill)[0]!.idea!;
    renderAt(path("fr", skill));
    expect(await screen.findByText(idea.fr, { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(idea.en, { exact: false })).not.toBeInTheDocument();
    expect(screen.getAllByText("Bientôt disponible").length).toBeGreaterThan(0);
  });

  it.each([["en", "Being redesigned"], ["fr", "En cours de refonte"]] as const)(
    "tags a TWEAK/REDESIGN built activity as redesigned (%s) and keeps it a button",
    async (lang, label) => {
      const skill = syllabus.skills.find((s) => built(s).some((a) => ["TWEAK", "REDESIGN"].includes((a as { decision?: string }).decision ?? "")))!;
      renderAt(path(lang, skill));
      const tags = await screen.findAllByText(label);
      expect(tags.length).toBeGreaterThan(0);
      expect(tags[0]!.closest("button")).not.toBeNull();
    },
  );

  it("has one primary home per built activity, so a reused activity is counted once", () => {
    const primaries = new Map<string, number>();
    for (const s of syllabus.skills) {
      for (const a of built(s)) if (a.role === "primary") primaries.set(a.slug, (primaries.get(a.slug) ?? 0) + 1);
    }
    for (const [slug, n] of primaries) expect(n, slug).toBe(1);
  });
});
