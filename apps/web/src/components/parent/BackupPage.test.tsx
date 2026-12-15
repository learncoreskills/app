import { upsertChildProfile } from "@learncoreskills/profiles";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BackupCryptoError } from "../../backup/crypto.js";
import { GistError } from "../../backup/gistClient.js";

const client = {
  findBackup: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  read: vi.fn(),
  remove: vi.fn(),
};
vi.mock("../../backup/gistClient.js", async (orig) => ({
  ...(await orig<typeof import("../../backup/gistClient.js")>()),
  createGistClient: () => client,
}));
const decryptBackup = vi.fn();
vi.mock("../../backup/crypto.js", async (orig) => ({
  ...(await orig<typeof import("../../backup/crypto.js")>()),
  decryptBackup: (...a: unknown[]) => decryptBackup(...a),
}));
const splitBackupPayload = vi.fn();
vi.mock("../../backup/payload.js", async (orig) => ({
  ...(await orig<typeof import("../../backup/payload.js")>()),
  splitBackupPayload: (...a: unknown[]) => splitBackupPayload(...a),
}));

import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { BackupPage } from "./BackupPage.js";

const TOKEN = "ghp_TOPSECRETTOKEN";
const PASS = "correct horse battery";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.clearAllMocks();
});

function renderPage(lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/parent/backup`]}>
      <Routes>
        <Route
          path="/:lang/parent/backup"
          element={
            <ProfilesProvider>
              <BackupPage />
            </ProfilesProvider>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

async function passGate(user: ReturnType<typeof userEvent.setup>) {
  const label = screen.getByText(/×/).textContent ?? "";
  const m = /(\d+) × (\d+)/.exec(label)!;
  await user.type(screen.getByRole("textbox"), String(Number(m[1]) * Number(m[2])));
  await user.click(screen.getByRole("button"));
}

async function fill(user: ReturnType<typeof userEvent.setup>, pass = PASS, confirm = PASS) {
  await user.click(screen.getByRole("checkbox"));
  const inputs = document.querySelectorAll<HTMLInputElement>("input[type=password]");
  await user.type(inputs[0]!, TOKEN);
  await user.type(inputs[1]!, pass);
  await user.type(inputs[2]!, confirm);
}

function expectNothingPersisted() {
  for (const store of [window.localStorage, window.sessionStorage]) {
    const dump = JSON.stringify({ ...store });
    expect(dump).not.toContain(TOKEN);
    expect(dump).not.toContain(PASS);
  }
}

describe("BackupPage", () => {
  it("blocks the form until the adult check is answered; a wrong answer renews it", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(document.querySelector("input[type=password]")).toBeNull();
    await user.type(screen.getByRole("textbox"), "1");
    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(document.querySelector("input[type=password]")).toBeNull();
    await passGate(user);
    expect(document.querySelectorAll("input[type=password]")).toHaveLength(3);
  });

  it("uses password inputs with autocomplete off and enforces passphrase rules", async () => {
    const user = userEvent.setup();
    renderPage();
    await passGate(user);
    document.querySelectorAll<HTMLInputElement>("input[type=password]").forEach((i) => {
      expect(i.getAttribute("autocomplete")).toBe("off");
    });
    await fill(user, "short", "different");
    expect(screen.getByRole("button", { name: "Back up now" })).toHaveProperty("disabled", true);
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
  });

  it("backs up, clears secrets, and persists nothing", async () => {
    const user = userEvent.setup();
    client.findBackup.mockResolvedValue(null);
    client.create.mockResolvedValue("g1");
    renderPage();
    await passGate(user);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Back up now" }));
    await waitFor(() => expect(screen.getByText("Backup saved.")).toBeTruthy());
    expect(client.create).toHaveBeenCalledTimes(1);
    expect(client.create.mock.calls[0]![1]).not.toContain(PASS);
    document.querySelectorAll<HTMLInputElement>("input[type=password]").forEach((i) => expect(i.value).toBe(""));
    expectNothingPersisted();
  });

  it("shows a generic friendly message for a bad token, without echoing it", async () => {
    const user = userEvent.setup();
    client.findBackup.mockRejectedValue(new GistError("badToken"));
    renderPage();
    await passGate(user);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Back up now" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("did not accept that token");
    expect(alert.textContent).not.toContain(TOKEN);
    expectNothingPersisted();
  });

  it("shows the wrong-passphrase message in French", async () => {
    const user = userEvent.setup();
    client.findBackup.mockResolvedValue("g1");
    client.read.mockResolvedValue("{}");
    decryptBackup.mockRejectedValue(new BackupCryptoError("wrong-passphrase-or-tampered"));
    renderPage("fr");
    await passGate(user);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Restaurer" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Phrase secrète incorrecte");
    expect(alert.textContent).not.toContain(PASS);
  });

  it("shows a summary before import, then the conflict dialog for an existing id", async () => {
    const user = userEvent.setup();
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "Riley", createdAt: 1 });
    client.findBackup.mockResolvedValue("g1");
    client.read.mockResolvedValue("{}");
    decryptBackup.mockResolvedValue("{}");
    splitBackupPayload.mockReturnValue({
      ok: true,
      children: [
        {
          parsed: {
            profile: { id: "child-1", alias: "Riley", createdAt: 1 },
            recentAnswers: [],
            monthlyScores: [],
          },
          mathTips: null,
        },
      ],
    });
    renderPage();
    await passGate(user);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Restore" }));
    expect(await screen.findByText("Riley")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Restore these children" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    expectNothingPersisted();
  });
});
