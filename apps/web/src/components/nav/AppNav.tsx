import { resolveSchoolGrade, type ChildProfile } from "@learncoreskills/profiles";
import type { Language } from "@learncoreskills/preferences";
import type { JSX } from "react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { isChildScreen } from "../../domain/sea/seaRoutes.js";
import { firstSea, useOpenSeas } from "../../domain/sea/seaWorlds.js";

import { useProfiles } from "../../hooks/useProfiles.js";
import { allCompetencies } from "../../domain/curriculum/curriculum.js";
import { navContext, positionFromPath } from "../../domain/curriculum/navContext.js";
import { usesTopicNestedUrls } from "../../domain/curriculum/subjectPaths.js";
import { isMathTopicId, mathTopicLabel } from "../../domain/curriculum/topics.js";
import {
  activityKeyFromUrlSlug,
  buildReferenceSyllabusGrade,
  resolveSubjectPage,
  subjectLabelFor,
  tierFromUrlSegment,
  urlSlugForRow,
} from "../../domain/curriculum/subjectSyllabus.js";
import { buildMathematicsSyllabusGrade } from "../../domain/curriculum/syllabus.js";
import { exerciseName, exercises } from "../../domain/session/exerciseRegistry.js";
import { skillsFrameworkTierLabels, type SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { resolveContent } from "../../i18n/contentStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { Imki } from "../sea/drawings/Imki.js";
import { AVATAR_COLORS, avatarFor, pickFor } from "../avatar.js";
import { FlagGB, FlagFR } from "./LanguageFlagControl.js";

function formatGrade(child: ChildProfile, noGradeSetLabel: string): string {
  if (child.birthYear != null) return String(child.birthYear);
  const grade = resolveSchoolGrade(child);
  if (grade === null || grade === undefined) return noGradeSetLabel;
  return grade === "P" ? "K" : `G${grade}`;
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

const GRADE_TIERS = new Set(["K", "G1", "G2", "G3", "G4", "G5", "G6"]);

/** The activity's display label for a breadcrumb crumb, resolved the same way
 *  activitiesForRow (subjectSyllabus.ts) resolves it for the activity tiles themselves — falls
 *  back to the raw key if the exercise registry hasn't loaded yet (029-independent-deployment). */
function activityLabelFor(slug: string, lang: Language): string {
  const key = activityKeyFromUrlSlug(slug);
  const exercise = exercises.find((e) => e.key === key);
  if (!exercise) return key;
  return exerciseName(exercise, lang);
}

/** The grade tier's display label for a breadcrumb crumb (e.g. "g1" -> "Grade 1"), from the same
 *  `:grade` URL segment SubjectPracticePage reads — case-insensitive (tierFromUrlSegment
 *  uppercases first) so this also labels an already-indexed uppercase URL correctly. */
function gradeLabelFor(segment: string, lang: Language): string {
  const tier = tierFromUrlSegment(segment);
  const fallback = skillsFrameworkTierLabels[tier] ?? segment;
  return resolveContent(`skillsFramework.tier.${tier}`, lang, fallback);
}

/** A syllabus row's short title (falling back to its long `label`) for a breadcrumb crumb, found the same way
 *  SubjectPracticePage.tsx's findGradeForItemSlug matches a row by its URL slug — except the tier
 *  is already known here (it's the URL's own `:grade` segment), so this only needs one grade's
 *  rows, not a search across every grade. Falls back to the raw slug if the subject module hasn't
 *  finished its async load yet (same caveat as `activityLabelFor` above) or the slug is unknown. */
function syllabusItemLabelFor(subjectId: string, tier: SkillsFrameworkTier, itemSlug: string, lang: Language): string {
  const pageSource = resolveSubjectPage(subjectId);
  const rows =
    pageSource.kind === "tracked"
      ? buildMathematicsSyllabusGrade([], allCompetencies, tier, () => {}, lang).rows
      : pageSource.kind === "reference"
        ? buildReferenceSyllabusGrade(pageSource.domain.domainKey, tier, lang)
        : [];
  const row = rows.find((r) => urlSlugForRow(r) === itemSlug);
  return row?.title ?? row?.label ?? itemSlug;
}

/** Derives the current-page breadcrumb and visual skin from the route, so every page automatically
 *  stays correct without each page remembering to announce itself (research.md item 2).
 *  someimprovements.md #4: the Home page shows just "Home"; every other page shows
 *  "Home | <Page>" so the label also works as a lightweight breadcrumb back to Home.
 *  someimprovements.md (follow-up to #4): both "Home" and the trailing page segment are real
 *  links (Home -> "/", the segment -> its own section root, e.g. "/docs" or
 *  "/subjects/mathematics") so the whole breadcrumb is clickable, not just decorative text.
 *  Extends past the subject segment for a grade-scoped deep link
 *  (`/:subjectId/:grade/activity|syllabus/:slug.html`, or the older flat, grade-less
 *  `/:subjectId/activities/:slug.html`) so the trail reads Home | Subject | Grade | Activity |
 *  activity-name (or | Syllabus | item-name) instead of stopping at Subject. The grade and
 *  "activity"/"syllabus" crumbs both link back to the subject's own page (`/:subjectId`) rather
 *  than to themselves — there's no separate URL for "this subject at this grade" or "this
 *  subject's activity/syllabus list" alone, and linking to the current page would make them look
 *  clickable while doing nothing. */
function useBreadcrumb(): {
  home: string;
  crumbs: { label: string; path: string }[];
  skin: "playful" | "professional";
} {
  const { pathname } = useLocation();
  const { t, lang } = useTranslation();
  const path = pathWithoutLangPrefix(pathname);
  const home = t("nav.home");

  if (path === "/") return { home, crumbs: [], skin: "playful" };
  if (path.startsWith("/docs")) {
    return { home, crumbs: [{ label: t("nav.documentation"), path: "/docs" }], skin: "professional" };
  }
  if (path.startsWith("/blog")) {
    return { home, crumbs: [{ label: t("nav.blog"), path: "/blog" }], skin: "professional" };
  }
  if (path.startsWith("/atlas")) {
    return { home, crumbs: [{ label: firstSea().name[lang], path: "/atlas" }], skin: "playful" };
  }
  if (path === "/parent") {
    return { home, crumbs: [{ label: t("nav.parentArea"), path: "/parent" }], skin: "professional" };
  }

  const segments = path.split("/").filter((segment) => segment.length > 0);
  const subjectId = segments[0];
  if (!subjectId) return { home, crumbs: [], skin: "playful" };

  const subjectPath = `/${subjectId}`;
  const crumbs = [{ label: subjectLabelFor(subjectId, lang), path: subjectPath }];

  // Mathematics: `/mathematics/:grade[/:topic[/:skill][/activities[/:activity]]]` — each crumb is the
  // page one segment up; a skill's own crumb sits between its topic and its activities.
  if (usesTopicNestedUrls(subjectId)) {
    const mathGrade = segments[1];
    if (mathGrade !== undefined && GRADE_TIERS.has(mathGrade.toUpperCase())) {
      const gradePath = `${subjectPath}/${mathGrade}`;
      crumbs.push({ label: gradeLabelFor(mathGrade, lang), path: gradePath });
      const mathTopic = isMathTopicId(segments[2]) ? segments[2] : undefined;
      if (mathTopic !== undefined) {
        const topicPath = `${gradePath}/${mathTopic}`;
        crumbs.push({ label: mathTopicLabel(mathTopic, lang), path: topicPath });
        const rest = segments.slice(3);
        if (rest[0] === "activities") {
          crumbs.push({ label: t("subjectPage.activityTab"), path });
        } else if (rest[0] !== undefined) {
          const skillPath = `${topicPath}/${rest[0]}`;
          crumbs.push({
            label: syllabusItemLabelFor(subjectId, tierFromUrlSegment(mathGrade), rest[0], lang),
            path: skillPath,
          });
          if (rest[1] === "activities") {
            crumbs.push({ label: t("subjectPage.activityTab"), path: `${skillPath}/activities` });
            if (rest[2] !== undefined) crumbs.push({ label: activityLabelFor(rest[2], lang), path });
          }
        }
      }
    }
    return { home, crumbs, skin: "playful" };
  }

  const gradeSegment = segments[1];
  const isGradeScoped = gradeSegment !== undefined && GRADE_TIERS.has(gradeSegment.toUpperCase());
  const gradePath = isGradeScoped ? `${subjectPath}/${gradeSegment}` : subjectPath;
  if (isGradeScoped) {
    crumbs.push({ label: gradeLabelFor(gradeSegment, lang), path: gradePath });
  }
  // Mathematics: `/:subject/:grade/:topic/...` — the topic sits between the grade and the tab.
  const topicSegment = isGradeScoped && isMathTopicId(segments[2]) ? segments[2] : undefined;
  const topicPath = topicSegment !== undefined ? `${gradePath}/${topicSegment}` : gradePath;
  if (topicSegment !== undefined) {
    crumbs.push({ label: mathTopicLabel(topicSegment, lang), path: topicPath });
  }
  const rest = isGradeScoped ? segments.slice(topicSegment !== undefined ? 3 : 2) : [];
  const kindSegment = rest[0];
  // `/:subject/:grade[/:topic]/activity` with no slug is the Activity tab itself.
  if (isGradeScoped && kindSegment === "activity" && rest[1] === undefined) {
    crumbs.push({ label: t("subjectPage.activityTab"), path });
  }

  const activitySlug =
    isGradeScoped && kindSegment === "activity"
      ? rest[1]?.replace(/\.html$/, "")
      : segments[1] === "activities"
        ? segments[2]?.replace(/\.html$/, "")
        : undefined;

  if (activitySlug !== undefined) {
    crumbs.push({ label: t("subjectPage.activityTab"), path: `${topicPath}/activity` });
    crumbs.push({ label: activityLabelFor(activitySlug, lang), path });
  }

  if (isGradeScoped && kindSegment === "syllabus") {
    const itemSlug = rest[1]?.replace(/\.html$/, "");
    if (itemSlug !== undefined) {
      crumbs.push({ label: t("subjectPage.syllabusTab"), path: topicPath });
      crumbs.push({
        label: syllabusItemLabelFor(subjectId, tierFromUrlSegment(gradeSegment), itemSlug, lang),
        path,
      });
    }
  }

  return { home, crumbs, skin: "playful" };
}

/** The breadcrumb plus the single "up" target (060 FR-001): one parent per page, shared by the
 *  breadcrumb's parent crumb and the phone ↑ button. Mathematics pages take it from navContext;
 *  other pages use the crumb before the current one (Home when there is only one). */
function useCurrentPage() {
  const breadcrumb = useBreadcrumb();
  const { pathname } = useLocation();
  const { home, crumbs } = breadcrumb;
  const position = positionFromPath(pathWithoutLangPrefix(pathname));
  let up: { path: string; label: string } | null = null;
  if (crumbs.length > 0) {
    if (position !== undefined) {
      const parent = navContext(position).parent;
      up = {
        path: parent.path,
        label: parent.path === "/" ? home : (crumbs.find((crumb) => crumb.path === parent.path)?.label ?? home),
      };
    } else {
      const previous = crumbs[crumbs.length - 2];
      up = previous !== undefined ? previous : { path: "/", label: home };
    }
  }
  return { ...breadcrumb, up };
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
  const { home, crumbs, skin, up } = useCurrentPage();
  const { children, activeChildId } = useProfiles();
  const { lang, t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  // Also shows this bar again, or takes it away, when a subject opens.
  const openSeas = useOpenSeas();
  // The home page needs no breadcrumb, and the child's game (095, 096) has its own frame.
  const { pathname } = useLocation();
  const segments = pathWithoutLangPrefix(pathname).split("/").filter((p) => p !== "");
  const hasOwnNavigation =
    segments.length === 0 || isChildScreen(segments[0], segments[1]);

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
          <Imki className="app-nav-logo-owl" />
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
              {openSeas.map((sea) => (
                <Link key={sea.id} to={`/${lang}${sea.path}`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                  <span aria-hidden="true">🗺️</span> {sea.name[lang]}
                </Link>
              ))}
              <Link to={`/${lang}/mathematics/math-sheet`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                <span aria-hidden="true">🧮</span> {t("nav.mentalMath")}
              </Link>
              <Link to={`/${lang}/mathematics/math-tips`} className="app-nav-link" onClick={() => setMenuOpen(false)}>
                <span aria-hidden="true">💡</span> {t("mathTips.navLabel")}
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

    {!hasOwnNavigation && (
    <nav className={`app-nav-breadcrumb-card app-nav-breadcrumb-card--${skin}`} aria-label={t("nav.breadcrumbAriaLabel")}>
      {up !== null && (
        <Link
          to={`/${lang}${up.path}`}
          className="app-nav-up"
          aria-label={t("subjectPage.backTo", { parent: up.label })}
        >
          <span aria-hidden="true">↑</span>
        </Link>
      )}
      <span className="app-nav-current-page" {...(crumbs.length === 0 ? { "aria-current": "page" as const } : {})}>
        {crumbs.length === 0 ? (
          home
        ) : (
          <>
            <span className="app-nav-trail">
              <Link to={`/${lang}/`} className="app-nav-breadcrumb-home">
                {home}
              </Link>
              {crumbs.slice(0, -1).map((crumb, index) => (
                <span key={`${crumb.path}-${index}`}>
                  {" | "}
                  <Link to={`/${lang}${crumb.path}`} className="app-nav-breadcrumb-current">
                    {crumb.label}
                  </Link>
                </span>
              ))}
              {" | "}
            </span>
            <Link
              to={`/${lang}${crumbs[crumbs.length - 1]!.path}`}
              className="app-nav-breadcrumb-current"
              aria-current="page"
            >
              {crumbs[crumbs.length - 1]!.label}
            </Link>
          </>
        )}
      </span>
    </nav>
    )}
    </>
  );
}
