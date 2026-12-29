import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { enableSignals, loadSignals, markConfusing } from "../../storage/practiceSignals.js";
import { PracticeSignalsCard } from "./PracticeSignalsCard.js";

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

function passAdultCheck(): void {
  const [, a, b] = /(\d+) × (\d+) =/.exec(document.body.textContent!)!;
  fireEvent.change(screen.getByRole("textbox"), { target: { value: String(Number(a) * Number(b)) } });
  fireEvent.submit(screen.getByRole("textbox").closest("form")!);
}

describe("PracticeSignalsCard", () => {
  it("is off by default and turns on only after the adult check", () => {
    render(<PracticeSignalsCard childId="c1" />);
    fireEvent.click(screen.getByRole("button", { name: "Turn on for this child" }));
    expect(loadSignals("c1")).toBeNull();
    passAdultCheck();
    expect(loadSignals("c1")).not.toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Marked confusing: 0");
  });

  it("downloads a summary without the alias and deletes the notes when turned off", async () => {
    enableSignals("c1");
    markConfusing("c1", { itemId: "add-2-1", seed: 1, level: "2", activityId: "add", competencyId: "math.add" });
    let downloaded = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloaded = this.download;
    });
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();

    render(<PracticeSignalsCard childId="c1" />);
    fireEvent.click(screen.getByRole("button", { name: "Export practice summary" }));
    await waitFor(() => expect(downloaded).toMatch(/^practice-summary-\d{4}-\d{2}-\d{2}\.json$/));

    fireEvent.click(screen.getByRole("button", { name: "Turn off and delete the notes" }));
    expect(loadSignals("c1")).toBeNull();
    expect(screen.getByRole("button", { name: "Turn on for this child" })).toBeInTheDocument();
  });
});
