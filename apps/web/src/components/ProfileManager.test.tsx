import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProfileManager } from "./ProfileManager.js";

beforeEach(() => {
  window.localStorage.clear();
});

describe("ProfileManager", () => {
  it("with zero profiles, only shows the creation form", () => {
    render(
      <ProfileManager profiles={[]} activeChildId={null} onCreate={vi.fn()} onSwitch={vi.fn()} />,
    );
    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("with zero profiles, still shows a school-grade control for the child being created", () => {
    render(
      <ProfileManager profiles={[]} activeChildId={null} onCreate={vi.fn()} onSwitch={vi.fn()} />,
    );
    expect(screen.getByRole("radiogroup", { name: "Grade" })).toBeInTheDocument();
    const options = screen.getAllByRole("radio");
    expect(options.some((o) => o.getAttribute("aria-checked") === "true")).toBe(false);
  });

  it("selecting a grade in the creation form includes it in onCreate", async () => {
    const onCreate = vi.fn();
    const user = userEvent.setup();
    render(
      <ProfileManager profiles={[]} activeChildId={null} onCreate={onCreate} onSwitch={vi.fn()} />,
    );

    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("radio", { name: "G3" }));
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).toHaveBeenCalledWith("Alex", 3);
  });

  it("resets the creation form's grade selection after creating a child", async () => {
    const user = userEvent.setup();
    render(
      <ProfileManager profiles={[]} activeChildId={null} onCreate={vi.fn()} onSwitch={vi.fn()} />,
    );

    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("radio", { name: "G3" }));
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(screen.getByRole("radio", { name: "G3" })).toHaveAttribute("aria-checked", "false");
  });

  it("shows each child's current grade next to their profile", () => {
    const { container } = render(
      <ProfileManager
        profiles={[
          { id: "1", alias: "Alex", createdAt: 0, currentGrade: 3 },
          { id: "2", alias: "Sam", createdAt: 1, currentGrade: "P" },
        ]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    const badges = Array.from(container.querySelectorAll(".profile-grade-badge")).map(
      (badge) => badge.textContent,
    );
    expect(badges).toEqual(["G3", "P"]);
  });

  it("shows a fallback next to a child with no grade set yet", () => {
    const { container } = render(
      <ProfileManager
        profiles={[{ id: "1", alias: "Alex", createdAt: 0 }]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    expect(container.querySelector(".profile-grade-badge")?.textContent).toBe("No grade set");
  });

  it("never shows a per-topic grade control anywhere in profile management", () => {
    render(
      <ProfileManager
        profiles={[{ id: "1", alias: "Alex", createdAt: 0 }]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    // Exactly one grade control (the school-grade GradeSelector) — never one per topic.
    expect(screen.getAllByRole("radiogroup")).toHaveLength(1);
  });

  it("has no payment/upgrade text anywhere", () => {
    render(
      <ProfileManager
        profiles={[{ id: "1", alias: "Alex", createdAt: 0 }]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.queryByText(/pay|upgrade|subscri|premium|\$/i)).not.toBeInTheDocument();
  });

  it("calls onCreate with the entered alias", async () => {
    const onCreate = vi.fn();
    const user = userEvent.setup();
    render(
      <ProfileManager profiles={[]} activeChildId={null} onCreate={onCreate} onSwitch={vi.fn()} />,
    );

    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    expect(onCreate).toHaveBeenCalledWith("Alex");
  });

  it("calls onSwitch when selecting a non-active existing profile", async () => {
    const onSwitch = vi.fn();
    const user = userEvent.setup();
    render(
      <ProfileManager
        profiles={[
          { id: "1", alias: "Alex", createdAt: 0 },
          { id: "2", alias: "Sam", createdAt: 1 },
        ]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={onSwitch}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Switch to Sam" }));

    expect(onSwitch).toHaveBeenCalledWith("2");
  });
});
