import type { ChildProfile } from "@learncoreskills/profiles";
import type { Language } from "@learncoreskills/preferences";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useProfiles } from "../../hooks/useProfiles.js";
import { subjectLabelFor } from "../../domain/curriculum/subjectSyllabus.js";
import { useLanguagePreference } from "./useLanguagePreference.js";

function formatGrade(grade: ChildProfile["currentGrade"]): string {
  if (grade === null || grade === undefined) return "No grade set";
  return grade === "P" ? "P" : `G${grade}`;
}

const FLAGS: Record<Language, { flag: string; label: string }> = {
  en: { flag: "🇬🇧", label: "English" },
  fr: { flag: "🇫🇷", label: "French" },
};

/** Derives the current-page label and visual skin from the route, so every page automatically
 *  stays correct without each page remembering to announce itself (research.md item 2). */
function useCurrentPage(): { label: string; skin: "playful" | "professional" } {
  const { pathname } = useLocation();

  if (pathname === "/") return { label: "Home", skin: "playful" };
  if (pathname.startsWith("/subjects/")) {
    const subjectId = pathname.split("/")[2] ?? "";
    return { label: subjectLabelFor(subjectId), skin: "playful" };
  }
  if (pathname.startsWith("/docs")) return { label: "Documentation", skin: "professional" };
  if (pathname.startsWith("/blog")) return { label: "Blog", skin: "professional" };
  if (pathname === "/parent") return { label: "Parent Area", skin: "professional" };
  return { label: "Home", skin: "playful" };
}

/** 023-persistent-nav-menu: the single shared persistent menu shown on every page, replacing the
 *  formerly duplicated per-page headers (home/subject "playful" header, docs/blog/parent
 *  "professional" nav). Mounted once in App.tsx above <Routes>, not per-route.
 *  023-persistent-nav-menu (menu-restructure amendment, FR-004/FR-006/FR-011/FR-011a/FR-016): the
 *  active child/grade and the selected language's flag now render unconditionally on the menu bar
 *  itself (not inside the collapsible Menu body), and "Switch kid"/"Switch language" are links to
 *  the SwitchKidCard/SwitchLanguageCard on the home page instead of in-menu popovers — the full
 *  language flag list only appears on that Switch Language card. */
export function AppNav() {
  const { label, skin } = useCurrentPage();
  const { children, activeChildId } = useProfiles();
  const { language } = useLanguagePreference();
  const [menuOpen, setMenuOpen] = useState(false);

  const activeChild = children.find((c) => c.id === activeChildId) ?? null;
  const selectedFlag = FLAGS[language];

  function handleMenuToggle() {
    setMenuOpen(!menuOpen);
  }

  return (
    <header className={`app-nav app-nav--${skin}`}>
      <nav className="app-nav-bar" aria-label="App navigation">
        <span className="app-nav-current-page">{label}</span>

        <div className="app-nav-status">
          <div className="app-nav-child">
            {activeChild !== null ? (
              <>
                <span className="app-nav-child-name">{activeChild.alias}</span>
                <span className="profile-grade-badge">{formatGrade(activeChild.currentGrade)}</span>
              </>
            ) : (
              <span className="app-nav-child-invite">Add or choose a child</span>
            )}
          </div>

          <span className="app-nav-language" aria-label={`Language: ${selectedFlag.label}`}>
            <span aria-hidden="true">{selectedFlag.flag}</span> {selectedFlag.label}
          </span>
        </div>

        <button
          className={`app-nav-menu-button${menuOpen ? " is-open" : ""}`}
          onClick={handleMenuToggle}
          aria-expanded={menuOpen}
          aria-label="Toggle menu"
        >
          <span aria-hidden="true" className="menu-icon">☰</span>
        </button>

        {menuOpen && (
          <div className="app-nav-menu-panel">
            <div className="app-nav-links">
              <Link to="/" className="app-nav-link" onClick={() => setMenuOpen(false)}>
                Home
              </Link>
              <Link to="/docs" className="app-nav-link" onClick={() => setMenuOpen(false)}>
                Documentation
              </Link>
              <Link to="/blog" className="app-nav-link" onClick={() => setMenuOpen(false)}>
                Blog
              </Link>
              <Link to="/parent" className="app-nav-link" onClick={() => setMenuOpen(false)}>
                Parent Area
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
