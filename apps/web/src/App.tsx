import type { Competency, Subject } from "@learncoreskills/competency-model";
import { validateCompetencyModel } from "@learncoreskills/competency-model";

// Placeholder data — the real curriculum content lands with a later feature
// (docs/product/CURRICULUM.md). This just proves packages/core/competency-model
// is wired up end-to-end through the deploy pipeline.
const subjects: Subject[] = [{ id: "mathematics", nameKey: "subject.mathematics.name" }];

const competencies: Competency[] = [
  {
    id: "math.addition.mental",
    nameKey: "competency.math.addition.mental.name",
    descriptionKey: "competency.math.addition.mental.description",
    subjectId: "mathematics",
    level: 1,
    tierCount: 5,
    prerequisiteIds: [],
  },
];

export function App() {
  const result = validateCompetencyModel(subjects, competencies);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
      <h1>Learn Core Skills</h1>
      <p>Deploy pipeline placeholder — real UI lands with later features.</p>
      <p>
        <code>packages/core/competency-model</code> validation of a sample competency set:{" "}
        <strong>{result.valid ? "valid ✓" : "invalid ✗"}</strong>
      </p>
      <ul>
        {competencies.map((c) => (
          <li key={c.id}>
            {c.id} — subject: {c.subjectId}, level: {c.level}, tiers: {c.tierCount}
          </li>
        ))}
      </ul>
    </main>
  );
}
