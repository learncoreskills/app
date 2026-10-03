import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { exercises } from "../domain/session/exerciseRegistry.js";
import { useChildGrade } from "../hooks/useChildGrade.js";
import { useMasterySignals } from "../hooks/useMasterySignals.js";
import { useProfiles } from "../hooks/useProfiles.js";
import { useSubjectLoadState } from "../hooks/useSubjectLoadState.js";
import { useTranslation } from "../i18n/useTranslation.js";
import type { PracticeSessionSelection } from "../domain/session/mixedSession.js";
import type { ExerciseDefinition } from "../domain/session/exerciseRegistry.js";
import { skillsFrameworkSkillsByDomain, skillsFrameworkTierLabels } from "../domain/curriculum/skillsFrameworkSkills.js";
import { resolveContent } from "../i18n/contentStrings.js";
import {
  buildReferenceSyllabusGrade,
  GRADE_FROM_TIER,
  GRADE_TIER,
  resolveSubjectPage,
  tierUrlSegment,
  urlSlugForRow,
  type SyllabusRow,
} from "../domain/curriculum/subjectSyllabus.js";
import { buildMathematicsSyllabusGrade } from "../domain/curriculum/syllabus.js";
import { AdSquareCard } from "./AdSquareCard.js";
import { BuildInfo } from "./BuildInfo.js";
import { NotFoundPage } from "./NotFoundPage.js";
import { PracticeSession } from "./PracticeSession.js";
import { ListToolbar, type StatusFilter } from "./ListToolbar.js";
import { statusText, SyllabusView } from "./SyllabusView.js";

type Grade = "P" | 1 | 2 | 3 | 4 | 5;

type Tab = "syllabus" | "activity";

type Screen =
  | { name: "tabs"; tab: Tab; grade: Grade }
  | {
      name: "session";
      selections: PracticeSessionSelection[];
      returnTo: Screen | null;
      returnPath: string;
      returnParamsKey: string;
    };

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

/** 041-syllabus-grade-url-structure (T019): validates the URL's own `:grade` param (a
 *  `SkillsFrameworkTier` string, e.g. "g1" — lowercase in the address bar, per `tierUrlSegment`)
 *  and converts it to the internal `Grade` value via `GRADE_FROM_TIER`. Uppercases first so an
 *  already-indexed uppercase URL (from before the lowercase-URL change) still resolves. Returns
 *  undefined for a missing or unrecognized value (component falls back to the old flat-route
 *  inference path in that case). */
function gradeFromRouteParam(grade: string | undefined): Grade | undefined {
  if (grade === undefined) return undefined;
  return (GRADE_FROM_TIER as Record<string, Grade | undefined>)[grade.toUpperCase()];
}

/** Identifies which deep-link "position" within a subject page a set of URL params represents,
 *  so a resync effect (below) can tell a real navigation (Link click, browser back/forward) apart
 *  from a no-op re-render. Built from the same params `useParams()` returns, in whichever casing
 *  they actually appear in the URL — comparisons only ever happen against another call to this
 *  same function, so casing just needs to be consistent, not normalized. */
function paramsKey(
  subjectId: string | undefined,
  grade: string | undefined,
  itemSlug: string | undefined,
  activitySlug: string | undefined,
  listTab: Tab | undefined = undefined,
): string {
  return `${subjectId ?? ""}|${grade ?? ""}|${itemSlug ?? ""}|${activitySlug ?? ""}|${listTab ?? ""}`;
}

/** someimprovements.md (#8): the grade (if any) whose rows include a row with this exact URL
 *  slug, for a `/subjects/:id/:itemSlug.html` deep link — computed with no mastery signals (`[]`),
 *  since only a row's existence/label/id matters here, not its Passed/Not-yet status, and no
 *  onSelectActivity callback is ever invoked from this scan. Returns undefined for an unknown slug
 *  (component falls back to the normal default grade).
 *  041-syllabus-grade-url-structure (T019): only used as the fallback path now, for the OLD flat
 *  route (no `:grade` param) — a grade-scoped route reads its grade directly from the URL via
 *  `gradeFromRouteParam` instead, needing no all-grades search. */
