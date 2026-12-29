import type { ChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { birthYearForGrade } from "../testBirthYear.js";
import { SwitchKidCard, type SwitchKidCardProps } from "./SwitchKidCard.js";

function makeChild(id: string, alias: string): ChildProfile {
  return { id, alias, createdAt: 1, currentGrade: null };
}

/** `SwitchKidCard` calls `useTranslation()` (needs router `:lang` context). */
function renderCard(props: SwitchKidCardProps, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/`]}>
      <Routes>
        <Route path="/:lang/*" element={<SwitchKidCard {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("SwitchKidCard", () => {
  it("renders as a card with id=switch-kid, matching the Subjects card pattern", () => {
    const { container } = renderCard({
      profiles: [makeChild("1", "Alex")],
      activeChildId: "1",
      onCreate: vi.fn(),
      onSwitch: vi.fn(),
    });

    const root = container.querySelector("#switch-kid");
    expect(root).not.toBeNull();
    expect(root).toHaveClass("card");
  });

  it("lets the kid pick a picture by clicking their icon", async () => {
    const onSetAvatar = vi.fn();
    renderCard({
      profiles: [makeChild("1", "Alex")],
      activeChildId: "1",
      onCreate: vi.fn(),
      onSwitch: vi.fn(),
      onSetAvatar,
    });

    await userEvent.click(screen.getByRole("button", { name: "Change Alex's picture" }));
    await userEvent.click(screen.getByRole("button", { name: "🦊" }));

    expect(onSetAvatar).toHaveBeenCalledWith("1", "🦊");
    expect(screen.queryByRole("group", { name: "Choose a picture" })).not.toBeInTheDocument();
  });

  it('shows "Add your first child" when no profiles exist yet', () => {
    renderCard({ profiles: [], activeChildId: null, onCreate: vi.fn(), onSwitch: vi.fn() });
    expect(screen.getByText("Add your first child")).toBeInTheDocument();
  });

  it('shows "Switch kid" once at least one profile exists', () => {
    renderCard({
      profiles: [makeChild("1", "Alex")],
      activeChildId: "1",
      onCreate: vi.fn(),
      onSwitch: vi.fn(),
    });
    expect(screen.getByText("Switch kid")).toBeInTheDocument();
  });

  it("offers 'switch to' for every non-active child and marks the active one", () => {
    const profiles = [makeChild("1", "Alex"), makeChild("2", "Sam")];
    renderCard({ profiles: profiles, activeChildId: "1", onCreate: vi.fn(), onSwitch: vi.fn() });

    expect(screen.getByRole("button", { name: "Switch to Sam" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Switch to Alex" })).not.toBeInTheDocument();
    expect(screen.getByText("(active)")).toBeInTheDocument();
  });

  it("calls onSwitch when an existing child is chosen", async () => {
    const user = userEvent.setup();
    const onSwitch = vi.fn();
    renderCard({
      profiles: [makeChild("1", "Alex"), makeChild("2", "Sam")],
      activeChildId: "1",
      onCreate: vi.fn(),
      onSwitch: onSwitch,
    });

    await user.click(screen.getByRole("button", { name: "Switch to Sam" }));

    expect(onSwitch).toHaveBeenCalledWith("2");
  });

  it("requires a non-empty alias before creating a new child", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderCard({ profiles: [makeChild("1", "Alex")], activeChildId: "1", onCreate: onCreate, onSwitch: vi.fn() });

    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).not.toHaveBeenCalled();
  });

  it("rejects a whitespace-only alias", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderCard({ profiles: [makeChild("1", "Alex")], activeChildId: "1", onCreate: onCreate, onSwitch: vi.fn() });

    await user.type(screen.getByLabelText("Child's name"), "   ");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).not.toHaveBeenCalled();
  });

  it("rejects an invalid birth year with a message and does not call onCreate", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderCard({ profiles: [], activeChildId: null, onCreate, onSwitch: vi.fn() });

    await user.type(screen.getByLabelText("Child's name"), "Riley");
    await user.type(screen.getByLabelText("Year of birth"), "1850");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("typing a birth year in the creation form includes it in onCreate", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderCard({ profiles: [makeChild("1", "Alex")], activeChildId: "1", onCreate: onCreate, onSwitch: vi.fn() });

    await user.type(screen.getByLabelText("Child's name"), "Riley");
    await user.type(screen.getByLabelText("Year of birth"), String(birthYearForGrade(3)));
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).toHaveBeenCalledWith("Riley", birthYearForGrade(3));
  });

  it("shows each child's current grade badge, with a fallback for no grade set", () => {
    const { container } = renderCard({
      profiles: [
        { id: "1", alias: "Alex", createdAt: 0, currentGrade: 3 },
        { id: "2", alias: "Sam", createdAt: 1, currentGrade: "P" },
        { id: "3", alias: "Riley", createdAt: 2, currentGrade: null },
      ],
      activeChildId: "1",
      onCreate: vi.fn(),
      onSwitch: vi.fn(),
    });

    const badges = Array.from(container.querySelectorAll(".profile-grade-badge")).map(
      (badge) => badge.textContent,
    );
    expect(badges).toEqual(["G3", "P", "No grade set"]);
  });

  it("calls onCreate when a new child is added", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderCard({ profiles: [makeChild("1", "Alex")], activeChildId: "1", onCreate: onCreate, onSwitch: vi.fn() });

    await user.type(screen.getByLabelText("Child's name"), "Riley");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).toHaveBeenCalledWith("Riley");
  });

  it("still offers the add-a-new-child path when there is only the active child to switch from", () => {
    renderCard({ profiles: [makeChild("1", "Alex")], activeChildId: "1", onCreate: vi.fn(), onSwitch: vi.fn() });

    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add child" })).toBeInTheDocument();
  });

  it("still offers the add-a-new-child path when no profiles exist at all (first-time user)", () => {
    renderCard({ profiles: [], activeChildId: null, onCreate: vi.fn(), onSwitch: vi.fn() });

    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add child" })).toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it('shows "Ajoutez votre premier enfant" when no profiles exist yet', () => {
      renderCard({ profiles: [], activeChildId: null, onCreate: vi.fn(), onSwitch: vi.fn() }, "fr");
      expect(screen.getByText("Ajoutez votre premier enfant")).toBeInTheDocument();
    });

    it("renders the switch-kid heading, form labels, active badge, and switch-to button in French", () => {
      renderCard(
        {
          profiles: [makeChild("1", "Alex"), makeChild("2", "Sam")],
          activeChildId: "1",
          onCreate: vi.fn(),
          onSwitch: vi.fn(),
        },
        "fr",
      );

      expect(screen.getByText("Changer d'enfant")).toBeInTheDocument();
      expect(screen.getByText("(actif)")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Passer à Sam" })).toBeInTheDocument();
      expect(screen.getByLabelText("Prénom de l'enfant")).toBeInTheDocument();
      expect(screen.getByLabelText("Année de naissance")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Ajouter l'enfant" })).toBeInTheDocument();
    });

    it("shows the French no-grade-set fallback badge", () => {
      const { container } = renderCard(
        {
          profiles: [{ id: "1", alias: "Riley", createdAt: 0, currentGrade: null }],
          activeChildId: "1",
          onCreate: vi.fn(),
          onSwitch: vi.fn(),
        },
        "fr",
      );

      const badge = container.querySelector(".profile-grade-badge");
      expect(badge?.textContent).toBe("Aucun niveau défini");
    });
  });
});
