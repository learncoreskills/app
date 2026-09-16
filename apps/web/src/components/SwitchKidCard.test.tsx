import type { ChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SwitchKidCard } from "./SwitchKidCard.js";

function makeChild(id: string, alias: string): ChildProfile {
  return { id, alias, createdAt: 1, currentGrade: null };
}

describe("SwitchKidCard", () => {
  it("renders as a card with id=switch-kid, matching the Subjects card pattern", () => {
    const { container } = render(
      <SwitchKidCard
        profiles={[makeChild("1", "Alex")]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );

    const root = container.querySelector("#switch-kid");
    expect(root).not.toBeNull();
    expect(root).toHaveClass("card");
  });

  it('shows "Add your first child" when no profiles exist yet', () => {
    render(<SwitchKidCard profiles={[]} activeChildId={null} onCreate={vi.fn()} onSwitch={vi.fn()} />);
    expect(screen.getByText("Add your first child")).toBeInTheDocument();
  });

  it('shows "Switch kid" once at least one profile exists', () => {
    render(
      <SwitchKidCard
        profiles={[makeChild("1", "Alex")]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.getByText("Switch kid")).toBeInTheDocument();
  });

  it("offers 'switch to' for every non-active child and marks the active one", () => {
    const profiles = [makeChild("1", "Alex"), makeChild("2", "Sam")];
    render(<SwitchKidCard profiles={profiles} activeChildId="1" onCreate={vi.fn()} onSwitch={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Switch to Sam" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Switch to Alex" })).not.toBeInTheDocument();
    expect(screen.getByText("(active)")).toBeInTheDocument();
  });

  it("calls onSwitch when an existing child is chosen", async () => {
    const user = userEvent.setup();
    const onSwitch = vi.fn();
    render(
      <SwitchKidCard
        profiles={[makeChild("1", "Alex"), makeChild("2", "Sam")]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={onSwitch}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Switch to Sam" }));

    expect(onSwitch).toHaveBeenCalledWith("2");
  });

  it("requires a non-empty alias before creating a new child", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(
      <SwitchKidCard profiles={[makeChild("1", "Alex")]} activeChildId="1" onCreate={onCreate} onSwitch={vi.fn()} />,
    );

    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).not.toHaveBeenCalled();
  });

  it("rejects a whitespace-only alias", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(
      <SwitchKidCard profiles={[makeChild("1", "Alex")]} activeChildId="1" onCreate={onCreate} onSwitch={vi.fn()} />,
    );

    await user.type(screen.getByLabelText("Child's name"), "   ");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).not.toHaveBeenCalled();
  });

  it("selecting a grade in the creation form includes it in onCreate", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(
      <SwitchKidCard profiles={[makeChild("1", "Alex")]} activeChildId="1" onCreate={onCreate} onSwitch={vi.fn()} />,
    );

    await user.type(screen.getByLabelText("Child's name"), "Riley");
    await user.selectOptions(screen.getByLabelText("Grade"), "3");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).toHaveBeenCalledWith("Riley", 3);
  });

  it("shows each child's current grade badge, with a fallback for no grade set", () => {
    const { container } = render(
      <SwitchKidCard
        profiles={[
          { id: "1", alias: "Alex", createdAt: 0, currentGrade: 3 },
          { id: "2", alias: "Sam", createdAt: 1, currentGrade: "P" },
          { id: "3", alias: "Riley", createdAt: 2, currentGrade: null },
        ]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );

    const badges = Array.from(container.querySelectorAll(".profile-grade-badge")).map(
      (badge) => badge.textContent,
    );
    expect(badges).toEqual(["G3", "P", "No grade set"]);
  });

  it("calls onCreate when a new child is added", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(
      <SwitchKidCard profiles={[makeChild("1", "Alex")]} activeChildId="1" onCreate={onCreate} onSwitch={vi.fn()} />,
    );

    await user.type(screen.getByLabelText("Child's name"), "Riley");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).toHaveBeenCalledWith("Riley");
  });

  it("still offers the add-a-new-child path when there is only the active child to switch from", () => {
    render(
      <SwitchKidCard profiles={[makeChild("1", "Alex")]} activeChildId="1" onCreate={vi.fn()} onSwitch={vi.fn()} />,
    );

    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add child" })).toBeInTheDocument();
  });

  it("still offers the add-a-new-child path when no profiles exist at all (first-time user)", () => {
    render(<SwitchKidCard profiles={[]} activeChildId={null} onCreate={vi.fn()} onSwitch={vi.fn()} />);

    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add child" })).toBeInTheDocument();
  });
});
