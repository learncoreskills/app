import type { SeaIsland, SubjectSea } from "@learncoreskills/subject-contract";
import mathSea from "@learncoreskills/subject-math/sea.json";

import type { SubjectsIndex } from "./subjectsIndex.js";

/**
 * The subject that was here before the others (spec 096, W4). Its activities keep the short keys that children's stars
 * and answers were saved with; every later subject's keys, islands and stories carry its id (`adoptSubject.ts`).
 */
export const FIRST_SUBJECT_ID = "math";

/** What the site knows about a subject before loading it. */
export interface KnownSubject {
  subjectId: string;
  /** Its folder under `/subjects/`, which is also its part of the address. */
  folder: string;
  /** Without one, the subject stays in the mist. */
  sea?: SubjectSea | undefined;
}

/** Known from the build, so the first screen does not wait for the published list. */
const BUILT_IN: readonly KnownSubject[] = [{ subjectId: FIRST_SUBJECT_ID, folder: mathSea.id, sea: mathSea }];

let known: readonly KnownSubject[] = BUILT_IN;
const listeners = new Set<() => void>();

export const knownSubjects = (): readonly KnownSubject[] => known;

export function subscribeToSubjects(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The folder a subject is published in; a subject nobody listed is looked for under its own id. */
export const folderOf = (subjectId: string): string => known.find((s) => s.subjectId === subjectId)?.folder ?? subjectId;

const isText = (v: unknown): boolean => typeof v === "string" && v !== "";
const isName = (v: unknown): boolean => {
  const name = v as { en?: unknown; fr?: unknown } | null | undefined;
  return isText(name?.en) && isText(name?.fr);
};
const isIsland = (i: SeaIsland): boolean => isText(i.id) && isText(i.slug) && /^[a-z][a-z0-9-]*$/.test(i.slug) && isName(i.name) && isText(i.emblem) && /^#[0-9a-f]{6}$/i.test(i.colour);

/** The list is published by each subject on its own, so a sea that cannot be drawn is left out rather than trusted. */
function readable(sea: SubjectSea | undefined): SubjectSea | undefined {
  if (sea === undefined || !isName(sea.name)) return undefined;
  const lists = [sea.islands, sea.creatures, sea.groups];
  return lists.every(Array.isArray) && sea.islands.length > 0 && sea.islands.every(isIsland) ? sea : undefined;
}

/** Takes in the published list. An entry from before seas were published keeps what the build knew. */
export function learnSubjects(index: SubjectsIndex): void {
  const listed = index.subjects.map(({ subjectId, folder, sea }): KnownSubject => {
    const before = known.find((s) => s.subjectId === subjectId);
    return { subjectId, folder: folder ?? before?.folder ?? subjectId, sea: readable(sea) ?? before?.sea };
  });
  const next = [...known.filter((s) => !listed.some((l) => l.subjectId === s.subjectId)), ...listed];
  if (JSON.stringify(next) === JSON.stringify(known)) return;
  known = next;
  for (const listener of [...listeners]) listener();
}

/** Test-only: back to what the build knows. */
export function resetSubjectsForTests(): void {
  known = BUILT_IN;
  for (const listener of [...listeners]) listener();
}
