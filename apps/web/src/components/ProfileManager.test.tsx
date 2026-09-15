import { createChildProfile } from "@learncoreskills/profiles";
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

  it("with no active child, shows no school-grade control (nothing to set it for yet)", () => {
    render(
      <ProfileManager profiles={[]} activeChildId={null} onCreate={vi.fn()} onSwitch={vi.fn()} />,
    );
    expect(screen.queryByRole("radiogroup", { name: "Grade" })).not.toBeInTheDocument();
  });

  it("with an active child and no school grade set, shows the school-grade control with nothing selected", () => {
    render(
      <ProfileManager
        profiles={[{ id: "1", alias: "Alex", createdAt: 0 }]}
        activeChildId="1"
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.getByText("Set your child's current grade to see their progression chart:")).toBeInTheDocument();
    const options = screen.getAllByRole("radio");
    expect(options.some((o) => o.getAttribute("aria-checked") === "true")).toBe(false);
  });

  it("selecting a school grade persists it and shows it pre-filled on the next render", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    const { rerender } = render(
      <ProfileManager
        profiles={[child]}
        activeChildId={child.id}
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("radio", { name: "G3" }));
    expect(screen.getByRole("radio", { name: "G3" })).toHaveAttribute("aria-checked", "true");

    rerender(
      <ProfileManager
        profiles={[child]}
        activeChildId={child.id}
        onCreate={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: "G3" })).toHaveAttribute("aria-checked", "true");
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
