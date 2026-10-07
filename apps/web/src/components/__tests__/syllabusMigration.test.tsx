import { createChildProfile } from "@learncoreskills/profiles";
import { syllabus } from "@learncoreskills/subject-math";
import { render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { resetMathExercisesForTests } from "../../content/prerenderMathExercises.js";
import { LEGACY_SKILL_REDIRECTS } from "../../domain/curriculum/legacyRedirects.js";
import { legacyMathematicsRedirect, skillUrlSlug } from "../../domain/curriculum/subjectPaths.js";
import { mathTopicIdsForTier, mathTopics } from "../../domain/curriculum/topics.js";
import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { allRoutes } from "../../seo/routes.js";
import { seedMathSyllabusForTests } from "../../seo/seedTopicsForTests.js";
import { SubjectPracticePage } from "../SubjectPracticePage.js";

function Probe() {
  return <output data-testid="pathname">{useLocation().pathname}</output>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/:subjectId/:grade" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic/:skill" element={<SubjectPracticePage />} />
        </Routes>
        <Probe />
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  createChildProfile(window.localStorage, "Alex");
});
afterEach(() => resetMathExercisesForTests());

describe("detailed syllabus in the app (057 T024)", () => {
  it("has routes for K and G6, in both languages, down to a skill page", () => {
    seedMathSyllabusForTests();
    const routes = allRoutes();
    for (const grade of ["k", "g6"]) {
      for (const lang of ["en", "fr"]) {
        expect(routes.some((r) => r.kind === "subjectGrade" && r.path === `/mathematics/${grade}` && r.lang === lang)).toBe(true);
      }
      expect(routes.some((r) => r.kind === "syllabusEntry" && r.path.startsWith(`/mathematics/${grade}/`))).toBe(true);
    }
  });

  it("offers the 16 topics", () => {
    expect(mathTopics()).toHaveLength(16);
  });

  it("hides a topic that has no skill at the level (Chance at K), and shows it where it has some", async () => {
    expect(mathTopicIdsForTier("K")).not.toContain("prb");
    expect(mathTopicIdsForTier("G1")).toContain("prb");

    renderAt("/en/mathematics/k");
    expect(await screen.findByRole("link", { name: /Number sense/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Chance/ })).not.toBeInTheDocument();
  });

  it("shows no English text in French: title and description are French for every skill", async () => {
    for (const skill of syllabus.skills) {
      expect(skill.title.fr, skill.id).not.toBe("");
      expect(skill.title.fr, skill.id).not.toBe(skill.title.en);
      expect(skill.description.fr, skill.id).not.toBe(skill.description.en);
    }
    renderAt("/fr/mathematics/k/geo");
    const geo = syllabus.skills.filter((s) => s.level === "K" && s.topic === "GEO");
    expect(await screen.findByText(geo[0]!.description.fr, { selector: ".syllabus-entry-description" })).toBeInTheDocument();
    for (const skill of geo) {
      expect(screen.queryByText(skill.description.en, { selector: ".syllabus-entry-description" })).not.toBeInTheDocument();
    }
  });

  it("wraps the longest French description inside its row instead of overflowing", async () => {
    const longest = [...syllabus.skills].sort((a, b) => b.description.fr.length - a.description.fr.length)[0]!;
    renderAt(`/fr/mathematics/${longest.level.toLowerCase()}/${longest.topic.toLowerCase()}`);
    const description = await screen.findByText(longest.description.fr, { selector: ".syllabus-entry-description" });
    expect(description.className).toMatchInlineSnapshot(`"syllabus-entry-description"`);
    expect(description.closest("li")?.className).toMatchInlineSnapshot(`"syllabus-entry"`);
    const css = readFileSync(resolve(process.cwd(), "src/App.css"), "utf8");
    const rule = /\.syllabus-entry-description\s*\{[^}]*\}/.exec(css)?.[0] ?? "";
    expect(rule).toMatch(/overflow-wrap:\s*anywhere/);
  });

  describe("legacy URLs", () => {
    it("sends every generated skill redirect to an existing skill page", () => {
      const paths = new Set(syllabus.skills.map((s) => `${s.level.toLowerCase()}/${s.topic.toLowerCase()}/${skillUrlSlug(s)}`));
      for (const [from, to] of Object.entries(LEGACY_SKILL_REDIRECTS)) expect(paths.has(to), `${from} -> ${to}`).toBe(true);
    });

    it("gives every skill a slug without its id, unique within its level and topic", () => {
      const seen = new Set<string>();
      for (const s of syllabus.skills) {
        const path = `${s.level}/${s.topic}/${skillUrlSlug(s)}`;
        expect(path, s.id).not.toMatch(/\/(?:k|g[1-6])-[a-z]+-\d+(?:-|$)/);
        expect(seen.has(path), path).toBe(false);
        seen.add(path);
      }
    });

    it("drops the id prefix from older skill URLs, keeping any activities tail", () => {
      expect(legacyMathematicsRedirect("k/ns/k-ns-5-zero-means-none")).toBe("k/ns/zero-means-none");
      expect(legacyMathematicsRedirect("g3/op/g3-op-1-add-within-1000/activities/x")).toBe("g3/op/add-within-1000/activities/x");
      expect(legacyMathematicsRedirect("k/ns/zero-means-none")).toBeUndefined();
    });

    it("redirects /mathematics/p to K and an old p topic to its new topic", () => {
      expect(legacyMathematicsRedirect("p")).toBe("k");
      expect(legacyMathematicsRedirect("p/numbers")).toBe("k/ns");
    });

    it("lands a legacy /mathematics/p/... URL on level K in the app", async () => {
      renderAt("/en/mathematics/p/numbers");
      await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/k/ns"));
    });
  });
});
