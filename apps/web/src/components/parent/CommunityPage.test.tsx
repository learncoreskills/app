import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getJoin, saveJoin } from "../../community/store.js";
import { siteConfig } from "../../config/siteConfig.js";
import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { CommunityPage } from "./CommunityPage.js";

const on = { ...siteConfig, communityEnabled: true };
const load = vi.fn<typeof fetch>();
let child = "";

beforeEach(() => {
  window.localStorage.clear();
  child = createChildProfile(window.localStorage, "Alex").id;
  load.mockReset();
  load.mockImplementation(async (url, init) => {
    if (init?.method === "DELETE") return new Response(null, { status: 204 });
    if (init?.method === "POST") return new Response(JSON.stringify({ playerId: "p1", nickname: "Nova Panda 12" }), { status: 201 });
    if (String(url).endsWith("/countries")) return new Response(JSON.stringify([{ country: "FR", players: 1, totalCards: 2 }]));
    return new Response(JSON.stringify({ top: [{ nickname: "Luna Koala 20", country: "FR", totalCards: 2 }], me: { rank: 3 } }));
  });
  vi.stubGlobal("fetch", load);
});
afterEach(() => vi.unstubAllGlobals());

const open = (config = on) =>
  render(
    <MemoryRouter>
      <ProfilesProvider>
        <CommunityPage config={config} />
      </ProfilesProvider>
    </MemoryRouter>,
  );

async function passAdultCheck(): Promise<void> {
  const [a, b] = screen.getByText(/×/).textContent!.match(/\d+/g)!.map(Number);
  await userEvent.type(screen.getByRole("textbox"), String(a! * b!));
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
}

describe("CommunityPage", () => {
  it("says it is not open while the feature is off", () => {
    open(siteConfig);
    expect(screen.getByText(/not open yet/)).toBeInTheDocument();
    expect(load).not.toHaveBeenCalled();
  });

  it("asks an adult to agree before joining, then shows the nickname and ranks, and lets them leave", async () => {
    open();
    await passAdultCheck();
    const button = screen.getByRole("button", { name: "Join with Alex" });
    expect(button).toBeDisabled();
    expect(load).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(button);
    expect(await screen.findByText(/Nova Panda 12/)).toBeInTheDocument();
    expect(await screen.findByText("Your place: 3")).toBeInTheDocument();
    expect(getJoin(child)?.playerId).toBe("p1");

    await userEvent.click(screen.getByRole("button", { name: "Leave the community" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, leave and delete" }));
    await waitFor(() => expect(screen.getByText(/has been deleted/)).toBeInTheDocument());
    expect(getJoin(child)).toBeNull();
  });

  it("stays usable when the service is down", async () => {
    load.mockRejectedValue(new TypeError("offline"));
    saveJoin(child, { playerId: "p1", nickname: "Nova Panda 12", country: "FR", sent: [] });
    open();
    await passAdultCheck();
    expect(screen.getByText(/Nova Panda 12/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
