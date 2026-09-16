import { BrowserRouter, Route, Routes } from "react-router-dom";

import "./App.css";
import "./components/nav/AppNav.css";
import "./components/nav/SwitchPanels.css";
import { BuildInfo } from "./components/BuildInfo.js";
import { BlogIndex } from "./components/docs/BlogIndex.js";
import { BlogPostPage } from "./components/docs/BlogPostPage.js";
import { DocPage } from "./components/docs/DocPage.js";
import { DocsIndex } from "./components/docs/DocsIndex.js";
import { DocsLayout } from "./components/docs/DocsLayout.js";
import { AppNav } from "./components/nav/AppNav.js";
import { SwitchPanels } from "./components/nav/SwitchPanels.js";
import { useLanguagePreference } from "./components/nav/useLanguagePreference.js";
import { ParentArea } from "./components/parent/ParentArea.js";
import { SubjectPracticePage } from "./components/SubjectPracticePage.js";
import { SubjectsList } from "./components/SubjectsList.js";
import { ProfilesProvider, useProfiles } from "./hooks/useProfiles.js";

/** 022-home-subjects-navigation: add-child + subjects list — the activity picker and practice
 *  session live on each subject's own route (SubjectPracticePage).
 *  023-persistent-nav-menu (menu-restructure amendment, FR-006/FR-010/FR-011a/FR-016):
 *  SwitchKidCard and SwitchLanguageCard now render here unconditionally, the same way
 *  SubjectsList does once a child is active — replacing both the old ProfileManager (child
 *  creation/switching) and the in-menu SwitchKidPanel/LanguageFlagControl popovers. SwitchKidCard
 *  covers the "no child active yet" case itself (its own empty-state heading), so no separate
 *  conditional component is needed for that case anymore. */
function HomePage() {
  const { activeChildId } = useProfiles();

  return (
    <main className="app-shell">
      {activeChildId !== null && <SubjectsList />}
      <BuildInfo />
    </main>
  );
}

/** Renders the routes and the persistent chrome that reads/writes profile state — split out from
 *  App() so it can sit inside ProfilesProvider and share the one useProfiles() instance with
 *  every other consumer (AppNav, HomePage, SubjectPracticePage, ParentArea). */
function AppShell() {
  const { children, activeChildId, createProfile, switchProfile } = useProfiles();
  const { language, setLanguage } = useLanguagePreference();

  return (
    <BrowserRouter>
      <AppNav />
      <SwitchPanels
        profiles={children}
        activeChildId={activeChildId}
        onSwitchKid={switchProfile}
        onCreateKid={createProfile}
        language={language}
        setLanguage={setLanguage}
      />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/subjects/:subjectId" element={<SubjectPracticePage />} />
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
      </Routes>
    </BrowserRouter>
  );
}

export function App() {
  return (
    <ProfilesProvider>
      <AppShell />
    </ProfilesProvider>
  );
}