function findGradeForItemSlug(
  pageSource: ReturnType<typeof resolveSubjectPage>,
  availableGrades: Grade[],
  itemSlug: string,
): Grade | undefined {
  for (const grade of availableGrades) {
    // Only a row's slug matters here (for the `itemSlug` match below), not its displayed label —
    // slugs are language-invariant (someimprovements.md #13's own translateFrameworkBullet
    // comment), so this deliberately doesn't need `lang` and always builds with the "en" default.
    const rows =
      pageSource.kind === "tracked"
        ? buildMathematicsSyllabusGrade([], allCompetencies, GRADE_TIER[grade], () => {}).rows
        : pageSource.kind === "reference"
          ? buildReferenceSyllabusGrade(pageSource.domain.domainKey, GRADE_TIER[grade])
          : [];
    if (rows.some((row) => urlSlugForRow(row) === itemSlug)) return grade;
  }
  return undefined;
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
 *  still lands back on Practice (022's FR-007), unaffected by this change.
 *  someimprovements.md (#7): grade selection now lives above both tabs (previously only inside the
 *  Syllabus tab's own SyllabusView header) and drives both — Syllabus and Activity always show the
 *  same grade. Tab order is now Syllabus first, Activity second (renamed from "Practice"). The
 *  Activity tab no longer uses GradePicker's checkbox-list-plus-"Start session" flow (retired): it
 *  now lists one button per activity available at the selected grade — the same
 *  buildMathematicsSyllabusGrade/activitiesForRow data the Syllabus tab already computes per row —
 *  so both tabs share one grade-scoped activity set instead of GradePicker's own
 *  auto-derive-grade-per-exercise logic across every grade. */
export function SubjectPracticePage() {
  const { subjectId, grade: gradeParam, itemSlug, activitySlug } = useParams<{
    subjectId: string;
    grade?: string;
    itemSlug?: string;
    activitySlug?: string;
  }>();
  const { activeChildId } = useProfiles();
  const { currentGrade: schoolGrade } = useChildGrade(activeChildId);
  const readMasterySignals = useMasterySignals();
  const { t, lang } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  // `/:subjectId/:grade/activities` is the Activity tab's own URL; `/:subjectId/:grade` is the
  // Syllabus tab's. Only meaningful (and only read) when there is no item/activity slug.
  const listTab: Tab | undefined =
    gradeParam === undefined || itemSlug !== undefined || activitySlug !== undefined
      ? undefined
      : location.pathname.endsWith("/activities") || location.pathname.endsWith("/activities/")
        ? "activity"
        : "syllabus";

  // someimprovements.md (#9): `exercises`/`allCompetencies` (curriculum.ts) are empty until the
  // mathematics subject module finishes its async load (029-independent-deployment's
  // subjectLoader.ts) and are only kept in sync by mutation, not a live read — so without
  // subscribing here, a page that mounts before that load resolves (the common case on a fresh
  // load/deep link) renders once with an empty `exercises` and never re-renders once loading
  // finishes, permanently stuck on the Activity tab's "coming soon" placeholder. Subscribing (and
  // triggering the load, matching every other consumer of this hook) fixes that; the subjectId is
  // the loader's own "math", not the route's "mathematics" domainKey.
  useSubjectLoadState("math");

  const pageSource = resolveSubjectPage(subjectId ?? "");
  const AVAILABLE_GRADES = availableGradesFor(pageSource);

  function lowestAvailableGrade(): Grade {
    return AVAILABLE_GRADES[0] ?? 1;
  }

  function defaultGrade(): Grade {
    return schoolGrade !== null && AVAILABLE_GRADES.includes(schoolGrade)
      ? schoolGrade
      : lowestAvailableGrade();
  }

  // someimprovements.md (#8): a `/subjects/:id/:itemSlug.html` or `/subjects/:id/activities/
  // :activitySlug.html` deep link opens straight to the tab/grade that item lives on — a
  // syllabus-entry link finds and lands on its own grade (falling back to the usual default grade
  // for an unrecognized slug); an activity link opens the Activity tab at the default grade (an
  // activity's own URL isn't grade-scoped, see seo/routes.ts's activityRoutes()).
  // 041-syllabus-grade-url-structure (T019): when the new grade-scoped route matched
  // (`/subjects/:id/:grade/syllabus|activity/:slug.html`), `gradeParam` is present and used
  // directly — no all-grades search needed. The old flat route (no `:grade` param) keeps using
  // `findGradeForItemSlug`'s inference as the fallback, unchanged, per FR-005/US3 back-compat.
  function computeScreenFromParams(): Screen {
    const routeGrade = gradeFromRouteParam(gradeParam);
    if (activitySlug !== undefined) {
      return { name: "tabs", tab: "activity", grade: routeGrade ?? defaultGrade() };
    }
    if (itemSlug !== undefined) {
      const grade =
        routeGrade ?? findGradeForItemSlug(pageSource, AVAILABLE_GRADES, itemSlug) ?? defaultGrade();
      return { name: "tabs", tab: "syllabus", grade };
    }
    return { name: "tabs", tab: listTab ?? "syllabus", grade: routeGrade ?? defaultGrade() };
  }

  const [screen, setScreen] = useState<Screen>(computeScreenFromParams);

  // React Router doesn't remount SubjectPracticePage when navigating between its own sibling deep-
  // link routes (bare /:subjectId, grade-scoped .../:grade/syllabus|activity/:slug.html, the older
  // flat forms) — they all render this same component instance, so `screen` (state, computed only
  // once above) would otherwise go stale the moment a Link takes the user from one of those shapes
  // to another (e.g. AppNav's breadcrumb, or the syllabus row/activity tile's own info links):
  // the address bar updates but the page keeps showing whatever it showed before. This resyncs
  // `screen` from the URL whenever these params actually change to a value this render cycle
  // hasn't already accounted for. `syncedParamsKey` is pre-set by `selectActivity`/the session's
  // `onComplete` below (which change the URL *and* `screen` manually, together) so this effect
  // doesn't immediately stomp their own manual state right back to the params-derived default.
  const syncedParamsKey = useRef(paramsKey(subjectId, gradeParam, itemSlug, activitySlug, listTab));
  useEffect(() => {
    const nextKey = paramsKey(subjectId, gradeParam, itemSlug, activitySlug, listTab);
    if (nextKey === syncedParamsKey.current) return;
    syncedParamsKey.current = nextKey;
    setScreen(computeScreenFromParams());
  }, [subjectId, gradeParam, itemSlug, activitySlug, listTab]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // `/x/y` where x is no subject (e.g. the removed `/subjects/mathematics`) is a 404, not a
  // redirect home — only the bare unknown `/x` keeps redirecting.
  if (pageSource.kind === "not-found" && gradeParam !== undefined) return <NotFoundPage />;

  if (activeChildId === null || pageSource.kind === "not-found") {
    return <Navigate to={`/${lang}/`} replace />;
  }

  // A bare `/:subjectId` has no grade of its own: send it to the explicit grade URL (the child's
  // grade, else the lowest one) so every page is reachable at exactly one address.
  if (gradeParam === undefined && itemSlug === undefined && activitySlug === undefined) {
    return <Navigate to={tabPath(defaultGrade(), "syllabus")} replace />;
  }
  if (gradeParam !== undefined) {
    const routeGrade = gradeFromRouteParam(gradeParam);
    if (routeGrade === undefined || !AVAILABLE_GRADES.includes(routeGrade)) return <NotFoundPage />;
  }

  function tabPath(grade: Grade, tab: Tab): string {
    const base = `/${lang}/${subjectId ?? ""}/${tierUrlSegment(GRADE_TIER[grade])}`;
    return tab === "activity" ? `${base}/activities` : base;
  }

  function selectTab(tab: Tab): void {
    if (screen.name !== "tabs") return;
    navigate(tabPath(screen.grade, tab));
  }

  // Pushes the activity's own grade-scoped URL (seo/routes.ts's activityRoutes() shape) so the
  // address bar and breadcrumb (AppNav's useCurrentPage) reflect the activity in progress, not just
  // the subject page it was launched from. Reloading that URL re-lands on the Activity tab (the
  // info/landing view, same as the tile's own ℹ link) rather than resuming the session, since no
  // question progress is persisted — returnPath (captured before navigating) is what restores the
  // exact prior tab/grade on completion.
  function selectActivity(exercise: ExerciseDefinition, grade: Grade): void {
    const tierSegment = tierUrlSegment(GRADE_TIER[grade]);
    const returnParamsKey = syncedParamsKey.current;
    syncedParamsKey.current = paramsKey(subjectId, tierSegment, undefined, exercise.key);
    navigate(`/${lang}/${subjectId ?? ""}/${tierSegment}/activity/${exercise.key}.html`);
    setScreen({
      name: "session",
      selections: [{ exerciseKey: exercise.key, grade }],
      returnTo: screen,
      returnPath: location.pathname,
      returnParamsKey,
    });
  }

  function navigateGrade(direction: -1 | 1): void {
    if (screen.name !== "tabs") return;
    const index = AVAILABLE_GRADES.indexOf(screen.grade);
    const nextGrade = AVAILABLE_GRADES[index + direction];
    if (nextGrade !== undefined) {
      navigate(tabPath(nextGrade, screen.tab));
    }
  }

  const gradeIndex = screen.name === "tabs" ? AVAILABLE_GRADES.indexOf(screen.grade) : -1;

  const hasAnyActivity = exercises.some((e) =>
    e.competencies.some((c) =>
      pageSource.kind === "tracked" ? c.subjectId === pageSource.subject.id : false,
    ),
  );

  let rows: SyllabusRow[] = [];
  let passedTotal: { passed: number; total: number } | undefined;
  if (screen.name === "tabs") {
    if (pageSource.kind === "tracked") {
      const signals = readMasterySignals(activeChildId);
      const built = buildMathematicsSyllabusGrade(
        signals,
        allCompetencies,
        GRADE_TIER[screen.grade],
        (exercise) => selectActivity(exercise, screen.grade),
        lang,
      );
      rows = built.rows;
      passedTotal = built.passedTotal;
    } else if (pageSource.kind === "reference") {
      rows = buildReferenceSyllabusGrade(pageSource.domain.domainKey, GRADE_TIER[screen.grade], lang);
    }
  }

  // someimprovements.md (#7/#11): one button per activity available at the selected grade, deduped
  // by exercise key since the same exercise can back more than one syllabus row — replacing
  // GradePicker's checkbox-list-plus-"Start session" flow with a direct per-activity start,
  // reusing the exact activities each row already computed for Syllabus.
  const gradeActivities = Array.from(
    new Map(rows.flatMap((row) => row.activities.map((activity) => [activity.key, activity]))).values(),
  );

  const needle = query.trim().toLowerCase();
  const matches = (text: string): boolean => text.toLowerCase().includes(needle);
  // The status filter only applies to rows carrying a Passed/Not-yet status (Mathematics); a
  // reference row has neither, so it is hidden under a specific status filter.
  const filteredRows = rows.filter(
    (row) =>
      (statusFilter === "all" ||
        (statusFilter === "passed" ? row.statusLabel === "Passed" : row.statusLabel === "Not yet")) &&
      (needle === "" || matches(row.label) || row.activities.some((activity) => matches(activity.label))),
  );
  const filteredActivities = gradeActivities.filter((activity) => needle === "" || matches(activity.label));
  const showStatusFilter = passedTotal !== undefined;

  return (
    <main className="app-shell">
      <section>
        {screen.name === "tabs" && (
          <div className="card grade-nav">
            <button
              type="button"
              className="btn-ghost syllabus-nav-btn"
              onClick={() => navigateGrade(-1)}
              disabled={gradeIndex <= 0}
            >
              <span aria-hidden="true">◀</span> {t("syllabusView.previousGrade")}
            </button>
            <h2 className="card-title">
              {resolveContent(
                `skillsFramework.tier.${GRADE_TIER[screen.grade]}`,
                lang,
                skillsFrameworkTierLabels[GRADE_TIER[screen.grade]],
              )}
            </h2>
            <button
              type="button"
              className="btn-ghost syllabus-nav-btn"
              onClick={() => navigateGrade(1)}
              disabled={gradeIndex === -1 || gradeIndex >= AVAILABLE_GRADES.length - 1}
            >
              {t("syllabusView.nextGrade")} <span aria-hidden="true">▶</span>
            </button>
          </div>
        )}

        {screen.name === "tabs" && (
          <div className="subject-practice-tabs">
            <button
              type="button"
              className={screen.tab === "syllabus" ? "active" : ""}
              onClick={() => selectTab("syllabus")}
            >
              {t("subjectPage.syllabusTab")}
            </button>
            <button
              type="button"
              className={screen.tab === "activity" ? "active" : ""}
              onClick={() => selectTab("activity")}
            >
              {t("subjectPage.activityTab")}
            </button>
          </div>
        )}

        {screen.name === "tabs" && screen.tab === "activity" &&
          (hasAnyActivity ? (
            <div className="card activity-tab">
              <ListToolbar query={query} onQueryChange={setQuery} />
              {filteredActivities.length === 0 ? (
                <p className="syllabus-empty-state">
                  {gradeActivities.length === 0 ? t("syllabusView.emptyState") : t("subjectPage.noResults")}
                </p>
              ) : (
                <div className="activity-button-grid">
                  {filteredActivities.map((activity) => (
                    <div key={activity.key} className="activity-standalone-tile">
                      <button
                        type="button"
                        className={`btn activity-standalone-button${activity.key === activitySlug ? " activity-standalone-button-highlighted" : ""}`}
                        onClick={activity.onSelect}
                      >
                        <span aria-hidden="true">{activity.icon}</span> {activity.label}
                      </button>
                      {/* 048-syllabus-progress-score (US2): the same status+score the Syllabus
                       *  tab shows for the backing competency, threaded through via
                       *  activitiesForRow's rowStatus rather than recomputed here — omitted
                       *  entirely for a "Reference" (untracked) activity, matching that tab. */}
                      {activity.statusLabel !== undefined && activity.statusLabel !== "Reference" && (
                        <span
                          className={`activity-standalone-status activity-standalone-status-${activity.statusLabel === "Passed" ? "passed" : "not-yet"}`}
                        >
                          {activity.statusIcon !== null && activity.statusIcon !== undefined && (
                            <span aria-hidden="true">{activity.statusIcon}</span>
                          )}{" "}
                          {statusText(activity.statusLabel, lang)}
                          {activity.score !== undefined && (
                            <span className="activity-standalone-score">
                              {" "}
                              {t("syllabusView.scoreFraction", {
                                correct: activity.score.correct,
                                total: activity.score.total,
                              })}
                            </span>
                          )}
                        </span>
                      )}
                      {/* someimprovements.md (#8b): the tile itself starts a session on click
                       *  (item #11) — this separate corner link is the only way to reach the
                       *  activity's own crawlable page (seo/routes.ts's activityRoutes()) without
                       *  overloading that same click. */}
                      <Link
                        to={`/${lang}/${subjectId ?? ""}/${tierUrlSegment(GRADE_TIER[screen.grade])}/activity/${activity.key}.html`}
                        className="activity-standalone-tile-link"
                        aria-label={t("syllabusView.openActivityPageAriaLabel", { label: activity.label })}
                      >
                        ℹ
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="practice-tab-coming-soon">{t("subjectPage.comingSoon")}</p>
          ))}

        {screen.name === "tabs" && screen.tab === "syllabus" && (() => {
          const highlightedRowId =
            itemSlug !== undefined ? rows.find((row) => urlSlugForRow(row) === itemSlug)?.id : undefined;
          return (
            <SyllabusView
              rows={filteredRows}
              filtered={filteredRows.length !== rows.length}
              toolbar={
                <ListToolbar
                  query={query}
                  onQueryChange={setQuery}
                  {...(showStatusFilter ? { statusFilter, onStatusFilterChange: setStatusFilter } : {})}
                />
              }
              lang={lang}
              subjectId={subjectId ?? ""}
              grade={GRADE_TIER[screen.grade]}
              {...(passedTotal !== undefined ? { passedTotal } : {})}
              {...(highlightedRowId !== undefined ? { highlightedRowId } : {})}
              onRandomSelect={(row) => {
                const activity = row.activities[Math.floor(Math.random() * row.activities.length)];
                activity?.onSelect();
              }}
            />
          );
        })()}

        {screen.name === "tabs" && <AdSquareCard />}

        {screen.name === "session" && (
          <PracticeSession
            key={`${activeChildId}-${screen.selections.map((s) => `${s.exerciseKey}-${s.grade}`).join(",")}`}
            childId={activeChildId}
            selections={screen.selections}
            onComplete={() => {
              syncedParamsKey.current = screen.returnParamsKey;
              navigate(screen.returnPath, { replace: true });
              setScreen(screen.returnTo ?? { name: "tabs", tab: "activity", grade: defaultGrade() });
            }}
          />
        )}
      </section>
      <BuildInfo subjectId="math" />
    </main>
  );
}
