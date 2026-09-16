import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";

import { allSubjects } from "../curriculum.js";
import { useProfiles } from "../hooks/useProfiles.js";
import type { PracticeSessionSelection } from "../mixedSession.js";
import { GradePicker } from "./GradePicker.js";
import { PracticeSession } from "./PracticeSession.js";
import { TopicMasteryTags } from "./TopicMasteryTags.js";

type Screen = { name: "picker" } | { name: "session"; selections: PracticeSessionSelection[] };

/** 022-home-subjects-navigation: the activity picker + practice session, ported unchanged from the former single-page PracticeApp, now scoped to one subject's own route.
 *  023-persistent-nav-menu: the page's own header (mascot/title/"Back to home") is removed — the
 *  persistent AppNav (mounted in App.tsx) now shows the subject name and a Home link. */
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
