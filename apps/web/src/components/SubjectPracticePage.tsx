import type { Competency } from "@learncoreskills/competency-model";
import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";

import { allCompetencies, allSubjects } from "../curriculum.js";
import { useChildGrade } from "../hooks/useChildGrade.js";
import { useProfiles } from "../hooks/useProfiles.js";
import type { PracticeSessionSelection } from "../mixedSession.js";
import { exercises } from "../exercises.js";
import { GradePicker } from "./GradePicker.js";
import { PracticeSession } from "./PracticeSession.js";
import { SyllabusView } from "./SyllabusView.js";
import { TopicMasteryTags } from "./TopicMasteryTags.js";

type Grade = "P" | 1 | 2 | 3 | 4 | 5;

type Screen =
  | { name: "picker" }
  | { name: "syllabus"; grade: Grade }
  | { name: "session"; selections: PracticeSessionSelection[]; returnTo: Screen | null };

/** Every grade that actually appears in allCompetencies, in browsing order (024-syllabus-competency-score FR-002/FR-010 — no hardcoded per-grade list). */
const GRADE_ORDER: Grade[] = ["P", 1, 2, 3, 4, 5];
const AVAILABLE_GRADES: Grade[] = GRADE_ORDER.filter((g) =>
  allCompetencies.some((c) => c.targetGrade === g),
);

function lowestAvailableGrade(): Grade {
  return AVAILABLE_GRADES[0] ?? 1;
}

/** 022-home-subjects-navigation: the activity picker + practice session, ported unchanged from the former single-page PracticeApp, now scoped to one subject's own route.
 *  023-persistent-nav-menu: the page's own header (mascot/title/"Back to home") is removed — the
 *  persistent AppNav (mounted in App.tsx) now shows the subject name and a Home link.
 *  024-syllabus-competency-score: adds a "Syllabus" screen alongside the picker, with read-only
 *  prev/next grade browsing (FR-002/FR-009) and click-through into the existing session flow
 *  (FR-008), returning to the syllabus at its original grade when a session started there completes. */
export function SubjectPracticePage() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const { activeChildId } = useProfiles();
  const { currentGrade: schoolGrade } = useChildGrade(activeChildId);
  const [screen, setScreen] = useState<Screen>({ name: "picker" });

  const subject = allSubjects.find((s) => s.id === subjectId);
  if (activeChildId === null || subject === undefined) {
    return <Navigate to="/" replace />;
  }

  function openSyllabus(): void {
    const defaultGrade: Grade =
      schoolGrade !== null && AVAILABLE_GRADES.includes(schoolGrade)
        ? schoolGrade
        : lowestAvailableGrade();
    setScreen({ name: "syllabus", grade: defaultGrade });
  }

  function selectCompetency(competency: Competency, grade: Grade): void {
    const exercise = exercises.find((e) => e.competencies.some((c) => c.id === competency.id));
    if (exercise === undefined) return;
    setScreen({
      name: "session",
      selections: [{ exerciseKey: exercise.key, grade }],
      returnTo: screen,
    });
  }

  function navigateGrade(direction: -1 | 1): void {
    if (screen.name !== "syllabus") return;
    const index = AVAILABLE_GRADES.indexOf(screen.grade);
    const nextGrade = AVAILABLE_GRADES[index + direction];
    if (nextGrade !== undefined) {
      setScreen({ name: "syllabus", grade: nextGrade });
    }
  }

  const gradeIndex = screen.name === "syllabus" ? AVAILABLE_GRADES.indexOf(screen.grade) : -1;

  return (
    <main className="app-shell">
      <section>
        <TopicMasteryTags childId={activeChildId} />

        <div className="subject-practice-tabs">
          <button
            type="button"
            className={screen.name === "picker" ? "active" : ""}
            onClick={() => setScreen({ name: "picker" })}
          >
            Practice
          </button>
          <button
            type="button"
            className={screen.name === "syllabus" ? "active" : ""}
            onClick={openSyllabus}
          >
            Syllabus
          </button>
        </div>

        {screen.name === "picker" && (
          <GradePicker
            childId={activeChildId}
            onStart={(selections) => setScreen({ name: "session", selections, returnTo: null })}
          />
        )}

        {screen.name === "syllabus" && (
          <SyllabusView
            childId={activeChildId}
            grade={screen.grade}
            onSelectCompetency={selectCompetency}
            onPrevGrade={() => navigateGrade(-1)}
            onNextGrade={() => navigateGrade(1)}
            hasPrevGrade={gradeIndex > 0}
            hasNextGrade={gradeIndex !== -1 && gradeIndex < AVAILABLE_GRADES.length - 1}
          />
        )}

        {screen.name === "session" && (
          <PracticeSession
            key={`${activeChildId}-${screen.selections.map((s) => `${s.exerciseKey}-${s.grade}`).join(",")}`}
            childId={activeChildId}
            selections={screen.selections}
            onComplete={() => setScreen(screen.returnTo ?? { name: "picker" })}
          />
        )}
      </section>
    </main>
  );
}
