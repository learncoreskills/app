import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { exercises } from "../domain/session/exerciseRegistry.js";
import { useChildGrade } from "../hooks/useChildGrade.js";
import { useMasterySignals } from "../hooks/useMasterySignals.js";
import { useProfiles } from "../hooks/useProfiles.js";
import { useTranslation } from "../i18n/useTranslation.js";
import type { PracticeSessionSelection } from "../domain/session/mixedSession.js";
import type { ExerciseDefinition } from "../domain/session/exerciseRegistry.js";
import { skillsFrameworkSkillsByDomain, skillsFrameworkTierLabels } from "../domain/curriculum/skillsFrameworkSkills.js";
import {
  buildReferenceSyllabusGrade,
  GRADE_TIER,
  resolveSubjectPage,
  type SyllabusRow,
} from "../domain/curriculum/subjectSyllabus.js";
import { buildMathematicsSyllabusGrade } from "../domain/curriculum/syllabus.js";
import { GradePicker } from "./GradePicker.js";
import { PracticeSession } from "./PracticeSession.js";
import { SyllabusView } from "./SyllabusView.js";

type Grade = "P" | 1 | 2 | 3 | 4 | 5;

type Screen =
  | { name: "picker" }
  | { name: "syllabus"; grade: Grade }
  | { name: "session"; selections: PracticeSessionSelection[]; returnTo: Screen | null };

const GRADE_ORDER: Grade[] = ["P", 1, 2, 3, 4, 5];

/** Every grade with at least one item for this subject, in browsing order — for Mathematics,
 *  every tier with at least one skillsFrameworkSkillsByDomain entry, same as every other subject
 *  (025-subject-syllabus-pages amendment: Mathematics's grade list now matches the full framework
 *  reference, not just grades with a tracked Competency, so e.g. Grade 2 is reachable again); for
 *  a reference-only domain, unchanged (025-subject-syllabus-pages FR-002). */
function availableGradesFor(pageSource: ReturnType<typeof resolveSubjectPage>): Grade[] {
  if (pageSource.kind === "tracked") {
    return GRADE_ORDER.filter(
      (g) => (skillsFrameworkSkillsByDomain["mathematics"]?.[GRADE_TIER[g]]?.length ?? 0) > 0,
    );
  }
  if (pageSource.kind === "reference") {
    return GRADE_ORDER.filter(
      (g) => (skillsFrameworkSkillsByDomain[pageSource.domain.domainKey]?.[GRADE_TIER[g]]?.length ?? 0) > 0,
    );
  }
  return [];
}

/** 022-home-subjects-navigation: the activity picker + practice session, ported unchanged from the former single-page PracticeApp, now scoped to one subject's own route.
 *  023-persistent-nav-menu: the page's own header (mascot/title/"Back to home") is removed — the
 *  persistent AppNav (mounted in App.tsx) now shows the subject name and a Home link.
 *  024-syllabus-competency-score: adds a "Syllabus" screen alongside the picker, with read-only
 *  prev/next grade browsing (FR-002/FR-009) and click-through (via a per-competency activity chip,
 *  or Random when more than one activity matches) into the existing session flow (FR-008),
 *  returning to the syllabus at its original grade when a session started there completes.
 *  025-subject-syllabus-pages: every skills-framework domain (not only Mathematics) resolves to a
 *  page here — non-Mathematics domains get a static, always-"Coming soon" Syllabus tab and a
 *  "coming soon" Practice tab placeholder in place of the grade/activity picker (FR-001/FR-009).
 *  025-subject-syllabus-pages (amendment): Mathematics's Syllabus tab now also shows the full
 *  curriculum-framework reference list per grade (parity with every other subject, FR-004/SC-002),
 *  substituting real Passed/Not-yet status and activity chips only where a tracked Competency
 *  actually backs that framework bullet (buildMathematicsSyllabusGrade).
 *  025-subject-syllabus-pages (amendment 2, FR-008a): the page now opens on the Syllabus screen by
 *  default (superseding 022-home-subjects-navigation's original "opens on the picker" default) —
 *  Practice is reached from there as the second tab. Returning from a completed practice session
 *  still lands back on Practice (022's FR-007), unaffected by this change. */
