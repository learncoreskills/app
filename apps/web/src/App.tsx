import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";

import "./App.css";
import "./components/nav/AppNav.css";
import { BuildInfo } from "./components/BuildInfo.js";
import { BlogIndex } from "./components/docs/BlogIndex.js";
import { BlogPostPage } from "./components/docs/BlogPostPage.js";
import { DocPage } from "./components/docs/DocPage.js";
import { DocsIndex } from "./components/docs/DocsIndex.js";
import { DocsLayout } from "./components/docs/DocsLayout.js";
import { AppNav } from "./components/nav/AppNav.js";
import { useLanguagePreference } from "./components/nav/useLanguagePreference.js";
import { ParentArea } from "./components/parent/ParentArea.js";
import { SubjectPracticePage } from "./components/SubjectPracticePage.js";
import { SubjectsList } from "./components/SubjectsList.js";
import { SwitchKidCard } from "./components/SwitchKidCard.js";
import { SwitchLanguageCard } from "./components/SwitchLanguageCard.js";
import { useProfiles } from "./hooks/useProfiles.js";

/** Scrolls to the card named by the URL hash (`#switch-kid` / `#switch-language`) whenever it
 *  changes — used by AppNav's "Switch kid"/"Switch language" links to land the user on the right
 *  home-page card after navigating there from any other page (023-persistent-nav-menu
 *  menu-restructure amendment, FR-006/FR-011a). */
function useScrollToHashCard(): void {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash !== "#switch-kid" && hash !== "#switch-language") return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);
}

/** 022-home-subjects-navigation: add-child + subjects list — the activity picker and practice
 *  session live on each subject's own route (SubjectPracticePage).
 *  023-persistent-nav-menu (menu-restructure amendment, FR-006/FR-010/FR-011a/FR-016):
 *  SwitchKidCard and SwitchLanguageCard now render here unconditionally, the same way
 *  SubjectsList does once a child is active — replacing both the old ProfileManager (child
 *  creation/switching) and the in-menu SwitchKidPanel/LanguageFlagControl popovers. SwitchKidCard
 *  covers the "no child active yet" case itself (its own empty-state heading), so no separate
 *  conditional component is needed for that case anymore. */
function HomePage() {
  const { children, activeChildId, createProfile, switchProfile } = useProfiles();
  const { language, setLanguage } = useLanguagePreference();
  useScrollToHashCard();

  return (
    <main className="app-shell">
      {activeChildId !== null && <SubjectsList />}

      <SwitchKidCard
        profiles={children}
        activeChildId={activeChildId}
        onCreate={createProfile}
        onSwitch={switchProfile}
      />

      <SwitchLanguageCard language={language} setLanguage={setLanguage} />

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
