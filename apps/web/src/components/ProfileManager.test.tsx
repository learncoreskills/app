import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ProfileManager } from "./ProfileManager.js";

describe("ProfileManager", () => {
  it("with zero profiles, only shows the creation form", () => {
    render(
      <ProfileManager profiles={[]} activeChildId={null} onCreate={vi.fn()} onSwitch={vi.fn()} />,
    );
    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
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
