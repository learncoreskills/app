import { resolveSchoolGrade, type ChildProfile } from "@learncoreskills/profiles";
import type { Language } from "@learncoreskills/preferences";
import type { JSX } from "react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useProfiles } from "../../hooks/useProfiles.js";
import { subjectLabelFor } from "../../domain/curriculum/subjectSyllabus.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { AVATAR_COLORS, avatarFor, pickFor } from "../avatar.js";
import { FlagGB, FlagFR } from "./LanguageFlagControl.js";

function formatGrade(child: ChildProfile, noGradeSetLabel: string): string {
  if (child.birthYear != null) return String(child.birthYear);
  const grade = resolveSchoolGrade(child);
  if (grade === null || grade === undefined) return noGradeSetLabel;
  return grade === "P" ? "P" : `G${grade}`;
}

// someimprovements.md #3: reuses LanguageFlagControl's SVG flags instead of emoji, which render
// as plain "FR"/"GB" text on Windows.
const FLAGS: Record<Language, { Flag: () => JSX.Element; labelKey: "languageFlagControl.english" | "languageFlagControl.french" }> = {
  en: { Flag: FlagGB, labelKey: "languageFlagControl.english" },
  fr: { Flag: FlagFR, labelKey: "languageFlagControl.french" },
};

/** Strips a leading `/en` or `/fr` segment, if present, so the page-kind checks below work the
 *  same whether the app is on a `/:lang/...` route or (briefly, before its redirect fires) a bare
 *  legacy path (027-seo-optimization). */
function pathWithoutLangPrefix(pathname: string): string {
  const match = /^\/(en|fr)(\/.*|$)/.exec(pathname);
  return match ? (match[2] === "" ? "/" : match[2]!) : pathname;
}

/** Derives the current-page breadcrumb and visual skin from the route, so every page automatically
 *  stays correct without each page remembering to announce itself (research.md item 2).
 *  someimprovements.md #4: the Home page shows just "Home"; every other page shows
 *  "Home | <Page>" so the label also works as a lightweight breadcrumb back to Home.
 *  someimprovements.md (follow-up to #4): both "Home" and the trailing page segment are real
 *  links (Home -> "/", the segment -> its own section root, e.g. "/docs" or
 *  "/subjects/mathematics") so the whole breadcrumb is clickable, not just decorative text. */
function useCurrentPage(): {
  home: string;
  current: { label: string; path: string } | null;
  skin: "playful" | "professional";
} {
  const { pathname } = useLocation();
  const { t, lang } = useTranslation();
  const path = pathWithoutLangPrefix(pathname);
  const home = t("nav.home");

  if (path === "/") return { home, current: null, skin: "playful" };
  if (path.startsWith("/docs")) {
    return { home, current: { label: t("nav.documentation"), path: "/docs" }, skin: "professional" };
  }
  if (path.startsWith("/blog")) {
    return { home, current: { label: t("nav.blog"), path: "/blog" }, skin: "professional" };
  }
  if (path === "/parent") {
    return { home, current: { label: t("nav.parentArea"), path: "/parent" }, skin: "professional" };
  }
  const subjectId = path.split("/")[1];
  if (subjectId) {
    return {
      home,
      current: { label: subjectLabelFor(subjectId, lang), path: `/${subjectId}` },
      skin: "playful",
    };
  }
  return { home, current: null, skin: "playful" };
}

/** 023-persistent-nav-menu: the single shared persistent menu shown on every page, replacing the
 *  formerly duplicated per-page headers (home/subject "playful" header, docs/blog/parent
 *  "professional" nav). Mounted once in App.tsx above <Routes>, not per-route.
 *  023-persistent-nav-menu (menu-restructure amendment, FR-004/FR-006/FR-011/FR-011a/FR-016): the
 *  active child/grade and the selected language's flag now render unconditionally on the menu bar
 *  itself (not inside the collapsible Menu body), and "Switch kid"/"Switch language" are links to
 *  the SwitchKidCard/SwitchLanguageCard on the home page instead of in-menu popovers — the full
 *  language flag list only appears on that Switch Language card.
 *  someimprovements.md #5: the child/grade display and the language flag are themselves the click
 *  targets (links to #switch-kid/#switch-language on Home) — no separate profile/language icon
 *  buttons. This also retires the floating SwitchPanels triggers that used to duplicate them.
 *  someimprovements.md #15: the flag shown here follows `lang` (the URL's own `:lang` segment, via
 *  useTranslation — URL-authoritative) instead of the stored language preference, so it can never
 *  disagree with the language the page is actually rendering in. */
export function AppNav() {
  const { home, current, skin } = useCurrentPage();
  const { children, activeChildId } = useProfiles();
  const { lang, t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  const activeChild = children.find((c) => c.id === activeChildId) ?? null;
  const selectedFlag = FLAGS[lang];
  const selectedFlagLabel = t(selectedFlag.labelKey);
  const SelectedFlag = selectedFlag.Flag;

  function handleMenuToggle() {
    setMenuOpen(!menuOpen);
  }

  return (
    <>
    <header className={`app-nav app-nav--${skin}`}>
      <nav className="app-nav-bar" aria-label={t("appNav.ariaLabel")}>
        <Link to={`/${lang}/`} className="app-nav-logo" aria-label={t("appNav.logoAriaLabel")}>
          <img src="/icon-192.png" alt="" width={32} height={32} />
          <span className="app-nav-brand">{t("appNav.brandName")}</span>
        </Link>

        <div className="app-nav-status">
          <Link to={`/${lang}/#switch-kid`} className="app-nav-child">
            {activeChild !== null ? (
              <>
                <span
                  className="avatar-circle app-nav-child-avatar"
                  style={{ background: pickFor(activeChild.id, AVATAR_COLORS) }}
                  aria-hidden="true"
                >
                  {avatarFor(activeChild)}
                </span>
                <span className="app-nav-child-name">{activeChild.alias}</span>
                <span className="profile-grade-badge">
                  {formatGrade(activeChild,t("switchKidCard.noGradeSet"))}
                </span>
              </>
            ) : (
              <span className="app-nav-child-invite">
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
                </svg>
                {t("appNav.addOrChooseChild")}
              </span>
            )}
          </Link>

          <Link
            to={`/${lang}/#switch-language`}
            className="app-nav-language"
            aria-label={t("appNav.languageAriaLabel", { languageLabel: selectedFlagLabel })}
          >
            <span className="language-flag-icon" aria-hidden="true">
              <SelectedFlag />
            </span>{" "}
            {selectedFlagLabel}
          </Link>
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
                <span aria-hidden="true">🏠</span> {t("nav.home")}
              </Link>
              <Link to={`/${lang}/docs`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                <span aria-hidden="true">📖</span> {t("nav.documentation")}
              </Link>
              <Link to={`/${lang}/blog`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                <span aria-hidden="true">📰</span> {t("nav.blog")}
              </Link>
              <Link to={`/${lang}/parent`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                <span aria-hidden="true">👪</span> {t("nav.parentArea")}
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>

    <div className={`app-nav-breadcrumb-card app-nav-breadcrumb-card--${skin}`}>
        <span className="app-nav-current-page">
          {current === null ? (
            home
          ) : (
            <>
              <Link to={`/${lang}/`} className="app-nav-breadcrumb-home">
                {home}
              </Link>
              {" | "}
              <Link to={`/${lang}${current.path}`} className="app-nav-breadcrumb-current">
                {current.label}
              </Link>
            </>
          )}
        </span>
    </div>
    </>
  );
}
