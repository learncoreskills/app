import { getLanguagePreference, type Language } from "@learncoreskills/preferences";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";

import "./App.css";
import "./components/nav/AppNav.css";
import { useRouteMetadata } from "./hooks/useRouteMetadata.js";
import { BuildInfo } from "./components/BuildInfo.js";
import { useTranslation } from "./i18n/useTranslation.js";
import { useAnalytics } from "./analytics/webAnalytics.js";
import { LegalPage } from "./components/LegalPage.js";
import { SiteFooter } from "./components/SiteFooter.js";
import { HomeMarketing } from "./components/HomeMarketing.js";
import { HomeIntro } from "./components/HomeIntro.js";
import { NotFoundPage } from "./components/NotFoundPage.js";
import { AppNav } from "./components/nav/AppNav.js";
import { useLanguagePreference } from "./components/nav/useLanguagePreference.js";
import { StorageUnavailableNotice } from "./components/StorageUnavailableNotice.js";
import { Suspense, lazy, useEffect } from "react";
import { SeaLoading } from "./components/sea/SeaLoading.js";
import { isSeaSegment } from "./domain/sea/seaRoutes.js";
import { useOpenSeas } from "./domain/sea/seaWorlds.js";
import { SwitchKidCard } from "./components/SwitchKidCard.js";
import { SwitchLanguageCard } from "./components/SwitchLanguageCard.js";
import { ProfilesProvider, useProfiles } from "./hooks/useProfiles.js";
import { useCommunitySync } from "./community/useCommunity.js";
import { runProgressMigration } from "./storage/progressMigration.js";

// Load-time: the practice engine, parent area and docs/blog pages are separate chunks fetched on
// first visit, so the first screen (home, legal pages) doesn't download the whole app.
const BlogIndex = lazy(() =>
  import("./components/docs/BlogIndex.js").then((m) => ({ default: m.BlogIndex })),
);
const BlogPostPage = lazy(() =>
  import("./components/docs/BlogPostPage.js").then((m) => ({ default: m.BlogPostPage })),
);
const DocPage = lazy(() =>
  import("./components/docs/DocPage.js").then((m) => ({ default: m.DocPage })),
);
const DocsIndex = lazy(() =>
  import("./components/docs/DocsIndex.js").then((m) => ({ default: m.DocsIndex })),
);
const DocsLayout = lazy(() =>
  import("./components/docs/DocsLayout.js").then((m) => ({ default: m.DocsLayout })),
);
const ParentArea = lazy(() =>
  import("./components/parent/ParentArea.js").then((m) => ({ default: m.ParentArea })),
);
const AdminFriendsPage = lazy(() =>
  import("./components/parent/AdminFriendsPage.js").then((m) => ({ default: m.AdminFriendsPage })),
);
const BackupPage = lazy(() =>
  import("./components/parent/BackupPage.js").then((m) => ({ default: m.BackupPage })),
);
const CommunityPage = lazy(() =>
  import("./components/parent/CommunityPage.js").then((m) => ({ default: m.CommunityPage })),
);
const SeaHomePage = lazy(() => import("./components/sea/SeaHomePage.js").then((m) => ({ default: m.SeaHomePage })));
const SeaPage = lazy(() => import("./components/sea/SeaPage.js").then((m) => ({ default: m.SeaPage })));
const MentalMathSheetPage = lazy(() =>
  import("./components/MentalMathSheetPage.js").then((m) => ({ default: m.MentalMathSheetPage })),
);
const MentalMathLegacyRedirect = lazy(() =>
  import("./components/MentalMathSheetPage.js").then((m) => ({
    default: m.MentalMathLegacyRedirect,
  })),
);
const MathTipsListPage = lazy(() =>
  import("./components/MathTipsListPage.js").then((m) => ({ default: m.MathTipsListPage })),
);
const MathTipsDrillPage = lazy(() =>
  import("./components/MathTipsDrillPage.js").then((m) => ({ default: m.MathTipsDrillPage })),
);
const MathTipsSheetPage = lazy(() =>
  import("./components/MathTipsSheetPage.js").then((m) => ({ default: m.MathTipsSheetPage })),
);
const MathTipsLessonPage = lazy(() =>
  import("./components/MathTipsLessonPage.js").then((m) => ({ default: m.MathTipsLessonPage })),
);
const SubjectPracticePage = lazy(() =>
  import("./components/SubjectPracticePage.js").then((m) => ({ default: m.SubjectPracticePage })),
);

