import type { Language } from "@learncoreskills/preferences";

import type { SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { prerenderMathExercises } from "../content/prerenderMathExercises.js";
import { syllabusLevelIntro, syllabusSkillById, syllabusSkillsForTier, type SyllabusSkillView } from "../domain/curriculum/syllabusSkills.js";
import { subjectLabelFor, urlSlugForRow, type SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";
import type { RouteDescriptor, SubjectGradeRouteDescriptor, SyllabusItemRouteDescriptor } from "./types.js";

/** Build-time static HTML for the subject pages (subject, grade, skill and activity). The SPA
 *  fills these pages with JavaScript, so without this the static files hold only the footer.
 *  Each page is one HTML file that links the shared stylesheet already in the shell, and every
 *  link is written only when its target route exists, so the static pages never point at a
 *  missing page. */
export interface SubjectPageContext {
  routes: readonly RouteDescriptor[];
  /** One grade's syllabus rows for a subject, in the language of the page. */
  rowsFor: (subjectId: string, tier: SkillsFrameworkTier, lang: Language) => SyllabusRow[];
}

const EN = {
  home: "Home",
  grades: "Grades",
  skills: "Skills",
  syllabus: "Syllabus",
  activities: "Activities",
  breadcrumb: "Breadcrumb",
  tabs: "Subject sections",
  chooseGrade: "Choose a grade to see its skills and activities.",
  noActivities: "No activities are built for this skill yet.",
  activityIntro: "A short practice activity from the Imki syllabus. Open it in the app to start.",
  back: "Back to",
  games: "Games to practise it",
  example: "What it means",
  tryThis: "Things to try",
  mistakes: "Common mistakes",
  before: "Practise before this",
  after: "What comes next",
  gameIntro: (questions: number, minutes: number | undefined) =>
    `An interactive game: ${questions} different questions${minutes !== undefined ? `, about ${minutes} minutes` : ""}. It runs in your browser and needs JavaScript. Open it in the app to play.`,
};

const FR: typeof EN = {
  home: "Accueil",
  grades: "Niveaux",
  skills: "Compétences",
  syllabus: "Programme",
  activities: "Activités",
  breadcrumb: "Fil d'Ariane",
  tabs: "Sections de la matière",
  chooseGrade: "Choisissez un niveau pour voir ses compétences et ses activités.",
  noActivities: "Aucune activité n'est encore prévue pour cette compétence.",
  activityIntro: "Une courte activité de pratique tirée du programme d'Imki. Ouvrez-la dans l'application pour commencer.",
  back: "Retour à",
  games: "Des jeux pour s'entraîner",
  example: "Ce que cela signifie",
  tryThis: "À essayer",
  mistakes: "Erreurs fréquentes",
  before: "À maîtriser avant",
  after: "La suite",
  gameIntro: (questions: number, minutes: number | undefined) =>
    `Un jeu interactif : ${questions} questions différentes${minutes !== undefined ? `, environ ${minutes} minutes` : ""}. Il se joue dans votre navigateur et nécessite JavaScript. Ouvrez-le dans l'application pour jouer.`,
};

const TEXT = { en: EN, fr: FR };

const GRADE_NAMES: Record<"en" | "fr", Record<string, string>> = {
  en: { P: "Preschool", K: "Kindergarten", G1: "Grade 1", G2: "Grade 2", G3: "Grade 3", G4: "Grade 4", G5: "Grade 5", G6: "Grade 6" },
  fr: { P: "Préscolaire", K: "Maternelle", G1: "1re année", G2: "2e année", G3: "3e année", G4: "4e année", G5: "5e année", G6: "6e année" },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function langOf(route: RouteDescriptor): "en" | "fr" {
  return route.lang === "fr" ? "fr" : "en";
}

function hrefFor(route: RouteDescriptor, path: string): string {
  return `/${route.lang}${path}`;
}

function anchor(href: string, text: string): string {
  return `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`;
}

/** The same page wrapper the blog uses, so the shared stylesheet styles these pages too. */
function wrap(inner: string): string {
  return `<div class="docs-theme"><main class="docs-main"><div class="card">${inner}</div></main></div>`;
}

function crumbs(lang: "en" | "fr", home: string, items: [string, string | undefined][]): string {
  const all: [string, string | undefined][] = [[TEXT[lang].home, home], ...items];
  const list = all
    .map(([label, href], index) => {
      const isLast = index === all.length - 1;
      const inner = href !== undefined && !isLast ? anchor(href, label) : escapeHtml(label);
      return `<li>${inner}</li>`;
    })
    .join("");
  return `<nav aria-label="${TEXT[lang].breadcrumb}"><ol class="breadcrumb">${list}</ol></nav>`;
}

function gradeRoute(
  ctx: SubjectPageContext,
  route: RouteDescriptor,
  subjectId: string,
  grade: SkillsFrameworkTier,
  tab: "syllabus" | "activity",
  topic: string | undefined,
): SubjectGradeRouteDescriptor | undefined {
  return ctx.routes.find((r): r is SubjectGradeRouteDescriptor =>
    r.kind === "subjectGrade" &&
    r.lang === route.lang &&
    (r as SubjectGradeRouteDescriptor).subjectId === subjectId &&
    (r as SubjectGradeRouteDescriptor).grade === grade &&
    (r as SubjectGradeRouteDescriptor).tab === tab &&
    (r as SubjectGradeRouteDescriptor).topic === topic,
  );
}

/** The skill page for one syllabus row: its path ends with the row's URL slug, in the right topic. */
function entryRouteFor(
  ctx: SubjectPageContext,
  route: RouteDescriptor,
  subjectId: string,
  grade: SkillsFrameworkTier,
  row: SyllabusRow,
): SyllabusItemRouteDescriptor | undefined {
  const slug = `/${urlSlugForRow(row)}`;
  return ctx.routes.find((r): r is SyllabusItemRouteDescriptor => {
    if (r.kind !== "syllabusEntry" || r.lang !== route.lang) return false;
    const item = r as SyllabusItemRouteDescriptor;
    if (item.subjectId !== subjectId || item.grade !== grade) return false;
    if (!r.path.endsWith(slug)) return false;
    return row.topic === undefined || r.path.includes(`/${row.topic}/`);
  });
}

/** Activity pages that belong to one skill page (their path starts with the skill page's path). */
function childActivityRoutes(ctx: SubjectPageContext, lang: "en" | "fr", entryPath: string): SyllabusItemRouteDescriptor[] {
  return ctx.routes.filter(
    (r): r is SyllabusItemRouteDescriptor =>
      r.kind === "activity" && r.lang === lang && r.path.startsWith(`${entryPath}/`),
  );
}

function activityList(route: RouteDescriptor, activities: SyllabusItemRouteDescriptor[]): string {
  if (activities.length === 0) return `<p>${escapeHtml(TEXT[langOf(route)].noActivities)}</p>`;
  const items = activities
    .map((a) => `<li>${anchor(hrefFor(route, a.path), a.itemLabel)}</li>`)
    .join("");
  return `<ul class="static-list">${items}</ul>`;
}

/** The level's introduction starts with the ages ("Ages 4–6: …"): that part, when it does. */
function agesFor(subjectId: string, tier: SkillsFrameworkTier, lang: "en" | "fr"): string | undefined {
  if (subjectId !== "mathematics") return undefined;
  return /^[^:]*\d[^:]*(?=\s*:)/.exec(syllabusLevelIntro(tier, lang) ?? "")?.[0].trim();
}

function introFor(subjectId: string, tier: SkillsFrameworkTier, lang: "en" | "fr"): string {
  const intro = subjectId === "mathematics" ? syllabusLevelIntro(tier, lang) : undefined;
  return intro !== undefined ? `<p>${escapeHtml(intro)}</p>` : "";
}

function subjectHtml(route: RouteDescriptor, ctx: SubjectPageContext): string {
  const lang = langOf(route);
  const subjectId = route.sourceId ?? route.path.slice(1);
  const label = subjectLabelFor(subjectId, lang);
  const gradeItems = ctx.routes
    .filter((r): r is SubjectGradeRouteDescriptor =>
      r.kind === "subjectGrade" &&
      r.lang === route.lang &&
      (r as SubjectGradeRouteDescriptor).subjectId === subjectId &&
      (r as SubjectGradeRouteDescriptor).tab === "syllabus" &&
      (r as SubjectGradeRouteDescriptor).topic === undefined,
    )
    .map((r) => {
      const ages = agesFor(subjectId, r.grade, lang);
      const name = GRADE_NAMES[lang][r.grade] ?? r.grade;
      return `<li>${anchor(hrefFor(route, r.path), ages !== undefined ? `${name} (${ages})` : name)}${introFor(subjectId, r.grade, lang)}</li>`;
    })
    .join("");
  return wrap(
    `${crumbs(lang, `/${route.lang}`, [[label, undefined]])}` +
      `<h1>${escapeHtml(label)}</h1>` +
      `<p>${escapeHtml(TEXT[lang].chooseGrade)}</p>` +
      `<h2>${escapeHtml(TEXT[lang].grades)}</h2>` +
      `<ul class="static-list">${gradeItems}</ul>`,
  );
}

function gradeHtml(route: SubjectGradeRouteDescriptor, ctx: SubjectPageContext): string {
  const lang = langOf(route);
  const subjectId = route.subjectId;
  const label = subjectLabelFor(subjectId, lang);
  const gradeName = GRADE_NAMES[lang][route.grade] ?? route.grade;
  const subjectRoute = ctx.routes.find((r) => r.kind === "subject" && r.lang === route.lang && r.sourceId === subjectId);
  const syllabusTab = gradeRoute(ctx, route, subjectId, route.grade, "syllabus", route.topic);
  const activityTab = gradeRoute(ctx, route, subjectId, route.grade, "activity", route.topic);
  const tabTargets: [string, SubjectGradeRouteDescriptor | undefined, "syllabus" | "activity"][] = [
    [TEXT[lang].syllabus, syllabusTab, "syllabus"],
    [TEXT[lang].activities, activityTab, "activity"],
  ];
  const tabs = tabTargets
    .flatMap(([text, target, tab]) => {
      if (target === undefined) return [];
      const current = tab === route.tab ? ` aria-current="page"` : "";
      return [`<li><a href="${escapeHtml(hrefFor(route, target.path))}"${current}>${escapeHtml(text)}</a></li>`];
    })
    .join("");
  const rows = ctx.rowsFor(subjectId, route.grade, lang).filter((row) => route.topic === undefined || row.topic === route.topic);

  let content: string;
  if (route.tab === "syllabus") {
    const items = rows
      .map((row) => {
        const text = row.title ?? row.label;
        const entry = entryRouteFor(ctx, route, subjectId, route.grade, row);
        const link = entry !== undefined ? anchor(hrefFor(route, entry.path), text) : escapeHtml(text);
        const detail = row.title !== undefined ? ` <span>${escapeHtml(row.label)}</span>` : "";
        return `<li>${link}${detail}</li>`;
      })
      .join("");
    content = `<h2>${escapeHtml(TEXT[lang].skills)}</h2><ul class="static-list">${items}</ul>`;
  } else {
    const sections = rows
      .map((row) => {
        const entry = entryRouteFor(ctx, route, subjectId, route.grade, row);
        const activities = entry !== undefined ? childActivityRoutes(ctx, lang, entry.path) : [];
        if (activities.length === 0) return "";
        return `<h2>${escapeHtml(row.title ?? row.label)}</h2>${activityList(route, activities)}`;
      })
      .join("");
    content = sections.length > 0 ? sections : `<p>${escapeHtml(TEXT[lang].noActivities)}</p>`;
  }

  const trail: [string, string | undefined][] = [[label, subjectRoute !== undefined ? hrefFor(route, subjectRoute.path) : undefined], [gradeName, undefined]];
  return wrap(
    `${crumbs(lang, `/${route.lang}`, trail)}` +
      `<h1>${escapeHtml(`${label} · ${gradeName}`)}</h1>` +
      introFor(subjectId, route.grade, lang) +
      `<nav aria-label="${TEXT[lang].tabs}"><ul class="tabs">${tabs}</ul></nav>` +
      content,
  );
}

function skillList(route: RouteDescriptor, ctx: SubjectPageContext, heading: string, skill: SyllabusSkillView | undefined): string {
  if (skill === undefined) return "";
  const lang = langOf(route);
  const target = ctx.routes.find(
    (r) => r.kind === "syllabusEntry" && r.lang === route.lang && (r as SyllabusItemRouteDescriptor).skillId === skill.id,
  );
  const title = skill.title[lang];
  const link = target !== undefined ? anchor(hrefFor(route, target.path), title) : escapeHtml(title);
  return `<h2>${escapeHtml(heading)}</h2><p>${link}: ${escapeHtml(skill.description[lang])}</p>`;
}

/** A skill's own page: what the child learns, the ages, the games and the skills around it. */
function entryHtml(route: SyllabusItemRouteDescriptor, ctx: SubjectPageContext): string {
  const lang = langOf(route);
  const t = TEXT[lang];
  const label = subjectLabelFor(route.subjectId, lang);
  const gradeName = GRADE_NAMES[lang][route.grade] ?? route.grade;
  const grade = gradeRoute(ctx, route, route.subjectId, route.grade, "syllabus", undefined);
  const skill = route.skillId !== undefined ? syllabusSkillById(route.skillId) : undefined;
  const title = skill?.title[lang] ?? route.itemLabel;
  const trail: [string, string | undefined][] = [
    [label, grade !== undefined ? hrefFor(route, grade.path) : undefined],
    [gradeName, grade !== undefined ? hrefFor(route, grade.path) : undefined],
    [title, undefined],
  ];
  const activities = childActivityRoutes(ctx, lang, route.path);
  const games = activities
    .map((a) => {
      const exercise = prerenderMathExercises.find((e) => e.label === a.itemLabel || e.game?.labels[lang] === a.itemLabel);
      const name = exercise?.labels?.[lang] ?? exercise?.game?.labels[lang] ?? a.itemLabel;
      const description = exercise?.description?.[lang];
      return `<li>${anchor(hrefFor(route, a.path), name)}${description !== undefined ? `<p>${escapeHtml(description)}</p>` : ""}</li>`;
    })
    .join("");
  const enrichment = skill?.enrichment?.[lang];
  const list = (items: readonly string[]) => `<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
  const extra =
    enrichment !== undefined
      ? `<h2>${escapeHtml(t.example)}</h2><p>${escapeHtml(enrichment.meaning)}</p>` +
        `<h2>${escapeHtml(t.tryThis)}</h2>${list(enrichment.examples)}<h2>${escapeHtml(t.mistakes)}</h2>${list(enrichment.commonMistakes)}`
      : "";
  const siblings = skill !== undefined ? syllabusSkillsForTier(route.grade).filter((s) => s.topic === skill.topic) : [];
  const at = siblings.findIndex((s) => s.id === skill?.id);
  const ages = agesFor(route.subjectId, route.grade, lang);
  return wrap(
    `${crumbs(lang, `/${route.lang}`, trail)}` +
      `<h1>${escapeHtml(title)}</h1>` +
      `<p>${escapeHtml(ages !== undefined ? `${gradeName} · ${ages}` : gradeName)}</p>` +
      (skill !== undefined ? `<p>${escapeHtml(skill.description[lang])}</p>` : "") +
      extra +
      `<h2>${escapeHtml(games !== "" ? t.games : t.activities)}</h2>` +
      (games !== "" ? `<ul class="static-list">${games}</ul>` : activityList(route, activities)) +
      skillList(route, ctx, t.before, at > 0 ? siblings[at - 1] : undefined) +
      skillList(route, ctx, t.after, at >= 0 ? siblings[at + 1] : undefined),
  );
}

function activityDescription(itemLabel: string, lang: "en" | "fr"): string {
  const description = prerenderMathExercises.find((e) => e.label === itemLabel || e.game?.labels[lang] === itemLabel)?.description?.[lang];
  return description !== undefined ? `<p>${escapeHtml(description)}</p>` : "";
}

function activityHtml(route: SyllabusItemRouteDescriptor, ctx: SubjectPageContext): string {
  const lang = langOf(route);
  const label = subjectLabelFor(route.subjectId, lang);
  const gradeName = GRADE_NAMES[lang][route.grade] ?? route.grade;
  const parent = ctx.routes.find(
    (r): r is SyllabusItemRouteDescriptor =>
      r.kind === "syllabusEntry" && r.lang === route.lang && route.path.startsWith(`${r.path}/`),
  );
  const grade = gradeRoute(ctx, route, route.subjectId, route.grade, "syllabus", undefined);
  const trail: [string, string | undefined][] = [
    [label, grade !== undefined ? hrefFor(route, grade.path) : undefined],
    [gradeName, grade !== undefined ? hrefFor(route, grade.path) : undefined],
    [parent?.itemLabel ?? route.itemLabel, parent !== undefined ? hrefFor(route, parent.path) : undefined],
    [route.itemLabel, undefined],
  ];
  const back =
    parent !== undefined
      ? `<p>${escapeHtml(TEXT[lang].back)} ${anchor(hrefFor(route, parent.path), parent.itemLabel)}</p>`
      : "";
  return wrap(
    `${crumbs(lang, `/${route.lang}`, trail)}` +
      `<h1>${escapeHtml(route.itemLabel)}</h1>` +
      activityDescription(route.itemLabel, lang) +
      `<p>${escapeHtml(route.game !== undefined ? TEXT[lang].gameIntro(route.game.questions, route.game.minutes) : TEXT[lang].activityIntro)}</p>` +
      back,
  );
}

/** Static body for a subject route, or `undefined` when the route is not a subject page. */
export function subjectPageBodyHtml(route: RouteDescriptor, ctx: SubjectPageContext): string | undefined {
  switch (route.kind) {
    case "subject":
      return subjectHtml(route, ctx);
    case "subjectGrade":
      return gradeHtml(route as SubjectGradeRouteDescriptor, ctx);
    case "syllabusEntry":
      return entryHtml(route as SyllabusItemRouteDescriptor, ctx);
    case "activity":
      return activityHtml(route as SyllabusItemRouteDescriptor, ctx);
    default:
      return undefined;
  }
}
