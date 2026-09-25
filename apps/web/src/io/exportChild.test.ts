import { createChildProfile, upsertChildProfile } from "@learncoreskills/profiles";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { appendMasterySignal } from "../storage/masterySignals.js";
import { exportChild } from "./exportChild.js";

// jsdom's Blob polyfill has no .text()/.arrayBuffer() — FileReader is the one API this jsdom
// version implements fully enough to read a Blob's content back out in a test.
function readBlobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error as Error);
    reader.readAsText(blob);
  });
}

beforeEach(() => {
  window.localStorage.clear();
  // jsdom does not implement URL.createObjectURL/revokeObjectURL — stub them directly.
  (URL as unknown as { createObjectURL: (blob: Blob) => string }).createObjectURL = vi.fn(
    () => "blob:mock-url",
  );
  (URL as unknown as { revokeObjectURL: (url: string) => void }).revokeObjectURL = vi.fn();
});

describe("exportChild", () => {
  it("downloads a file whose content matches the child's profile and full signal log", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    appendMasterySignal(child.id, {
      competencyId: "math.addition.mental",
      grade: 1,
      correct: true,
      timeMs: 1000,
      timestamp: 123,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
    });

    let capturedBlob: Blob | undefined;
    vi.mocked(URL.createObjectURL).mockImplementation((blob) => {
      capturedBlob = blob as Blob;
      return "blob:mock-url";
    });

    exportChild(child.id);

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");

    const parsed = JSON.parse(await readBlobText(capturedBlob!));
    expect(parsed.schemaVersion).toBe(3);
    expect(parsed.profile).toEqual({
      id: child.id,
      alias: "Alex",
      createdAt: child.createdAt,
      currentGrade: null,
    });
    expect(parsed.masterySignals).toHaveLength(1);
    expect(parsed.masterySignals[0]).toMatchObject({ questionId: "q1" });
  });

  it("throws for a childId with no matching local profile", () => {
    expect(() => exportChild("does-not-exist")).toThrow(/no such child profile/);
  });

  it("falls back to a generic filename for a child with no alias set", () => {
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "", createdAt: 1 });
    const appendChild = vi.spyOn(document.body, "appendChild");

    exportChild("child-1");

    const downloadedAnchor = appendChild.mock.calls[0]?.[0] as HTMLAnchorElement;
    expect(downloadedAnchor.download).toBe("child-export.json");
  });
});
