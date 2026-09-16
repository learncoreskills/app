import type { ChildProfile } from "@learncoreskills/profiles";
import type { Language } from "@learncoreskills/preferences";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useProfiles } from "../../hooks/useProfiles.js";
import { subjectLabelFor } from "../../domain/curriculum/subjectSyllabus.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { useLanguagePreference } from "./useLanguagePreference.js";

function formatGrade(grade: ChildProfile["currentGrade"], noGradeSetLabel: string): string {
  if (grade === null || grade === undefined) return noGradeSetLabel;
  return grade === "P" ? "P" : `G${grade}`;
}

const FLAGS: Record<Language, { flag: string; labelKey: "languageFlagControl.english" | "languageFlagControl.french" }> = {
  en: { flag: "🇬🇧", labelKey: "languageFlagControl.english" },
  fr: { flag: "🇫🇷", labelKey: "languageFlagControl.french" },
};

/** Strips a leading `/en` or `/fr` segment, if present, so the page-kind checks below work the
 *  same whether the app is on a `/:lang/...` route or (briefly, before its redirect fires) a bare
 *  legacy path (027-seo-optimization). */
function pathWithoutLangPrefix(pathname: string): string {
  const match = /^\/(en|fr)(\/.*|$)/.exec(pathname);
  return match ? (match[2] === "" ? "/" : match[2]!) : pathname;
}

/** Derives the current-page label and visual skin from the route, so every page automatically
 *  stays correct without each page remembering to announce itself (research.md item 2). */
function useCurrentPage(): { label: string; skin: "playful" | "professional" } {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const path = pathWithoutLangPrefix(pathname);

  if (path === "/") return { label: t("nav.home"), skin: "playful" };
  if (path.startsWith("/subjects/")) {
    const subjectId = path.split("/")[2] ?? "";
    return { label: subjectLabelFor(subjectId), skin: "playful" };
  }
  if (path.startsWith("/docs")) return { label: t("nav.documentation"), skin: "professional" };
  if (path.startsWith("/blog")) return { label: t("nav.blog"), skin: "professional" };
  if (path === "/parent") return { label: t("nav.parentArea"), skin: "professional" };
  return { label: t("nav.home"), skin: "playful" };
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
  const { lang, t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  const activeChild = children.find((c) => c.id === activeChildId) ?? null;
  const selectedFlag = FLAGS[language];
  const selectedFlagLabel = t(selectedFlag.labelKey);

  function handleMenuToggle() {
    setMenuOpen(!menuOpen);
  }

  return (
    <header className={`app-nav app-nav--${skin}`}>
      <nav className="app-nav-bar" aria-label={t("appNav.ariaLabel")}>
        <span className="app-nav-current-page">{label}</span>

        <div className="app-nav-status">
          <div className="app-nav-child">
            {activeChild !== null ? (
              <>
                <span className="app-nav-child-name">{activeChild.alias}</span>
                <span className="profile-grade-badge">
                  {formatGrade(activeChild.currentGrade, t("switchKidCard.noGradeSet"))}
                </span>
              </>
            ) : (
              <span className="app-nav-child-invite">{t("appNav.addOrChooseChild")}</span>
            )}
          </div>

          <span
            className="app-nav-language"
            aria-label={t("appNav.languageAriaLabel", { languageLabel: selectedFlagLabel })}
          >
            <span aria-hidden="true">{selectedFlag.flag}</span> {selectedFlagLabel}
          </span>
        </div>

        <button
          className={`app-nav-menu-button${menuOpen ? " is-open" : ""}`}
          onClick={handleMenuToggle}
          aria-expanded={menuOpen}
          aria-label={t("appNav.toggleMenu")}
        >
          <span aria-hidden="true" className="menu-icon">☰</span>
        </button>

        {menuOpen && (
          <div className="app-nav-menu-panel">
            <div className="app-nav-links">
              <Link to={`/${lang}/`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                {t("nav.home")}
              </Link>
              <Link to={`/${lang}/docs`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                {t("nav.documentation")}
              </Link>
              <Link to={`/${lang}/blog`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                {t("nav.blog")}
              </Link>
              <Link to={`/${lang}/parent`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                {t("nav.parentArea")}
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
