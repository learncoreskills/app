import { createChildProfile, upsertChildProfile } from "@learncoreskills/profiles";
import { recordAnswer } from "@learncoreskills/progress-store";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
  it("downloads a file whose content matches the child's profile and recent history", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    await recordAnswer({
      childId: child.id,
      subjectId: "number-sense",
      competencyId: "math.addition.mental",
      grade: 1,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
      correct: true,
      timestamp: 123,
    });

    let capturedBlob: Blob | undefined;
    vi.mocked(URL.createObjectURL).mockImplementation((blob) => {
      capturedBlob = blob as Blob;
      return "blob:mock-url";
    });

    await exportChild(child.id);

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");

    const parsed = JSON.parse(await readBlobText(capturedBlob!));
    expect(parsed.schemaVersion).toBe(4);
    expect(parsed.profile).toEqual({
      id: child.id,
      alias: "Alex",
      createdAt: child.createdAt,
      currentGrade: null,
      birthYear: null,
    });
    expect(parsed.recentAnswers).toHaveLength(1);
    expect(parsed.recentAnswers[0]).toMatchObject({ questionId: "q1" });
    expect(parsed.monthlyScores).toHaveLength(1);
  });

  it("throws for a childId with no matching local profile", async () => {
    await expect(exportChild("does-not-exist")).rejects.toThrow(/no such child profile/);
  });

  it("falls back to a generic filename for a child with no alias set", async () => {
    upsertChildProfile(window.localStorage, { id: "child-1", alias: "", createdAt: 1 });
    const appendChild = vi.spyOn(document.body, "appendChild");

    await exportChild("child-1");

    const downloadedAnchor = appendChild.mock.calls[0]?.[0] as HTMLAnchorElement;
    expect(downloadedAnchor.download).toBe("child-export.json");
  });
});
