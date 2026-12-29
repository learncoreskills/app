import { describe, expect, it } from "vitest";

import type { SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { subjectLabelFor, urlSlugForRow, type SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";
import type { RouteDescriptor } from "./types.js";
import { subjectPageBodyHtml, type SubjectPageContext } from "./prerenderSubjectBody.js";

const SUBJECT = "science";
const GRADE = "G1" as SkillsFrameworkTier;
const ROW = { id: "count-to-10", label: "Count to 10 & beyond", statusLabel: "Reference" } as SyllabusRow;
const ENTRY_PATH = `/${SUBJECT}/g1/${urlSlugForRow(ROW)}`;
const ACTIVITY_PATH = `${ENTRY_PATH}/activities/counting-game`;

const routes: RouteDescriptor[] = [
  { path: `/${SUBJECT}`, lang: "en", kind: "subject", sourceId: SUBJECT } as RouteDescriptor,
  {
    path: `/${SUBJECT}/g1`, lang: "en", kind: "subjectGrade", sourceId: SUBJECT,
    subjectId: SUBJECT, grade: GRADE, tab: "syllabus",
  } as RouteDescriptor,
  {
    path: `/${SUBJECT}/g1/activity`, lang: "en", kind: "subjectGrade", sourceId: SUBJECT,
    subjectId: SUBJECT, grade: GRADE, tab: "activity",
  } as RouteDescriptor,
  {
    path: ENTRY_PATH, lang: "en", kind: "syllabusEntry", sourceId: ENTRY_PATH,
    subjectId: SUBJECT, grade: GRADE, itemLabel: ROW.label,
  } as RouteDescriptor,
  {
    path: ACTIVITY_PATH, lang: "en", kind: "activity", sourceId: ACTIVITY_PATH,
    subjectId: SUBJECT, grade: GRADE, itemLabel: "Counting game",
  } as RouteDescriptor,
];

const ctx: SubjectPageContext = {
  routes,
  rowsFor: () => [ROW],
};

function routeFor(path: string): RouteDescriptor {
  const route = routes.find((r) => r.path === path);
  if (route === undefined) throw new Error(`no test route ${path}`);
  return route;
}

describe("subjectPageBodyHtml for a standalone game (094)", () => {
  const gameRoute = (lang: "en" | "fr", game: { questions: number; minutes?: number }) =>
    ({ path: ACTIVITY_PATH, lang, kind: "activity", sourceId: ACTIVITY_PATH, subjectId: SUBJECT, grade: GRADE, itemLabel: "Station Master", game }) as unknown as RouteDescriptor;

  it("describes the activity as an interactive game, with its length, in English", () => {
    const html = subjectPageBodyHtml(gameRoute("en", { questions: 20, minutes: 8 }), ctx) ?? "";
    expect(html).toContain("<h1>Station Master</h1>");
    expect(html).toContain("An interactive game: 20 different questions, about 8 minutes.");
    expect(html).toContain("needs JavaScript");
    expect(html).not.toContain("A short practice activity");
  });

  it("describes it in French, and leaves out the length when unknown", () => {
    const html = subjectPageBodyHtml(gameRoute("fr", { questions: 20 }), ctx) ?? "";
    expect(html).toContain("Un jeu interactif : 20 questions différentes.");
    expect(html).not.toContain("environ");
  });
});

describe("subjectPageBodyHtml", () => {
  it("returns undefined for a route that is not a subject page", () => {
    const home = { path: "/", lang: "en", kind: "home", sourceId: null } as unknown as RouteDescriptor;
    expect(subjectPageBodyHtml(home, ctx)).toBeUndefined();
  });

  it("lists the grades on the subject page as links", () => {
    const html = subjectPageBodyHtml(routeFor(`/${SUBJECT}`), ctx) ?? "";
    expect(html).toContain('<h1>' + subjectLabelFor(SUBJECT, "en") + "</h1>");
    expect(html).toContain(`href="/en/${SUBJECT}/g1"`);
  });

  it("writes each syllabus row as a link to its skill page, with its label escaped", () => {
    const html = subjectPageBodyHtml(routeFor(`/${SUBJECT}/g1`), ctx) ?? "";
    expect(html).toContain(`href="/en${ENTRY_PATH}"`);
    expect(html).toContain("Count to 10 &amp; beyond");
    expect(html).not.toContain("Count to 10 & beyond");
  });

  it("marks the current tab on the grade page", () => {
    const html = subjectPageBodyHtml(routeFor(`/${SUBJECT}/g1/activity`), ctx) ?? "";
    expect(html).toContain('aria-current="page"');
  });

  it("links a skill page to its activity pages", () => {
    const html = subjectPageBodyHtml(routeFor(ENTRY_PATH), ctx) ?? "";
    expect(html).toContain(`href="/en${ACTIVITY_PATH}"`);
    expect(html).toContain("Counting game");
  });

  it("links an activity page back to its skill page", () => {
    const html = subjectPageBodyHtml(routeFor(ACTIVITY_PATH), ctx) ?? "";
    expect(html).toContain(`href="/en${ENTRY_PATH}"`);
  });
});
