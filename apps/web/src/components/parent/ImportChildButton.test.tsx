import { listChildProfiles, upsertChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ImportChildButton } from "./ImportChildButton.js";

beforeEach(() => {
  window.localStorage.clear();
});

function jsonFile(content: string, name = "export.json"): File {
  return new File([content], name, { type: "application/json" });
}

const validExportContent = JSON.stringify({
  schemaVersion: 1,
  exportedAt: 1000,
  profile: { id: "child-1", alias: "Riley", createdAt: 500 },
  masterySignals: [],
});

describe("ImportChildButton", () => {
  it("clicking the visible button opens the native file picker", async () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<ImportChildButton onImported={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Import a child's data" }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("resolving a conflict from within ImportChildButton clears the dialog and calls onImported", async () => {
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "Old Alias", createdAt: 1 });
    const onImported = vi.fn();
    const user = userEvent.setup();
    render(<ImportChildButton onImported={onImported} />);

    const input = screen.getByLabelText("Import a child export file");
    await user.upload(input, jsonFile(validExportContent));
    await screen.findByRole("dialog");

    await user.click(screen.getByRole("button", { name: "Replace this profile's data" }));

    expect(onImported).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("imports a clean file and calls onImported", async () => {
    const onImported = vi.fn();
    const user = userEvent.setup();
    render(<ImportChildButton onImported={onImported} />);

    const input = screen.getByLabelText("Import a child export file");
    await user.upload(input, jsonFile(validExportContent));

    expect(onImported).toHaveBeenCalledTimes(1);
    expect(listChildProfiles(window.localStorage)).toHaveLength(1);
  });

  it("shows an error message for an invalid file, without calling onImported", async () => {
    const onImported = vi.fn();
    const user = userEvent.setup();
    render(<ImportChildButton onImported={onImported} />);

    const input = screen.getByLabelText("Import a child export file");
    await user.upload(input, jsonFile("not json"));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(onImported).not.toHaveBeenCalled();
  });

  it("shows a specific message for unreadable content, not a generic error", async () => {
    const onImported = vi.fn();
    const user = userEvent.setup();
    render(<ImportChildButton onImported={onImported} />);

    const input = screen.getByLabelText("Import a child export file");
    await user.upload(input, jsonFile("not json at all {{{"));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't be read/);
  });

  it("shows a specific message for a well-formed but unrelated JSON file", async () => {
    const user = userEvent.setup();
    render(<ImportChildButton onImported={vi.fn()} />);

    const input = screen.getByLabelText("Import a child export file");
    await user.upload(input, jsonFile(JSON.stringify({ hello: "world" })));

    expect(await screen.findByRole("alert")).toHaveTextContent(/isn't a valid child export/);
  });

  it("shows a specific message for a file exported by a newer app version", async () => {
    const user = userEvent.setup();
    render(<ImportChildButton onImported={vi.fn()} />);

    const newerFile = JSON.stringify({
      schemaVersion: 999,
      exportedAt: 1,
      profile: { id: "child-1", alias: "Riley", createdAt: 500 },
      masterySignals: [],
    });
    const input = screen.getByLabelText("Import a child export file");
    await user.upload(input, jsonFile(newerFile));

    expect(await screen.findByRole("alert")).toHaveTextContent(/newer version of the app/);
  });

  it("shows a conflict dialog instead of writing, when the profile id already exists", async () => {
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "Old Alias", createdAt: 1 });
    const onImported = vi.fn();
    const user = userEvent.setup();
    render(<ImportChildButton onImported={onImported} />);

    const input = screen.getByLabelText("Import a child export file");
    await user.upload(input, jsonFile(validExportContent));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(onImported).not.toHaveBeenCalled();
    expect(listChildProfiles(window.localStorage)).toEqual([
      { id: "child-1", alias: "Old Alias", createdAt: 1 },
    ]);
  });
});