export function SubjectPracticePage() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const { activeChildId } = useProfiles();
  const { currentGrade: schoolGrade } = useChildGrade(activeChildId);
  const readMasterySignals = useMasterySignals();
  const { t, lang } = useTranslation();

  const pageSource = resolveSubjectPage(subjectId ?? "");
  const AVAILABLE_GRADES = availableGradesFor(pageSource);

  function lowestAvailableGrade(): Grade {
    return AVAILABLE_GRADES[0] ?? 1;
  }

  function defaultSyllabusGrade(): Grade {
    return schoolGrade !== null && AVAILABLE_GRADES.includes(schoolGrade)
      ? schoolGrade
      : lowestAvailableGrade();
  }

  // 025-subject-syllabus-pages (amendment 2): a subject page opens on its Syllabus tab by
  // default, at the child's current grade — Practice is reached from there as the second tab.
  const [screen, setScreen] = useState<Screen>(() => ({
    name: "syllabus",
    grade: defaultSyllabusGrade(),
  }));

  if (activeChildId === null || pageSource.kind === "not-found") {
    return <Navigate to={`/${lang}/`} replace />;
  }

  function openSyllabus(): void {
    setScreen({ name: "syllabus", grade: defaultSyllabusGrade() });
  }

  function selectActivity(exercise: ExerciseDefinition, grade: Grade): void {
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

  const hasAnyActivity = exercises.some((e) =>
    e.competencies.some((c) =>
      pageSource.kind === "tracked" ? c.subjectId === pageSource.subject.id : false,
    ),
  );

  let rows: SyllabusRow[] = [];
  let passedTotal: { passed: number; total: number } | undefined;
  if (screen.name === "syllabus") {
    if (pageSource.kind === "tracked") {
      const signals = readMasterySignals(activeChildId);
      const built = buildMathematicsSyllabusGrade(
        signals,
        allCompetencies,
        GRADE_TIER[screen.grade],
        (exercise) => selectActivity(exercise, screen.grade),
      );
      rows = built.rows;
      passedTotal = built.passedTotal;
    } else if (pageSource.kind === "reference") {
      rows = buildReferenceSyllabusGrade(pageSource.domain.domainKey, GRADE_TIER[screen.grade]);
    }
  }

  return (
    <main className="app-shell">
      <section>
        <div className="subject-practice-tabs">
          <button
            type="button"
            className={screen.name === "picker" ? "active" : ""}
            onClick={() => setScreen({ name: "picker" })}
          >
            {t("subjectPage.practiceTab")}
          </button>
          <button
            type="button"
            className={screen.name === "syllabus" ? "active" : ""}
            onClick={openSyllabus}
          >
            {t("subjectPage.syllabusTab")}
          </button>
        </div>

        {screen.name === "picker" &&
          (hasAnyActivity ? (
            <GradePicker
              childId={activeChildId}
              onStart={(selections) => setScreen({ name: "session", selections, returnTo: null })}
            />
          ) : (
            <p className="practice-tab-coming-soon">{t("subjectPage.comingSoon")}</p>
          ))}

        {screen.name === "syllabus" && (
          <SyllabusView
            rows={rows}
            gradeLabel={skillsFrameworkTierLabels[GRADE_TIER[screen.grade]]}
            onPrevGrade={() => navigateGrade(-1)}
            onNextGrade={() => navigateGrade(1)}
            hasPrevGrade={gradeIndex > 0}
            hasNextGrade={gradeIndex !== -1 && gradeIndex < AVAILABLE_GRADES.length - 1}
            {...(passedTotal !== undefined ? { passedTotal } : {})}
            onRandomSelect={(row) => {
              const activity = row.activities[Math.floor(Math.random() * row.activities.length)];
              activity?.onSelect();
            }}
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
