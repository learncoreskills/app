import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { siteConfig } from "../../config/siteConfig.js";
import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { GUEST_ID } from "../../storage/guest.js";
import { befriend, deleteQuest, getQuest, updateQuest } from "../../storage/quest.js";
import { AdminFriendsPage } from "./AdminFriendsPage.js";

const page = (adminEnabled: boolean) =>
  render(
    <MemoryRouter>
      <ProfilesProvider>
        <AdminFriendsPage config={{ ...siteConfig, adminEnabled }} />
      </ProfilesProvider>
    </MemoryRouter>,
  );

describe("admin: friends", () => {
  afterEach(() => deleteQuest(GUEST_ID));

  it("lists the friends and deletes one", async () => {
    updateQuest(GUEST_ID, (q) => befriend(befriend(q, "tizon", 3), "zwip", 1));
    page(true);
    await userEvent.setup().click(screen.getByRole("button", { name: "Delete Tizon" }));
    expect(getQuest(GUEST_ID)).toMatchObject({ friends: ["zwip"], crew: ["zwip"], friendLooks: {} });
    expect(getQuest(GUEST_ID).friendLooks).not.toHaveProperty("tizon");
    expect(screen.queryByRole("button", { name: "Delete Tizon" })).not.toBeInTheDocument();
  });

  it("is not there when turned off", () => {
    page(false);
    expect(screen.queryByText("Admin: friends")).not.toBeInTheDocument();
  });
});
