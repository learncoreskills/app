import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createChildProfile } from "@learncoreskills/profiles";

import { App } from "./App.js";
import { ProfilesProvider } from "./hooks/useProfiles.js";
import { SubjectPracticePage } from "./components/SubjectPracticePage.js";
import { resetSubjectLoaderForTests } from "./domain/session/subjectLoader.js";

beforeEach(() => {
  window.localStorage.clear();
});

/** Navigates from the home page to the Mathematics subject page, where the activity picker lives (022-home-subjects-navigation). */
async function goToMathematics(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole("link", { name: "Mathematics" }));
}

/** Opens GradePicker's collapsed activity list — a real user must do this before any checkbox is reachable. */
async function openActivityList(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByText("Choose activities to practice"));
}

describe("App", () => {
  it("prompts for a first child profile when none exist, with no payment prompt", async () => {
    const user = userEvent.setup();
    render(<App />);
    // Open the switch kid panel to find the form
    await user.click(screen.getByRole("button", { name: "Switch child" }));
    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    expect(screen.queryByText(/pay|upgrade|subscri|premium|\$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tier/)).not.toBeInTheDocument();
  });

  it("shows a Documentation link even before any child profile exists (FR-011)", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/en/docs");
  });

  it("shows a Parent Area link that navigates to /parent, and back again", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    await user.click(screen.getByRole("link", { name: "Parent Area" }));
    expect(screen.getByText("Parent Area", { selector: ".app-nav-current-page" })).toBeInTheDocument();

    // Return to "/" so BrowserRouter's shared history doesn't leak into later tests in this file.
    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    await user.click(screen.getByRole("link", { name: "Home" }));
    // After going back to home, the switch kid panel button should be visible
    expect(screen.getByRole("button", { name: "Switch child" })).toBeInTheDocument();
  });

  it("runs a full session end to end and marks the competency Passed on the Syllabus (024-syllabus-competency-score)", async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open the switch kid panel to create a child
    await user.click(screen.getByRole("button", { name: "Switch child" }));
    // Wait for the panel to open
    await waitFor(() => expect(screen.getByRole("heading", { name: /Add your first child|Switch kid/ })).toBeInTheDocument());
    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for Alex to appear in the nav bar
    await waitFor(() => expect(screen.getByText("Alex")).toBeInTheDocument(), { timeout: 5000 });

    // Wait for the subjects list to appear
    await waitFor(() => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(), { timeout: 5000 });
    await goToMathematics(user);

    // Before any attempt, Addition is listed as "Not yet" on the Grade 1 syllabus (a new child
    // with no school grade set starts the syllabus at "P", so advance one grade first).
    await user.click(screen.getByRole("button", { name: "Syllabus" }));
    await user.click(screen.getByRole("button", { name: /Next grade/ }));
    const additionRowBefore = screen
      .getByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" })
      .closest<HTMLElement>(".syllabus-entry")!;
    expect(within(additionRowBefore).getByText("Not yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Practice" }));

    // Answer every question correctly across two 10-question sessions (read the operands off the
    // DOM) so the outcome is deterministic: 20/20 correct at Grade 1 crosses the new
    // FAST_PASS_ATTEMPTS floor (024-syllabus-competency-score FR-004, 20 attempts minimum) at
    // >=80%, a "strong" result that moves Addition's derived current grade up to Grade 2 for the
    // next session — with zero attempts recorded yet at that new grade, the tag now shows the
    // *new* grade alongside a "not enough attempts yet" score, not a percentage carried over from
    // Grade 1.
    for (let session = 0; session < 2; session++) {
      await openActivityList(user);
      await user.click(screen.getByLabelText("➕ Addition"));
      await user.click(screen.getByRole("button", { name: "Start session" }));
      expect(screen.getByText("Question 1 of 10")).toBeInTheDocument();

      for (let i = 0; i < 10; i++) {
        const equation = screen.getByText(/\+.*=/).textContent ?? "";
        const digits = equation.match(/\d+/g)!.map(Number);
        const sum = digits[0]! + digits[1]!;
        await user.type(screen.getByLabelText("answer"), String(sum));
        await user.click(screen.getByRole("button", { name: "Submit" }));
        if (i < 9) {
          await waitFor(
            () => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(),
            { timeout: 2000 },
          );
        }
      }

      await waitFor(
        () => expect(screen.getByRole("button", { name: "Start session" })).toBeInTheDocument(),
        { timeout: 2000 },
      );
    }

    // 20/20 correct at Grade 1 crosses the FAST_PASS_ATTEMPTS floor (024-syllabus-competency-score
    // FR-004, 20 attempts minimum) at >=80%, so Addition now shows Passed on the Grade 1 syllabus.
    await user.click(screen.getByRole("button", { name: "Syllabus" }));
    await user.click(screen.getByRole("button", { name: /Next grade/ }));
    const additionRowAfter = screen
      .getByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" })
      .closest<HTMLElement>(".syllabus-entry")!;
    expect(within(additionRowAfter).getByText("Passed")).toBeInTheDocument();
  }, 30000);

  it("lets a child with existing Grade 1 mastery immediately start a baseline module, and vice versa (017 FR-006/SC-005)", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Switch child" }));
    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for the subjects list to appear
    await waitFor(() => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(), { timeout: 5000 });

    // Build real Grade 1 addition mastery first.
    await goToMathematics(user);
    await user.click(screen.getByRole("button", { name: "Practice" }));
    await openActivityList(user);
    await user.click(screen.getByLabelText("➕ Addition"));
    await user.click(screen.getByRole("button", { name: "Start session" }));
    for (let i = 0; i < 10; i++) {
      const equation = screen.getByText(/\+.*=/).textContent ?? "";
      const digits = equation.match(/\d+/g)!.map(Number);
      const sum = digits[0]! + digits[1]!;
      await user.type(screen.getByLabelText("answer"), String(sum));
      await user.click(screen.getByRole("button", { name: "Submit" }));
      if (i < 9) {
        await waitFor(
          () => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(),
          { timeout: 2000 },
        );
      }
    }
    await waitFor(
      () => expect(screen.getByRole("button", { name: "Start session" })).toBeInTheDocument(),
      { timeout: 2000 },
    );

    // With that Grade 1 mastery now recorded, a baseline module must still be immediately
    // selectable and startable — no prerequisite-completion step, no lock, no extra screen.
    await openActivityList(user);
    await user.click(screen.getByLabelText("🔺 Shape Recognition"));
    await user.click(screen.getByRole("button", { name: "Start session" }));
    expect(screen.getByText("Question 1 of 10")).toBeInTheDocument();
    // A choice-kind question renders tappable options, not the numeric keypad used above.
    expect(screen.queryByLabelText("answer")).not.toBeInTheDocument();

    for (let i = 0; i < 10; i++) {
      // Scoped to the answer-options group so only its buttons are picked up here.
      const optionsGroup = screen.getByRole("group", { name: "answer options" });
      const optionButtons = within(optionsGroup).getAllByRole("button");
      await user.click(optionButtons[0]!);
      if (i < 9) {
        await waitFor(
          () => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(),
          { timeout: 2000 },
        );
      }
    }

    // Symmetrically: with baseline mastery now also recorded, Grade 1 addition is, still,
    // immediately selectable too (it never became unavailable in the first place).
    await waitFor(
      () => expect(screen.getByRole("button", { name: "Start session" })).toBeInTheDocument(),
      { timeout: 2000 },
    );
    await openActivityList(user);
    expect(screen.getByLabelText("➕ Addition")).not.toBeDisabled();
  }, 30000);

  it("keeps two children's mastery fully separate when switching", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Switch child" }));
    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for the panel to close
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Switch kid" })).not.toBeInTheDocument(),
    );

    // 023-persistent-nav-menu (menu-restructure amendment, FR-006/FR-016): once a child is
    // active, add/switch happens via the Switch Kid panel at the top, not inline
    // as part of the Subjects area and not behind a menu popover.
    await user.click(screen.getByRole("button", { name: "Switch child" }));
    await user.type(screen.getByLabelText("Child's name"), "Sam");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for the panel to close
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Switch kid" })).not.toBeInTheDocument(),
    );

    // Alex is active (auto-activated first); switch to Sam and back — neither has practiced
    // anything, so neither shows any mastery tag (spec.md FR-011), in either direction.
    await user.click(screen.getByRole("button", { name: "Switch child" }));
    await user.click(screen.getByRole("button", { name: "Switch to Sam" }));
    expect(screen.queryByText(/%|not enough attempts/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch child" }));
    await user.click(screen.getByRole("button", { name: "Switch to Alex" }));
    expect(screen.queryByText(/%|not enough attempts/i)).not.toBeInTheDocument();
  });

  it("shows the subjects list only once a child is active, and navigates to Mathematics's own page (022-home-subjects-navigation)", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.queryByRole("link", { name: "Mathematics" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch child" }));
    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for the subjects list to appear
    await waitFor(() => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.queryByText("Choose activities to practice")).not.toBeInTheDocument();

    await goToMathematics(user);
    // 025-subject-syllabus-pages (amendment 2): Mathematics's page now opens on Syllabus by
    // default — Practice is reached as the second tab.
    expect(screen.queryByText("Choose activities to practice")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Practice" }));
    expect(screen.getByText("Choose activities to practice")).toBeInTheDocument();
    expect(screen.queryByLabelText("Child's name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    await user.click(screen.getByRole("link", { name: "Home" }));
    expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument();
  });

  describe("shell renders independently of any subject data (029-independent-deployment, T024)", () => {
    // No import-time dependency on packages/exercises/* remains after T015/T017 — this suite
    // proves it by resetting the runtime subject loader to "nothing loaded" and confirming the
    // framework shell's own routes (navigation, profile/child switching, parent area) still
    // render and are usable, independent of any subject.
    beforeEach(() => {
      resetSubjectLoaderForTests();
    });

    afterEach(() => {
      resetSubjectLoaderForTests();
    });

    it("renders navigation and profile switching with no subject loaded", async () => {
      const user = userEvent.setup();
      render(<App />);

      expect(screen.getByRole("button", { name: "Toggle menu" })).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Switch child" }));
      expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
      await user.type(screen.getByLabelText("Child's name"), "Alex");
      await user.click(screen.getByRole("button", { name: "Add child" }));

      await waitFor(() => expect(screen.getByText("Alex")).toBeInTheDocument());
    });

    it("renders the Parent Area route with no subject loaded", async () => {
      const user = userEvent.setup();
      render(<App />);

      await user.click(screen.getByRole("button", { name: "Toggle menu" }));
      await user.click(screen.getByRole("link", { name: "Parent Area" }));
      expect(screen.getByText("Parent Area", { selector: ".app-nav-current-page" })).toBeInTheDocument();
    });
  });
});

/** 027-seo-optimization: contracts/language-routing.contract.md's Test Expectations — a minimal
 *  route tree exercising SubjectPracticePage directly under both `:lang` values, without needing a
 *  full child-creation flow through <App/> for each case. */
function renderSubjectAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/subjects/:subjectId" element={<SubjectPracticePage />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

describe("URL-based language routing (027-seo-optimization)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    createChildProfile(window.localStorage, "Alex");
  });

  it("renders SubjectPracticePage at both /en/subjects/mathematics and /fr/subjects/mathematics", () => {
    const en = renderSubjectAt("/en/subjects/mathematics");
    expect(screen.getByRole("button", { name: "Syllabus" })).toBeInTheDocument();
    en.unmount();

    // 028-french-localization: the Syllabus tab's chrome text is now genuinely translated
    // ("Programme"), superseding this test's original 027-era assumption that French reused the
    // English tab label verbatim.
    renderSubjectAt("/fr/subjects/mathematics");
    expect(screen.getByRole("button", { name: "Programme" })).toBeInTheDocument();
  });

  it("renders /fr/subjects/mathematics successfully with its chrome text now in French (028-french-localization; no 404, spec Edge Case)", () => {
    renderSubjectAt("/fr/subjects/mathematics");
    expect(screen.queryByText(/couldn't be found/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Programme" })).toBeInTheDocument();
  });

  it("redirects a bare legacy path (/subjects/mathematics) to /en/subjects/mathematics, rendering the real page there (FR-012)", async () => {
    window.history.pushState({}, "", "/subjects/mathematics");
    render(<App />);

    // <BareRedirect> issues a client-side <Navigate>, landing on the real /en/subjects/mathematics
    // route — SubjectPracticePage renders there exactly as it would from a direct visit.
    await waitFor(() => expect(window.location.pathname).toBe("/en/subjects/mathematics"));
    expect(screen.getByRole("button", { name: "Syllabus" })).toBeInTheDocument();
  });
});
