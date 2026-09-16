import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

import "./App.css";
import { BuildInfo } from "./components/BuildInfo.js";
import { BlogIndex } from "./components/docs/BlogIndex.js";
import { BlogPostPage } from "./components/docs/BlogPostPage.js";
import { DocPage } from "./components/docs/DocPage.js";
import { DocsIndex } from "./components/docs/DocsIndex.js";
import { DocsLayout } from "./components/docs/DocsLayout.js";
import { ParentArea } from "./components/parent/ParentArea.js";
import { ProfileManager } from "./components/ProfileManager.js";
import { SubjectPracticePage } from "./components/SubjectPracticePage.js";
import { SubjectsList } from "./components/SubjectsList.js";
import { useProfiles } from "./hooks/useProfiles.js";

/** 022-home-subjects-navigation: add-child + subjects list only — the activity picker and practice session live on each subject's own route (SubjectPracticePage). */
function HomePage() {
  const { children, activeChildId, createProfile, switchProfile } = useProfiles();

  return (
    <main className="app-shell">
      <header className="app-header">
        <span className="app-mascot" aria-hidden="true">
          🦉
        </span>
        <h1 className="app-title">Learn Core Skills</h1>
        <nav className="app-header-links" aria-label="Parent and teacher links">
          <Link to="/docs" className="app-docs-link">
            Documentation
          </Link>
          <Link to="/parent" className="app-docs-link">
            Parent Area
          </Link>
        </nav>
      </header>

      <ProfileManager
        profiles={children}
        activeChildId={activeChildId}
        onCreate={createProfile}
        onSwitch={switchProfile}
      />

      {activeChildId !== null && <SubjectsList />}

      <BuildInfo />
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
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
