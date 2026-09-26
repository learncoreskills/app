import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  loadSubject,
  resetSubjectLoaderForTests,
  seedSubjectForTests,
} from "../domain/session/subjectLoader.js";
import { BuildInfo } from "./BuildInfo.js";

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as Response;
}

afterEach(() => {
  resetSubjectLoaderForTests();
  vi.unstubAllGlobals();
});

describe("BuildInfo", () => {
  it("renders only the shell build line when no subjectId prop is given (regression, SC-002)", () => {
    render(<BuildInfo />);

    expect(screen.getByText(`Build ${__BUILD_DATE__}`)).toBeInTheDocument();
    expect(screen.queryByText(/^module:/)).not.toBeInTheDocument();
  });

  it("renders only the shell build line when subjectId is provided but getLoadedSubjectManifest returns undefined (still loading/failed)", () => {
    render(<BuildInfo subjectId="unloaded-subject" />);

    expect(screen.getByText(`Build ${__BUILD_DATE__}`)).toBeInTheDocument();
    expect(screen.queryByText(/^module:/)).not.toBeInTheDocument();
  });

  it("renders both lines in the exact format when subjectId is ready with a valid builtAt", async () => {
    const manifest = {
      subjectId: "ready-subject",
      contractVersion: "0.1.0",
      entryUrl:
        "data:text/javascript,export default () => ({ subjectId: 'ready-subject', competencies: [], plugins: [], register: () => {} })",
      displayName: "Ready Subject",
      competencyIds: [],
      builtAt: "2026-09-12T00:00:00.000Z",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(manifest)),
    );
    await loadSubject("ready-subject");

    render(<BuildInfo subjectId="ready-subject" />);

    expect(screen.getByText(`Build ${__BUILD_DATE__}`)).toBeInTheDocument();
    expect(
      screen.getByText(
        (text) => text === "module: Ready Subject 20260912  build: 20260912",
        { normalizer: (s) => s },
      ),
    ).toBeInTheDocument();
  });

  it("renders module line with display name only (no date, no build: segment) when builtAt is malformed", async () => {
    const manifest = {
      subjectId: "malformed-date-subject",
      contractVersion: "0.1.0",
      entryUrl:
        "data:text/javascript,export default () => ({ subjectId: 'malformed-date-subject', competencies: [], plugins: [], register: () => {} })",
      displayName: "Malformed Date Subject",
      competencyIds: [],
      builtAt: "not-a-date",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(manifest)),
    );
    await loadSubject("malformed-date-subject");

    render(<BuildInfo subjectId="malformed-date-subject" />);

    expect(screen.getByText(`Build ${__BUILD_DATE__}`)).toBeInTheDocument();
    expect(screen.getByText("module: Malformed Date Subject")).toBeInTheDocument();
    expect(screen.queryByText(/build:/)).not.toBeInTheDocument();
  });

  it("renders only the shell build line for a subject seeded via seedSubjectForTests (no manifest attached)", () => {
    seedSubjectForTests("seeded-subject", {
      subjectId: "seeded-subject",
      competencies: [],
      plugins: [],
      register: () => {},
    });

    render(<BuildInfo subjectId="seeded-subject" />);

    expect(screen.getByText(`Build ${__BUILD_DATE__}`)).toBeInTheDocument();
    expect(screen.queryByText(/^module:/)).not.toBeInTheDocument();
  });
});
