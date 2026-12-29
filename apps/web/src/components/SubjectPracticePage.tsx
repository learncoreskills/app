import { useEffect, useRef, useState } from "react";
import { ListIntro } from "./ListIntro.js";
import { SkillEnrichmentCard } from "./SkillEnrichmentCard.js";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { exerciseName, exercises } from "../domain/session/exerciseRegistry.js";
import { useChildGrade } from "../hooks/useChildGrade.js";
import { useMasterySignals } from "../hooks/useMasterySignals.js";
import { useProfiles } from "../hooks/useProfiles.js";
import { NotFoundPage } from "./NotFoundPage.js";
import { useSubjectLoadState } from "../hooks/useSubjectLoadState.js";
import { tipKey } from "../i18n/seaStrings.js";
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
  subjectLabelFor,
  activityKeyFromUrlSlug,
  activityUrlSlug,
  tierUrlSegment,
  urlSlugForRow,
  type SyllabusRow,
} from "../domain/curriculum/subjectSyllabus.js";
import { summarizeRows } from "../domain/curriculum/progress.js";
import { legacyMathematicsRedirect, subjectActivityPath, subjectSectionPath, usesTopicNestedUrls } from "../domain/curriculum/subjectPaths.js";
import { buildMathematicsSyllabusGrade } from "../domain/curriculum/syllabus.js";
import { syllabusLevelIntro } from "../domain/curriculum/syllabusSkills.js";
import { isMathTopicId, mathTopicIdsForTier, mathTopicDescription, mathTopicLabel } from "../domain/curriculum/topics.js";
import { BuildInfo } from "./BuildInfo.js";
import { looksOf } from "../domain/sea/creatures.js";
import { openSea, seaWorld } from "../domain/sea/seaWorlds.js";
import { stopKey } from "../domain/sea/stars.js";
import { recordRound, useQuest } from "../hooks/useQuest.js";
import { Landmark } from "./sea/drawings/Landmark.js";
import { HomePicture, MapPicture } from "./sea/drawings/shapes.js";
import { Ground } from "./sea/Ground.js";
import { SeaFrame, type Crumb } from "./sea/SeaFrame.js";
import { HOME_PATH, islandPath } from "./sea/seaNav.js";
import { PracticeSession } from "./PracticeSession.js";
import { GameSession } from "./GameSession.js";
import { SessionEndScreen, type RoundStars } from "./SessionEndScreen.js";
import type { SessionSummary } from "../hooks/usePracticeSession.js";
import { endScreenActions, navContext, positionFromPath, type EndScreenAction } from "../domain/curriculum/navContext.js";
import { ContextBar } from "./nav/ContextBar.js";
import { ProgressStats } from "./ProgressStats.js";
import { TopicIllustration } from "./TopicIllustration.js";
import { ListToolbar, type StatusFilter } from "./ListToolbar.js";
import { statusText, SyllabusView } from "./SyllabusView.js";

type Grade = "P" | 1 | 2 | 3 | 4 | 5 | 6;

type Tab = "syllabus" | "activity";

type Screen =
  // `topic` is a Mathematics topic id (topics.ts); undefined is the grade's topic overview (and
  // every other subject, which has no topics). `skill` is a syllabus row's URL slug inside a topic
  // (Mathematics's skill page, or the activities of that one skill).
  | { name: "tabs"; tab: Tab; grade: Grade; topic: string | undefined; skill: string | undefined }
  | {
      name: "session";
      selections: PracticeSessionSelection[];
      returnTo: Screen | null;
      returnPath: string;
      returnParamsKey: string;
      /** 060 US2: set once the activity ends; the end screen shows instead of the session. */
      result?: SessionSummary | undefined;
      stars?: RoundStars | undefined;
      /** Bumped by "Play again" so the session remounts fresh. */
      run?: number;
    };

const GRADE_ORDER: Grade[] = ["P", 1, 2, 3, 4, 5, 6];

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
  activityTabRoute = false,
  topic: string | undefined = undefined,
  skill: string | undefined = undefined,
): string {
  return `${subjectId ?? ""}|${grade ?? ""}|${itemSlug ?? ""}|${activitySlug ?? ""}|${activityTabRoute ? "tab" : ""}|${topic ?? ""}|${skill ?? ""}`;
}

