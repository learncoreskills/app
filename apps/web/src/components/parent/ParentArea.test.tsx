import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { ParentArea } from "./ParentArea.js";

beforeEach(() => {
  window.localStorage.clear();
});

describe("ParentArea", () => {
  it("shows a create-a-profile-first state when there is no active child", () => {
    render(
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea />
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText(/No active child profile yet/)).toBeInTheDocument();
  });

  it("still offers import with zero existing profiles (restoring onto a fresh device)", () => {
    render(
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea />
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Import a child export file")).toBeInTheDocument();
  });

  it("shows the advancement report, export, and import when a child is active", () => {
    createChildProfile(window.localStorage, "Alex");
    render(
      <MemoryRouter>
        <ProfilesProvider>
          <ParentArea />
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("Advancement Report")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export this child's data" })).toBeInTheDocument();
    expect(screen.getByLabelText("Import a child export file")).toBeInTheDocument();
    expect(screen.queryByText(/No active child profile yet/)).not.toBeInTheDocument();
  });
});