// FR-009/FR-010: fires once, at module load (app startup), never blocking the shell's first
// render — mirrors exerciseRegistry.ts's module-scope self-init. A rejection here (e.g. storage
// unavailable) must not surface as an unhandled rejection; isStorageAvailable/StorageUnavailableNotice
// is the app's own signal to the user for that case.
void runProgressMigration().catch(() => {});

/** 022-home-subjects-navigation: add-child + subjects list — the activity picker and practice
 *  session live on each subject's own route (SubjectPracticePage).
 *  023-persistent-nav-menu (menu-restructure amendment, FR-006/FR-010/FR-011a/FR-016):
 *  SwitchKidCard and SwitchLanguageCard render here, the same way SubjectsList does once a child
 *  is active — replacing both the old ProfileManager (child creation/switching) and the in-menu
 *  SwitchKidPanel/LanguageFlagControl popovers.
 *  someimprovements.md #14: neither card is shown unconditionally anymore. SwitchKidCard shows
 *  whenever no kid is active yet (its own empty-state heading covers that case) OR the user asked
 *  for it via AppNav's "Switch kid" link (`#switch-kid` hash) — once a kid is active it otherwise
 *  stays out of the way. SwitchLanguageCard only ever shows on request, via the "Switch language"
 *  link's `#switch-language` hash, since a language is always considered "selected" (the URL always
 *  has one). */
function HomePage() {
  const { children, activeChildId, createProfile, switchProfile, setAvatar } = useProfiles();
  const { setLanguage } = useLanguagePreference();
  const { hash } = useLocation();
  const { lang } = useTranslation();
  const navigate = useNavigate();
  // 096: whoever starts to play arrives on the main page, with every subject; it drops the `#switch-kid` part.
  const openHome = () => navigate(`/${lang}/`);

  const showKidCard = activeChildId === null || hash === "#switch-kid";
  const showLanguageCard = hash === "#switch-language";

  // The nav's "Who's learning?" link targets #switch-kid; react-router doesn't scroll to hashes
  // itself, so bring the alias input into view (and focus it) once the card has rendered.
  useEffect(() => {
    if (hash === "#switch-kid") {
      const input = document.getElementById("switch-kid-alias-input");
      input?.scrollIntoView?.({ block: "center" });
      input?.focus({ preventScroll: true });
    } else if (hash === "#switch-language") {
      document.getElementById("switch-language")?.scrollIntoView?.({ block: "start" });
    }
  }, [hash]);

  // 096: for a child who plays, home is the main page of the game: all the seas. The parent articles stay on the
  // public page.
  if (activeChildId !== null && !showKidCard && !showLanguageCard) {
    return (
      <Suspense fallback={<SeaLoading at="home" />}>
        <SeaHomePage screen="home" />
      </Suspense>
    );
  }

  return (
    <div className="home-space">
    <main className="app-shell">
      {showLanguageCard && <SwitchLanguageCard setLanguage={setLanguage} />}
      {showKidCard && (
        <SwitchKidCard
          profiles={children}
          activeChildId={activeChildId}
          onCreate={(alias, birthYear) => {
            createProfile(alias, birthYear);
            openHome();
          }}
          onSwitch={(childId) => {
            switchProfile(childId);
            openHome();
          }}
          onSetAvatar={setAvatar}
        />
      )}
      {activeChildId === null && <HomeIntro />}
      {activeChildId === null && <HomeMarketing />}
      <BuildInfo subjectId="math" />
    </main>
    </div>
  );
}

/** 096: the child's collection, shared by every subject: `/collection`, `/collection/<creature>`, `/collection/captain`. */
function CollectionPage() {
  const { card } = useParams<{ card?: string }>();
  return (
    <Suspense fallback={<SeaLoading at="home" />}>
      <SeaHomePage screen="collection" card={card} />
    </Suspense>
  );
}

/** 095, 096: the address space of a subject a child can play is its sea (`/mathematics`, `/mathematics/fractions`, `/mathematics/fractions/g1`,
 *  `/mathematics/fractions/g1/<activity>`). The syllabus addresses (grade first:
 *  `/mathematics/g1/fr/...`) and every subject still in the mist keep their own pages. */
function SubjectOrSea() {
  const { subjectId, grade, topic, skill } = useParams<{ subjectId: string; grade?: string; topic?: string; skill?: string }>();
  const sea = useOpenSeas().find((s) => s.id === subjectId);
  if (sea !== undefined && isSeaSegment(sea, grade)) {
    // Its own fallback: the frame is there while the code of the sea is on its way.
    return (
      <Suspense fallback={<SeaLoading />}>
        <SeaPage key={sea.id} sea={sea} world={grade} grade={topic} activity={skill} />
      </Suspense>
    );
  }
  return <SubjectPracticePage />;
}

