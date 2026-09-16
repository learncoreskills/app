import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import { allSubjects, subjectLabels } from "../curriculum.js";
import { useProfiles } from "../hooks/useProfiles.js";
import type { PracticeSessionSelection } from "../mixedSession.js";
import { GradePicker } from "./GradePicker.js";
import { PracticeSession } from "./PracticeSession.js";
import { TopicMasteryTags } from "./TopicMasteryTags.js";

type Screen = { name: "picker" } | { name: "session"; selections: PracticeSessionSelection[] };

/** 022-home-subjects-navigation: the activity picker + practice session, ported unchanged from the former single-page PracticeApp, now scoped to one subject's own route. */
export function SubjectPracticePage() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const { activeChildId } = useProfiles();
  const [screen, setScreen] = useState<Screen>({ name: "picker" });

  const subject = allSubjects.find((s) => s.id === subjectId);
  if (activeChildId === null || subject === undefined) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <span className="app-mascot" aria-hidden="true">
          🦉
        </span>
        <h1 className="app-title">{subjectLabels[subject.id] ?? subject.id}</h1>
        <nav className="app-header-links" aria-label="Home link">
          <Link to="/" className="app-docs-link">
            Back to home
          </Link>
        </nav>
      </header>

      <section>
        <TopicMasteryTags childId={activeChildId} />

        {screen.name === "picker" && (
          <GradePicker
            childId={activeChildId}
            onStart={(selections) => setScreen({ name: "session", selections })}
          />
        )}

        {screen.name === "session" && (
          <PracticeSession
            key={`${activeChildId}-${screen.selections.map((s) => `${s.exerciseKey}-${s.grade}`).join(",")}`}
            childId={activeChildId}
            selections={screen.selections}
            onComplete={() => setScreen({ name: "picker" })}
          />
        )}
      </section>
    </main>
  );
}
