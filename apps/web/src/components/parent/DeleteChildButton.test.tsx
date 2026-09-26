import { createChildProfile, listChildProfiles } from "@learncoreskills/profiles";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { ParentArea } from "./ParentArea.js";

beforeEach(() => {
  window.localStorage.clear();
});

function renderParentArea() {
  return render(
    <MemoryRouter>
      <ProfilesProvider>
        <ParentArea />
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

describe("DeleteChildButton", () => {
  it("asks for confirmation naming the child and deletes nothing yet", () => {
    createChildProfile(window.localStorage, "Alex");
    renderParentArea();

    fireEvent.click(screen.getByRole("button", { name: "Delete this child" }));

    expect(screen.getByRole("dialog")).toHaveTextContent("Delete Alex");
    expect(listChildProfiles(window.localStorage)).toHaveLength(1);
  });

  it("keeps the child when cancelled", () => {
    createChildProfile(window.localStorage, "Alex");
    renderParentArea();

    fireEvent.click(screen.getByRole("button", { name: "Delete this child" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(listChildProfiles(window.localStorage)).toHaveLength(1);
  });

  it("removes the child once confirmed and shows the no-active-child state", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderParentArea();

    fireEvent.click(screen.getByRole("button", { name: "Delete this child" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, delete permanently" }));

    await waitFor(() => expect(screen.getByText(/No active child profile yet/)).toBeInTheDocument());
    expect(listChildProfiles(window.localStorage)).toHaveLength(0);
  });
});