/** The first atlas used `/atlas/...`; those addresses now live under `/mathematics`. */
function AtlasRedirect() {
  const { lang, world, grade } = useParams<{ lang: string; world?: string; grade?: string }>();
  const rest = [world, grade].filter((p): p is string => p !== undefined).join("/");
  return <Navigate replace to={`/${lang}/mathematics${rest === "" ? "" : `/${rest}`}`} />;
}

/** 027-seo-optimization: everything under `/:lang` — react-router has no built-in "constrain this
 *  param to one of these literal values" syntax, so an unrecognized `:lang` (anything but "en"/
 *  "fr") redirects to the same path under "en" rather than rendering with a bogus language value
 *  (contracts/language-routing.contract.md's route shape, `/:lang(en|fr)/...`, expressed this way
 *  in actual react-router code). */
function LanguageRoutes() {
  const { lang } = useParams<{ lang: string }>();
  if (lang !== "en" && lang !== "fr") {
    return <Navigate to="/en/" replace />;
  }

  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/collection" element={<CollectionPage />} />
        <Route path="/collection/:card" element={<CollectionPage />} />
        <Route path="/mathematics/math-sheet" element={<MentalMathSheetPage />} />
        <Route path="/mathematics/math-sheet/:level" element={<MentalMathSheetPage />} />
        <Route path="/mathematics/math-tips" element={<MathTipsListPage />} />
        <Route path="/mathematics/math-tips/:lesson" element={<MathTipsLessonPage />} />
        <Route path="/mathematics/math-tips/:lesson/drill" element={<MathTipsDrillPage />} />
        <Route path="/mathematics/math-tips/:lesson/sheet" element={<MathTipsSheetPage />} />
        {/* The sheet used to live at /mathematics/mental-math; keep old links working. */}
        <Route path="/mathematics/mental-math" element={<MentalMathLegacyRedirect />} />
        <Route path="/mathematics/mental-math/:level" element={<MentalMathLegacyRedirect />} />
        <Route path="/:subjectId" element={<SubjectOrSea />} />
        {/* Grade and tab are part of the URL: `/:subjectId/:grade` is the Syllabus tab and
         *  `/:subjectId/:grade/activity` the Activity tab, so a refresh or shared link keeps both.
         *  The bare `/:subjectId` redirects to the default grade (SubjectPracticePage). */}
        <Route path="/:subjectId/:grade" element={<SubjectOrSea />} />
        <Route path="/:subjectId/:grade/activity" element={<SubjectPracticePage />} />
        {/* Mathematics nests topic, skill and activity under the grade (no "syllabus" word):
         *  `/:grade/:topic` (its skills), `/:grade/:topic/activities` (its activities),
         *  `/:grade/:topic/:skill` (one skill), `.../:skill/activities` and `.../activities/:activitySlug`.
         *  Every prefix is a page. The static `activities` segment outranks `:skill`. */}
        <Route path="/:subjectId/:grade/:topic" element={<SubjectOrSea />} />
        <Route path="/:subjectId/:grade/:topic/activities" element={<SubjectPracticePage />} />
        <Route path="/:subjectId/:grade/:topic/:skill" element={<SubjectOrSea />} />
        <Route
          path="/:subjectId/:grade/:topic/:skill/activities"
          element={<SubjectPracticePage />}
        />
        <Route
          path="/:subjectId/:grade/:topic/:skill/activities/:activitySlug"
          element={<SubjectPracticePage />}
        />
        {/* someimprovements.md (#8): deep links into the same subject page, opened to a specific
         *  syllabus row or activity — SubjectPracticePage reads the extra param via useParams and
         *  picks the matching tab/grade/row itself; no separate page template.
         *  041-syllabus-grade-url-structure (T018, research.md Decision 4): the new grade-scoped
         *  deep-link routes are added ALONGSIDE the old flat ones below, not in their place — the
         *  static redirect page (prerenderEntry.ts) only helps a fresh load/crawler fetch of an old
         *  URL; an in-app client-side navigation to an old link is handled entirely by react-router
         *  and never touches that static file, so the old routes must keep resolving here too. */}
        <Route
          path="/:subjectId/:grade/syllabus/:itemSlug.html"
          element={<SubjectPracticePage />}
        />
        <Route
          path="/:subjectId/:grade/activity/:activitySlug.html"
          element={<SubjectPracticePage />}
        />
        <Route path="/:subjectId/activities/:activitySlug.html" element={<SubjectPracticePage />} />
        <Route path="/:subjectId/:itemSlug.html" element={<SubjectPracticePage />} />
        <Route
          path="/docs"
          element={
            <DocsLayout>
              <DocsIndex />
            </DocsLayout>
          }
        />
        <Route
          path="/docs/:id"
          element={
            <DocsLayout>
              <DocPage />
            </DocsLayout>
          }
        />
        <Route
          path="/blog"
          element={
            <DocsLayout>
              <BlogIndex />
            </DocsLayout>
          }
        />
        <Route
          path="/blog/:id"
          element={
            <DocsLayout>
              <BlogPostPage />
            </DocsLayout>
          }
        />
        <Route path="/parent" element={<ParentArea />} />
        <Route path="/parent/backup" element={<BackupPage />} />
        <Route path="/parent/community" element={<CommunityPage />} />
        <Route path="/admin/friends" element={<AdminFriendsPage />} />
        <Route path="/atlas" element={<AtlasRedirect />} />
        <Route path="/atlas/:world" element={<AtlasRedirect />} />
        <Route path="/atlas/:world/:grade" element={<AtlasRedirect />} />
        <Route path="/privacy" element={<LegalPage page="privacy" />} />
        <Route path="/about" element={<LegalPage page="about" />} />
        <Route path="/contact" element={<LegalPage page="contact" />} />
        <Route path="/terms" element={<LegalPage page="terms" />} />
        {/* 047-flatten-subject-urls (FR-006, research.md Decision 3): any unmatched path under
         *  `/:lang` — including the removed `/subjects/...` shape — 404s cleanly here instead of
         *  rendering blank, while staying inside the language chrome (AppNav keeps showing, the
         *  `:lang` segment stays in the address bar). */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

/** someimprovements.md #15: a bare/unprefixed path (no `:lang` segment yet) redirects to the
 *  stored `localStorage` language preference rather than being hardcoded to "en" — otherwise a
 *  visitor who already picked French keeps landing back on `/en/` every time they open a bare
 *  link, which is exactly what looked like "the flag and the url prefix are not linked". Reads
 *  the preference directly (not via `useLanguagePreference()`) since these redirects render
 *  outside any language-aware context and only need the value once, synchronously. */
function bareLanguagePrefix(): Language {
  return getLanguagePreference(window.localStorage);
}

/** Renders the routes and the persistent chrome that reads/writes profile state — split out from
 *  App() so it can sit inside ProfilesProvider and share the one useProfiles() instance with
 *  every other consumer (AppNav, HomePage, SubjectPracticePage, ParentArea).
 *  027-seo-optimization: every page route now lives under `/:lang` (FR-010), with every
 *  pre-existing bare path redirecting to the preferred-language equivalent (FR-012, and
 *  someimprovements.md #15) so old links keep working. */
function AppShell() {
  const lang = bareLanguagePrefix();
  return (
    <BrowserRouter>
      <RouteMetadata />
      <AppNav />
      <StorageUnavailableNotice />
      <Routes>
        <Route path="/:lang/*" element={<LanguageRoutes />} />
        <Route path="/" element={<Navigate to={`/${lang}/`} replace />} />
        <Route path="/docs" element={<Navigate to={`/${lang}/docs`} replace />} />
        <Route path="/docs/:id" element={<BareRedirect prefix="/docs" />} />
        <Route path="/blog" element={<Navigate to={`/${lang}/blog`} replace />} />
        <Route path="/blog/:id" element={<BareRedirect prefix="/blog" />} />
        <Route path="/parent" element={<Navigate to={`/${lang}/parent`} replace />} />
        {/* 047-flatten-subject-urls (FR-006, research.md Decision 3): a bare unmatched path with
         *  no recognizable `:lang` segment gets the same 404 treatment rather than staying blank. */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <SiteFooter />
    </BrowserRouter>
  );
}

/** Renders nothing; lives inside the router so `useRouteMetadata` can read the location. */
function RouteMetadata() {
  useRouteMetadata();
  const { activeChildId } = useProfiles();
  useAnalytics(undefined, undefined, activeChildId !== null);
  useCommunitySync(activeChildId);
  return null;
}

/** A bare legacy path with one dynamic segment (e.g. `/subjects/:subjectId`) redirects to its
 *  preferred-language equivalent, preserving that segment (FR-012, someimprovements.md #15). */
function BareRedirect({ prefix }: { prefix: string }) {
  const params = useParams();
  const segment = Object.values(params)[0] ?? "";
  return <Navigate to={`/${bareLanguagePrefix()}${prefix}/${segment}`} replace />;
}

export function App() {
  return (
    <ProfilesProvider>
      <AppShell />
    </ProfilesProvider>
  );
}
