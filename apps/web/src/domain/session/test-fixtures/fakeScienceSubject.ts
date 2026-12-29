import type { SubjectManifest, SubjectModule } from "@learncoreskills/subject-contract";

/**
 * A second subject as its own repo would publish it (096, W4): two islands, one activity each, one friend it draws itself. Its ids are
 * the ones mathematics uses on purpose (an `addition` activity, an `ns` island), to prove the two never mix. The app
 * learns it from the published list only. `missing` holds back an activity's code until `prepare` is called.
 */
export function fakeScience({ missing = false, fail = false } = {}): { mod: SubjectModule; summary: Pick<SubjectManifest, "subjectId" | "displayName" | "competencyIds" | "folder" | "sea">; prepared: string[][] } {
  const prepared: string[][] = [];
  let here = !missing;
  const islands = [
    { id: "ns", slug: "plants", name: { en: "Leafland", fr: "Feuilleville" }, emblem: "🌱", colour: "#3c8f5a" },
    { id: "air", slug: "air", name: { en: "Windy Isle", fr: "L'île du vent" }, emblem: "💨", colour: "#4a7fb5" },
  ];
  const activities = [
    { key: "addition", topic: "NS", skill: "G2-NS-1", competencyId: "science.skill.g2-ns-1" },
    { key: "kites", topic: "AIR", skill: "G2-AIR-1", competencyId: "science.skill.g2-air-1" },
  ];
  const competencies = activities.map(({ competencyId }) => ({ id: competencyId, nameKey: "n", descriptionKey: "d", subjectId: "science", targetGrade: 2 as const, gradeCount: 1, prerequisiteIds: [] }));
  const text = (words: string) => ({ en: words, fr: `${words} (fr)` });
  const mod: SubjectModule = {
    subjectId: "science",
    competencies,
    plugins: activities.map(({ key, competencyId }) => ({
      id: key,
      competencyIds: [competencyId],
      validateAnswer: (question: unknown, answer: unknown) => ({ correct: (question as { right: string }).right === answer }),
    })) as unknown as SubjectModule["plugins"],
    exercises: activities.map(({ key, competencyId }, i) => ({
      key,
      label: `Science ${key}`,
      labels: text(`Science ${key}`),
      icon: "🔬",
      pluginId: key,
      competency: competencies[i]!,
      competencies: [competencies[i]!],
      createSession: (grade) => {
        if (!here) throw new Error("not prepared");
        const questions = Array.from({ length: 10 }, (_, n) => ({
          raw: { id: `${key}-${n}`, right: "yes" },
          id: `${key}-${n}`,
          grade,
          presentation: { kind: "choice" as const, prompt: `Question ${n + 1}?`, options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] },
          correctAnswer: "yes",
        }));
        return { grade, questions };
      },
      createMasterySignal: (raw, correct, timeMs, timestamp, submittedAnswer) => ({ competencyId, grade: 2, correct, timeMs, timestamp, questionId: (raw as { id: string }).id, correctAnswer: "yes", submittedAnswer }),
    })),
    prepare: (keys) => {
      if (here) return undefined;
      prepared.push([...keys]);
      if (fail) return Promise.reject(new Error("offline"));
      return Promise.resolve().then(() => {
        here = true;
      });
    },
    syllabus: {
      topics: islands.map(({ id, name }) => ({ code: id.toUpperCase(), group: "g", name, description: name })),
      levels: [],
      skills: activities.map(({ key, topic, skill }) => ({ id: skill, level: "G2", topic, title: text(skill), description: text(skill), referenceRows: [], activities: [{ slug: key, role: "primary", status: "built", exerciseKey: key }] })),
    },
    register: () => undefined,
  };
  const drawing = [1, 2, 3].map((n) => `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' data-shape='${n}'/>`);
  const creatures = [{ id: "pip", power: "sprout", home: "ns", name: "Pip", drawing }];
  const sea = { id: "science", name: { en: "The Science Sea", fr: "La mer des sciences" }, islands, creatures, groups: [] };
  return { mod, prepared, summary: { subjectId: "science", displayName: "Science", competencyIds: competencies.map((c) => c.id), folder: "science", sea } };
}
