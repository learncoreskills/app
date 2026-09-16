import { BrowserRouter, Route, Routes } from "react-router-dom";

import "./App.css";
import "./components/nav/AppNav.css";
import { BuildInfo } from "./components/BuildInfo.js";
import { BlogIndex } from "./components/docs/BlogIndex.js";
import { BlogPostPage } from "./components/docs/BlogPostPage.js";
import { DocPage } from "./components/docs/DocPage.js";
import { DocsIndex } from "./components/docs/DocsIndex.js";
import { DocsLayout } from "./components/docs/DocsLayout.js";
import { AppNav } from "./components/nav/AppNav.js";
import { ParentArea } from "./components/parent/ParentArea.js";
import { ProfileManager } from "./components/ProfileManager.js";
import { SubjectPracticePage } from "./components/SubjectPracticePage.js";
import { SubjectsList } from "./components/SubjectsList.js";
import { useProfiles } from "./hooks/useProfiles.js";

/** 022-home-subjects-navigation: add-child + subjects list only — the activity picker and practice session live on each subject's own route (SubjectPracticePage).
 *  023-persistent-nav-menu FR-010: once a child is active, ProfileManager no longer renders here —
 *  the persistent nav's switch-kid control is the only place that flow lives from then on. */
function HomePage() {
  const { children, activeChildId, createProfile, switchProfile } = useProfiles();

  return (
    <main className="app-shell">
      {activeChildId === null && (
        <ProfileManager
          profiles={children}
          activeChildId={activeChildId}
          onCreate={createProfile}
          onSwitch={switchProfile}
        />
      )}

      {activeChildId !== null && <SubjectsList />}

      <BuildInfo />
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppNav />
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
