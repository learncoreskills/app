import type { ChildProfile } from "@learncoreskills/profiles";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { subjectLabels } from "../../curriculum.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import { LanguageFlagControl } from "./LanguageFlagControl.js";
import { SwitchKidPanel } from "./SwitchKidPanel.js";
import { useLanguagePreference } from "./useLanguagePreference.js";

function formatGrade(grade: ChildProfile["currentGrade"]): string {
  if (grade === null || grade === undefined) return "No grade set";
  return grade === "P" ? "P" : `G${grade}`;
}

/** Derives the current-page label and visual skin from the route, so every page automatically
 *  stays correct without each page remembering to announce itself (research.md item 2). */
function useCurrentPage(): { label: string; skin: "playful" | "professional" } {
  const { pathname } = useLocation();

  if (pathname === "/") return { label: "Home", skin: "playful" };
  if (pathname.startsWith("/subjects/")) {
    const subjectId = pathname.split("/")[2] ?? "";
    return { label: subjectLabels[subjectId] ?? subjectId, skin: "playful" };
  }
  if (pathname.startsWith("/docs")) return { label: "Documentation", skin: "professional" };
  if (pathname.startsWith("/blog")) return { label: "Blog", skin: "professional" };
  if (pathname === "/parent") return { label: "Parent Area", skin: "professional" };
  return { label: "Home", skin: "playful" };
}

/** 023-persistent-nav-menu: the single shared persistent menu shown on every page, replacing the
 *  formerly duplicated per-page headers (home/subject "playful" header, docs/blog/parent
 *  "professional" nav). Mounted once in App.tsx above <Routes>, not per-route. */
export function AppNav() {
  const { label, skin } = useCurrentPage();
  const { children, activeChildId, createProfile, switchProfile } = useProfiles();
  const { language, setLanguage } = useLanguagePreference();
  const [isSwitchKidOpen, setIsSwitchKidOpen] = useState(false);

  const activeChild = children.find((c) => c.id === activeChildId) ?? null;

  return (
    <header className={`app-nav app-nav--${skin}`}>
      <nav className="app-nav-bar" aria-label="App navigation">
        <span className="app-nav-current-page">{label}</span>

        <details className="app-nav-details">
          <summary className="app-nav-details-summary">Menu</summary>
          <div className="app-nav-details-body">
            <div className="app-nav-links">
              <Link to="/" className="app-nav-link">
                Home
              </Link>
              <Link to="/docs" className="app-nav-link">
                Documentation
              </Link>
              <Link to="/blog" className="app-nav-link">
                Blog
              </Link>
              <Link to="/parent" className="app-nav-link">
                Parent Area
              </Link>
            </div>

            <div className="app-nav-child">
              {activeChild !== null ? (
                <>
                  <span className="app-nav-child-name">{activeChild.alias}</span>
                  <span className="profile-grade-badge">{formatGrade(activeChild.currentGrade)}</span>
                </>
              ) : (
                <span className="app-nav-child-invite">Add or choose a child</span>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setIsSwitchKidOpen((open) => !open)}
              >
                Switch kid
              </button>
            </div>

            <LanguageFlagControl language={language} setLanguage={setLanguage} />
          </div>
        </details>
      </nav>

      {isSwitchKidOpen && (
        <SwitchKidPanel
          profiles={children}
          activeChildId={activeChildId}
          onCreate={createProfile}
          onSwitch={switchProfile}
          onClose={() => setIsSwitchKidOpen(false)}
        />
      )}
    </header>
  );
}
