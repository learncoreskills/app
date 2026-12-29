import type { SubjectModule } from "@learncoreskills/subject-contract";

import { FIRST_SUBJECT_ID } from "./subjectDirectory.js";

/** An id of a subject as the app keeps it: `"science:float-or-sink"`, or as it is for the first subject. */
export const ownId = (subjectId: string, id: string): string => (subjectId === FIRST_SUBJECT_ID ? id : `${subjectId}:${id}`);

/** The subject's own id again, without the subject in front. */
export const plainId = (id: string): string => id.slice(id.indexOf(":") + 1);

interface SyllabusLinks {
  skills?: { activities?: { exerciseKey?: string }[] }[];
}

/**
 * A loaded subject with its activity keys made unique on the site (096, P5): two subjects can both have a `sorting`
 * activity without sharing its stars. Everything after this point only sees the unique keys.
 */
export function adoptSubject(published: SubjectModule): SubjectModule {
  // Published code, so not checked by the compiler: a bundle from before the contract had activities has no list.
  const mod = (published.exercises as unknown) === undefined ? { ...published, exercises: [] } : published;
  const { subjectId, prepare } = mod;
  if (subjectId === FIRST_SUBJECT_ID) return mod;
  const syllabus = mod.syllabus as SyllabusLinks | undefined;
  return {
    ...mod,
    exercises: mod.exercises.map((e) => ({ ...e, key: ownId(subjectId, e.key) })),
    ...(prepare && { prepare: (keys: readonly string[]) => prepare.call(mod, keys.map(plainId)) }),
    ...(syllabus?.skills && {
      syllabus: {
        ...syllabus,
        skills: syllabus.skills.map((skill) => ({
          ...skill,
          activities: (skill.activities ?? []).map((a) => (a.exerciseKey === undefined ? a : { ...a, exerciseKey: ownId(subjectId, a.exerciseKey) })),
        })),
      },
    }),
    register: () => mod.register(),
  };
}