/** The grade overview, a topic's or skill's Syllabus/Activity tab (see subjectPaths.ts for the shapes). */
function subjectPagePath(
  lang: string,
  subjectId: string | undefined,
  grade: Grade,
  topic: string | undefined,
  tab: Tab,
  skill?: string,
): string {
  return `/${lang}${subjectSectionPath(subjectId ?? "", GRADE_TIER[grade], topic, tab, skill)}`;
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
  const { subjectId, grade: gradeParam, topic: topicParam, skill: skillParam, itemSlug, activitySlug } = useParams<{
    subjectId: string;
    grade?: string;
    topic?: string;
    skill?: string;
    itemSlug?: string;
    activitySlug?: string;
  }>();
  const { activeChildId } = useProfiles();
  const { currentGrade: schoolGrade } = useChildGrade(activeChildId);
  const readMasterySignals = useMasterySignals();
  const { quest } = useQuest(activeChildId);
  const { t, lang } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  // Mathematics's Activity tab is `…/activities` (topic or skill level); every other subject's is
  // `/:subjectId/:grade/activity`. A slugged form is a single activity's page (`activitySlug`).
  const isMathRoute = usesTopicNestedUrls(subjectId);
  const isActivityTabRoute =
    activitySlug === undefined &&
    (isMathRoute ? /\/activities\/?$/ : /\/activity\/?$/).test(location.pathname);

  // someimprovements.md (#9): `exercises`/`allCompetencies` (curriculum.ts) are empty until the
  // mathematics subject module finishes its async load (029-independent-deployment's
  // subjectLoader.ts) and are only kept in sync by mutation, not a live read — so without
  // subscribing here, a page that mounts before that load resolves (the common case on a fresh
  // load/deep link) renders once with an empty `exercises` and never re-renders once loading
  // finishes, permanently stuck on the Activity tab's "coming soon" placeholder. Subscribing (and
  // triggering the load, matching every other consumer of this hook) fixes that; the subjectId is
  // the loader's own "math", not the route's "mathematics" domainKey.
  const { state: mathLoadState } = useSubjectLoadState("math");

  const pageSource = resolveSubjectPage(subjectId ?? "");
  // Only Mathematics has topics; the topic list itself comes from the loaded mathematics module,
  // so "this topic has nothing at this grade" can only be judged once that has loaded.
  const isMath = subjectId === "mathematics";
  const topicsKnown = isMath && mathLoadState === "ready";
  const routeTopic = isMath && isMathTopicId(topicParam) ? topicParam : undefined;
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
    const routeSkill = routeTopic !== undefined ? skillParam : undefined;
    if (activitySlug !== undefined || isActivityTabRoute) {
      return { name: "tabs", tab: "activity", grade: routeGrade ?? defaultGrade(), topic: routeTopic, skill: routeSkill };
    }
    if (itemSlug !== undefined) {
      const grade =
        routeGrade ?? findGradeForItemSlug(pageSource, AVAILABLE_GRADES, itemSlug) ?? defaultGrade();
      return { name: "tabs", tab: "syllabus", grade, topic: routeTopic, skill: undefined };
    }
    return { name: "tabs", tab: "syllabus", grade: routeGrade ?? defaultGrade(), topic: routeTopic, skill: routeSkill };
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
  // `navigate()` lands as a low-priority update, so on a slow machine a location from an EARLIER
  // programmatic navigation (e.g. onComplete's return to the tab) can commit after the next click
  // has already moved `screen`/`syncedParamsKey` on (a new session) — that stale location must not
  // be mistaken for the user navigating, or it resets the screen and cancels the new session.
  // `expectedKeys` lists the keys our own navigations are still due to land, oldest first; a
  // landing key clears itself and everything before it (React may skip intermediate locations).
  const syncedParamsKey = useRef(
    paramsKey(subjectId, gradeParam, itemSlug, activitySlug, isActivityTabRoute, topicParam, skillParam),
  );
  const expectedKeys = useRef<string[]>([]);
  function expectNavigationTo(key: string): void {
    syncedParamsKey.current = key;
    expectedKeys.current.push(key);
  }
  useEffect(() => {
    const nextKey = paramsKey(subjectId, gradeParam, itemSlug, activitySlug, isActivityTabRoute, topicParam, skillParam);
    const landed = expectedKeys.current.indexOf(nextKey);
    if (landed !== -1) {
      expectedKeys.current.splice(0, landed + 1);
      return;
    }
    if (nextKey === syncedParamsKey.current) return;
    expectedKeys.current = [];
    syncedParamsKey.current = nextKey;
    setScreen(computeScreenFromParams());
  }, [subjectId, gradeParam, itemSlug, activitySlug, isActivityTabRoute, topicParam, skillParam]);

  // Topics only exist once the mathematics module has loaded, so a deep link opened directly (or
  // reloaded) computed its first `screen` without the topic/skill: redo it once they are known.
  useEffect(() => {
    if (topicsKnown && topicParam !== undefined && screen.name === "tabs" && screen.topic === undefined) {
      setScreen(computeScreenFromParams());
    }
  }, [topicsKnown]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  // The topic overview has its own search/filter so a query typed there doesn't follow the user into a topic.
  const [topicQuery, setTopicQuery] = useState("");
  const [topicStatusFilter, setTopicStatusFilter] = useState<StatusFilter>("all");

  // `/:subjectId/:grade` also matches any two-segment path (e.g. the removed `/subjects/<id>`), so
  // an unknown subject there is a 404 rather than a redirect home (047-flatten-subject-urls FR-006).
  if (pageSource.kind === "not-found" && gradeParam !== undefined) {
    return <NotFoundPage />;
  }
  // Mathematics's old shapes (`…/syllabus/<slug>.html`, `…/activity`, `…/activity/<slug>.html`) no longer
  // exist — skills and activities moved under their topic — and are deliberately not redirected.
  // Non-Mathematics subjects have no topic/skill levels.
  // 057 T023: pre-migration Mathematics URLs (tier `p`, the old 14 topics and row slugs) land on
  // their new syllabus page.
  const legacyRest = isMathRoute ? /^\/[a-z]{2}\/mathematics\/(.+)$/.exec(location.pathname)?.[1] : undefined;
  const legacyTarget = legacyRest !== undefined ? legacyMathematicsRedirect(legacyRest) : undefined;
  if (legacyTarget !== undefined) {
    return <Navigate to={`/${lang}/mathematics/${legacyTarget}`} replace />;
  }
  const legacyMathShape =
    isMathRoute && (itemSlug !== undefined || /\/activity(\/|$)/.test(location.pathname) || (activitySlug !== undefined && skillParam === undefined));
  const topicLevelOnNonMath = !isMathRoute && (skillParam !== undefined || (activitySlug !== undefined && gradeParam !== undefined && topicParam !== undefined));
  if (legacyMathShape || topicLevelOnNonMath) {
    return <NotFoundPage />;
  }
  if (activeChildId === null || pageSource.kind === "not-found") {
    return <Navigate to={`/${lang}/`} replace />;
  }

  // The bare subject URL is ambiguous (every grade would share it), so land on the grade's own
  // URL; an unrecognised `:grade` segment (e.g. `/mathematics/foo`) does the same.
  const bareSubject = gradeParam === undefined && itemSlug === undefined && activitySlug === undefined;
  const unknownGrade =
    gradeParam !== undefined && itemSlug === undefined && gradeFromRouteParam(gradeParam) === undefined;
  if (bareSubject && screen.name === "tabs") {
    return <Navigate to={subjectPagePath(lang, subjectId, screen.grade, undefined, screen.tab)} replace />;
  }
  if (unknownGrade && activitySlug === undefined) {
    return <Navigate to={`/${lang}/${subjectId ?? ""}`} replace />;
  }
  // Topic segment sanity: only Mathematics has topics, and the topic must exist at this grade (judged
  // once the mathematics module has loaded). A bad one falls back to the grade's overview; so does
  // (an activity-less grade URL for Mathematics 404s above).
  if (screen.name === "tabs" && gradeParam !== undefined && itemSlug === undefined && activitySlug === undefined) {
    const badTopic =
      topicParam !== undefined &&
      topicsKnown &&
      (routeTopic === undefined || !mathTopicIdsForTier(GRADE_TIER[screen.grade]).includes(routeTopic));
    if (badTopic) {
      return <Navigate to={subjectPagePath(lang, subjectId, screen.grade, undefined, "syllabus")} replace />;
    }
  }

  // Grade, topic and tab are part of the address (`/:lang/:subjectId/:grade[/:topic][/activity]`), so
  // each is a real page: back/forward and refresh keep the selection. The resync effect above is
  // told to expect the landing so it doesn't overwrite the `screen` set here.
  function goToTab(tab: Tab, grade: Grade, topic: string | undefined, skill?: string): void {
    const path = subjectPagePath(lang, subjectId, grade, topic, tab, skill);
    if (path !== location.pathname) {
      expectNavigationTo(
        paramsKey(subjectId, tierUrlSegment(GRADE_TIER[grade]), undefined, undefined, tab === "activity", topic, skill),
      );
      navigate(path);
    }
    setScreen({ name: "tabs", tab, grade, topic, skill });
  }

  function selectTab(tab: Tab): void {
    if (screen.name === "tabs") goToTab(tab, screen.grade, screen.topic, screen.skill);
  }

  // Pushes the activity's own grade-scoped URL (seo/routes.ts's activityRoutes() shape) so the
  // address bar and breadcrumb (AppNav's useCurrentPage) reflect the activity in progress, not just
  // the subject page it was launched from. Reloading that URL re-lands on the Activity tab (the
  // info/landing view, same as the tile's own ℹ link) rather than resuming the session, since no
  // question progress is persisted — returnPath (captured before navigating) is what restores the
  // exact prior tab/grade on completion.
  function selectActivity(exercise: ExerciseDefinition, grade: Grade): void {
    const tierSegment = tierUrlSegment(GRADE_TIER[grade]);
    const topic = screen.name === "tabs" ? screen.topic : undefined;
    const slug = activityUrlSlug(exercise.key);
    const skill = isMath ? skillOwningActivity(exercise.key, topic) : undefined;
    const returnParamsKey = syncedParamsKey.current;
    expectNavigationTo(paramsKey(subjectId, tierSegment, undefined, slug, false, topic, skill));
    navigate(`/${lang}${subjectActivityPath(subjectId ?? "", GRADE_TIER[grade], topic, skill, slug)}`);
    setScreen({
      name: "session",
      selections: [{ exerciseKey: exercise.key, grade }],
      returnTo: screen,
      returnPath: location.pathname,
      returnParamsKey,
    });
  }

  // The skill (syllabus row) an activity is launched from: the skill page we are on if it has this
  // activity, else the first row of the topic that does.
  function skillOwningActivity(key: string, topic: string | undefined): string | undefined {
    const current = screen.name === "tabs" ? screen.skill : undefined;
    const candidates = rows.filter((row) => row.topic === topic && row.activities.some((a) => a.key === key));
    const owner = candidates.find((row) => urlSlugForRow(row) === current) ?? candidates[0];
    return owner !== undefined ? urlSlugForRow(owner) : undefined;
  }

  // 060 US2: what the end screen offers. The URL during a session is the activity's own, so the
  // position (and every destination) comes from it; non-Mathematics subjects have no such
  // position and only get play again / back to list.
  type SessionScreen = Extract<Screen, { name: "session" }>;
  function endActionsFor(session: SessionScreen): EndScreenAction[] {
    const position = positionFromPath(location.pathname.replace(/^\/[a-z]{2}(?=\/)/, ""));
    if (position?.view === "activity") {
      // One way on (the first, which is the owl's button) and "play again": the trail does the rest.
      const actions = endScreenActions(position).filter((action) => action.kind !== "harderLevel" && action.kind !== "backToList");
      const onward = actions.find((action) => action.kind !== "playAgain");
      return actions
        .filter((action) => action === onward || action.kind === "playAgain")
        .map((action) => ({ ...action, labelKey: action.kind === "playAgain" ? "sea.end.again" : "sea.end.next" }) as const);
    }
    return [
      { kind: "playAgain", to: location.pathname, icon: "🔁", labelKey: "endScreen.playAgain" },
      { kind: "backToList", to: session.returnPath, icon: "📋", labelKey: "endScreen.backToList" },
    ];
  }

  function handleEndAction(session: SessionScreen, action: EndScreenAction): void {
    if (action.kind === "playAgain") {
      setScreen({ ...session, result: undefined, run: (session.run ?? 0) + 1 });
      return;
    }
    if (action.kind === "backToList") {
      expectNavigationTo(session.returnParamsKey);
      navigate(session.returnPath, { replace: true });
      setScreen(session.returnTo ?? { name: "tabs", tab: "activity", grade: defaultGrade(), topic: undefined, skill: undefined });
      return;
    }
    const position = positionFromPath(action.to);
    const exercise =
      action.kind === "nextActivity" && position?.activity != null
        ? exercises.find((e) => e.key === activityKeyFromUrlSlug(position.activity!))
        : undefined;
    if (exercise !== undefined && position !== undefined) {
      // Next activity starts right away, in place, like choosing it from the list.
      expectNavigationTo(
        paramsKey(subjectId, tierUrlSegment(GRADE_TIER[session.selections[0]!.grade]), undefined, position.activity ?? undefined, false, position.topic ?? undefined, position.skill ?? undefined),
      );
      navigate(`/${lang}${action.to}`);
      setScreen({ ...session, selections: [{ exerciseKey: exercise.key, grade: session.selections[0]!.grade }], result: undefined, run: (session.run ?? 0) + 1 });
      return;
    }
    navigate(`/${lang}${action.to}`);
  }

  function navigateGrade(direction: -1 | 1): void {
    if (screen.name !== "tabs") return;
    const index = AVAILABLE_GRADES.indexOf(screen.grade);
    const nextGrade = AVAILABLE_GRADES[index + direction];
    if (nextGrade !== undefined) {
      // Keep the topic (and tab) when the next grade has it; otherwise fall back to that grade's
      // topic overview.
      const keepTopic =
        screen.topic !== undefined && mathTopicIdsForTier(GRADE_TIER[nextGrade]).includes(screen.topic);
      goToTab(isMath && !keepTopic ? "syllabus" : screen.tab, nextGrade, keepTopic ? screen.topic : undefined);
    }
  }

  // 095: every activity is played inside the one frame of the game, whatever page it was started from.
  function renderSession(session: SessionScreen, childId: string) {
    // 094: a standalone game plays on its own screen; every other activity goes through the question session.
    const only = session.selections.length === 1 ? session.selections[0]! : undefined;
    const exercise = only === undefined ? undefined : exercises.find((e) => e.key === only.exerciseKey);
    const position = isMath ? positionFromPath(location.pathname.replace(/^\/[a-z]{2}(?=\/)/, "")) : undefined;
    const world = position?.topic ?? undefined;

    function finish(result: SessionSummary, helped = false): void {
      let stars: RoundStars | undefined;
      if (isMath && only !== undefined) {
        const tier = GRADE_TIER[only.grade];
        const before = quest.stars[stopKey(tier, only.exerciseKey)] ?? 0;
        const earned = recordRound(childId, tier, only.exerciseKey, { ...result, helped });
        stars = { earned, gained: Math.max(0, earned - before), helped };
      }
      setScreen({ ...session, result, stars });
    }

    const crumbs: Crumb[] = isMath
      ? [
          { label: t("sea.home.short"), icon: <HomePicture />, onBack: () => navigate(`/${lang}${HOME_PATH}`) },
          { label: t("sea.map.short"), icon: <MapPicture />, onBack: () => navigate(`/${lang}${openSea(subjectId)?.path ?? HOME_PATH}`) },
        ]
      : [{ label: subjectLabelFor(subjectId ?? "", lang), onBack: () => handleEndAction(session, { kind: "backToList", to: session.returnPath, icon: "", labelKey: "endScreen.backToList" }) }];
    if (world !== undefined && position !== undefined) {
      crumbs.push({
        label: seaWorld(world)?.name[lang] ?? "",
        icon: <Landmark world={world} />,
        onBack: () => navigate(`/${lang}${islandPath(world, position.grade)}`),
      });
    }
    crumbs.push({ label: exercise === undefined ? t("subjectPage.activityTab") : exerciseName(exercise, lang) });
    const starCount = Object.values(quest.stars).reduce<number>((sum, n) => sum + n, 0);

    return (
      <SeaFrame crumbs={crumbs} world={world} stars={starCount}>
        <div className="sea-game">
          <Ground world={world} />
          <div className="sea-game-body">
            {session.result === undefined && exercise?.game !== undefined && (
              <GameSession
                key={`${childId}-${session.run ?? 0}-${exercise.key}`}
                childId={childId}
                exercise={exercise}
                grade={only!.grade}
                onComplete={({ helped, ...result }) => finish(result, helped)}
              />
            )}
            {session.result === undefined && exercise?.game === undefined && (
              <PracticeSession
                key={`${childId}-${session.run ?? 0}-${session.selections.map((s) => `${s.exerciseKey}-${s.grade}`).join(",")}`}
                childId={childId}
                selections={session.selections}
                timed={quest.timer || (world !== undefined && seaWorld(world)?.speed === true)}
                crew={quest.crew}
                looks={looksOf(quest)}
                {...(world !== undefined && { tip: t(tipKey(world)) })}
                {...(quest.captain !== null && { captain: quest.captain })}
                onComplete={(result, { helped }) => finish(result, helped)}
              />
            )}
            {session.result !== undefined && (
              <SessionEndScreen
                key={session.run ?? 0}
                summary={session.result}
                stars={session.stars}
                actions={endActionsFor(session)}
                onAction={(action) => handleEndAction(session, action)}
              />
            )}
          </div>
        </div>
      </SeaFrame>
    );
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

  // Mathematics: the grade page lists topics; a topic page shows only that topic's rows (and so
  // only its activities, which are derived from the rows) with progress counted within the topic.
  const allRows = rows;
  const topicId = screen.name === "tabs" ? screen.topic : undefined;
  const showTopicOverview = isMath && screen.name === "tabs" && topicId === undefined;
  if (isMath && topicId !== undefined) {
    rows = allRows.filter((row) => row.topic === topicId);
    passedTotal = { passed: rows.filter((row) => row.statusLabel === "Passed").length, total: rows.length };
  }

  // On a skill's own pages only that skill's row (and activities) is relevant; an unknown skill is a 404
  // once the rows are known.
  const activeSkill = isMath && screen.name === "tabs" ? screen.skill : undefined;
  if (activeSkill !== undefined && topicsKnown && !rows.some((row) => urlSlugForRow(row) === activeSkill)) {
    return <NotFoundPage />;
  }
  const gradeLabel =
    screen.name === "tabs"
      ? resolveContent(`skillsFramework.tier.${GRADE_TIER[screen.grade]}`, lang, skillsFrameworkTierLabels[GRADE_TIER[screen.grade]])
      : "";
  const contextPosition = positionFromPath(location.pathname.replace(/^\/[a-z]{2}(?=\/)/, ""));
  const activityRows =
    activeSkill !== undefined ? rows.filter((row) => urlSlugForRow(row) === activeSkill) : rows;

  const topicCounts = (id: string) => summarizeRows(allRows.filter((row) => row.topic === id));
  const topicNeedle = topicQuery.trim().toLowerCase();
  const visibleTopicIds =
    showTopicOverview && screen.name === "tabs"
      ? mathTopicIdsForTier(GRADE_TIER[screen.grade]).filter((id) => {
          const counts = topicCounts(id);
          return (
            (topicNeedle === "" || mathTopicLabel(id, lang).toLowerCase().includes(topicNeedle)) &&
            (topicStatusFilter === "all" ||
              (topicStatusFilter === "passed" ? counts.passed > 0 : counts.notYet > 0))
          );
        })
      : [];

  // someimprovements.md (#7/#11): one button per activity available at the selected grade, deduped
  // by exercise key since the same exercise can back more than one syllabus row — replacing
  // GradePicker's checkbox-list-plus-"Start session" flow with a direct per-activity start,
  // reusing the exact activities each row already computed for Syllabus.
  const gradeActivities = Array.from(
    new Map(activityRows.flatMap((row) => row.activities.map((activity) => [activity.key, activity]))).values(),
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

  if (screen.name === "session") return renderSession(screen, activeChildId);

  return (
    <main className="app-shell">
      <section>
        {screen.name === "tabs" && topicId === undefined && (
          <div className="card grade-nav">
            <button
              type="button"
              className="btn btn-ghost syllabus-nav-btn"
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
              className="btn btn-ghost syllabus-nav-btn"
              onClick={() => navigateGrade(1)}
              disabled={gradeIndex === -1 || gradeIndex >= AVAILABLE_GRADES.length - 1}
            >
              {t("syllabusView.nextGrade")} <span aria-hidden="true">▶</span>
            </button>
          </div>
        )}

        {isMath && screen.name === "tabs" && topicId === undefined && syllabusLevelIntro(GRADE_TIER[screen.grade], lang) !== undefined && (
          <p className="level-intro">{syllabusLevelIntro(GRADE_TIER[screen.grade], lang)}</p>
        )}

        {showTopicOverview && screen.name === "tabs" && (
          <div className="card topic-overview">
            <ListToolbar
              query={topicQuery}
              onQueryChange={setTopicQuery}
              statusFilter={topicStatusFilter}
              onStatusFilterChange={setTopicStatusFilter}
            />
            {visibleTopicIds.length === 0 ? (
              <p className="syllabus-empty-state">{t("subjectPage.noResults")}</p>
            ) : (
              <div className="topic-grid">
                {visibleTopicIds.map((id) => (
                  <Link
                    key={id}
                    to={subjectPagePath(lang, subjectId, screen.grade, id, "syllabus")}
                    className="btn topic-tile"
                  >
                    <TopicIllustration topicId={id} />
                    <span className="topic-tile-body">
                      <span className="topic-tile-name">{mathTopicLabel(id, lang)}</span>
                      <span className="topic-tile-description">{mathTopicDescription(id, lang)}</span>
                      <ProgressStats counts={topicCounts(id)} size="sm" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {isMath && screen.name === "tabs" && topicId !== undefined && contextPosition !== undefined && (
          <ContextBar
            position={contextPosition}
            pageKey={`${screen.grade}|${topicId}|${screen.skill ?? ""}|${screen.tab}`}
            topicId={topicId}
            subjectLabel={subjectLabelFor(subjectId ?? "", lang)}
            gradeLabel={gradeLabel}
            topicTitle={mathTopicLabel(topicId, lang)}
            description={mathTopicDescription(topicId, lang)}
            progress={<ProgressStats counts={summarizeRows(rows)} />}
          />
        )}

        {screen.name === "tabs" && !showTopicOverview && (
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

        {screen.name === "tabs" && !showTopicOverview && screen.tab === "activity" &&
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
                        className={`btn activity-standalone-button${activitySlug !== undefined && activity.key === activityKeyFromUrlSlug(activitySlug) ? " activity-standalone-button-highlighted" : ""}`}
                        onClick={activity.onSelect}
                      >
                        <span aria-hidden="true">{activity.icon}</span>
                        <span className="activity-standalone-text">
                          <span className="activity-standalone-name">{activity.label}</span>
                          {activity.description !== undefined && (
                            <span className="activity-standalone-description">{activity.description}</span>
                          )}
                        </span>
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
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="practice-tab-coming-soon">{t("subjectPage.comingSoon")}</p>
          ))}

        {screen.name === "tabs" && !showTopicOverview && screen.tab === "syllabus" && (() => {
          const highlightedRowId =
            isMath
              ? rows.find((row) => urlSlugForRow(row) === activeSkill)?.id
              : itemSlug !== undefined
                ? rows.find((row) => urlSlugForRow(row) === itemSlug)?.id
                : undefined;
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
              {...(passedTotal !== undefined && topicId === undefined ? { passedTotal } : {})}
              {...(highlightedRowId !== undefined ? { highlightedRowId } : {})}
              onRandomSelect={(row) => {
                const activity = row.activities[Math.floor(Math.random() * row.activities.length)];
                activity?.onSelect();
              }}
            />
          );
        })()}


        {isMath && screen.name === "tabs" && !showTopicOverview && screen.tab === "syllabus" && activeSkill !== undefined && (
          <SkillEnrichmentCard skillSlug={activeSkill} />
        )}

        {isMath && screen.name === "tabs" && !showTopicOverview && screen.tab === "syllabus" && activeSkill !== undefined &&
          topicId !== undefined && contextPosition !== undefined && (() => {
            const siblings = navContext(contextPosition).siblingSkills.flatMap((sibling) => {
              const row = rows.find((candidate) => urlSlugForRow(candidate) === sibling.slug);
              return row === undefined ? [] : [{ ...sibling, label: row.title ?? row.label }];
            });
            return (
              <nav className="card skill-siblings" aria-labelledby="skill-siblings-heading">
                <h2 id="skill-siblings-heading">{t("subjectPage.siblingSkillsHeading")}</h2>
                <ul>
                  {siblings.map((sibling) => (
                    <li key={sibling.slug}>
                      <Link to={`/${lang}${sibling.to}`}>{sibling.label}</Link>
                    </li>
                  ))}
                </ul>
                <Link
                  className="btn btn-ghost"
                  to={`/${lang}${subjectSectionPath(subjectId ?? "", GRADE_TIER[screen.grade], topicId, "activity")}`}
                >
                  {t("subjectPage.allActivities")}
                </Link>
              </nav>
            );
          })()}

        {screen.name === "tabs" && !showTopicOverview && activitySlug === undefined &&
          (screen.tab === "syllabus" || hasAnyActivity) && (
            <ListIntro kind={screen.tab === "syllabus" ? "syllabus" : "activities"} topic={topicId} />
          )}

      </section>
      <BuildInfo {...(isMath && { subjectId: "math" })} />
    </main>
  );
}
