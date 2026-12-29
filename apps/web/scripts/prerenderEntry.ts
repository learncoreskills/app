/**
 * The actual prerender logic, as a plain module — bundled by `prerender.ts` via Vite's build API
 * (so `import.meta.glob` in `src/content/*` resolves at bundle time, the same way it does for the
 * app's own `vite build`), then executed under plain Node. Kept separate from `prerender.ts`
 * itself so the bundling driver stays a thin, un-bundled Node script.
 */
import type { Language } from "@learncoreskills/preferences";
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  ensureBlogPostsLoaded,
  ensureNarrativeDocsLoadedForPrerender,
} from "../src/content/index.js";
import { ensureMathExercisesLoadedForPrerender } from "../src/content/prerenderMathExercises.js";
import {
  articleBodyHtml,
  guideBodyHtml,
  blogIndexBodyHtml,
  footerHtml,
  legalBodyHtml,
} from "../src/seo/prerenderBody.js";
import { blogPosts } from "../src/content/index.js";
import { getGuide } from "../src/content/loadGuides.js";
import { fetchBlogBodiesForPrerender } from "../src/content/loadBlog.js";
import type { LegalPageId } from "../src/content/loadLegal.js";
import {
  MATH_TIPS_META,
  MATH_TIPS_PATH,
  mathTipsBodyHtml,
  parentBodyHtml,
} from "../src/seo/prerenderParentBody.js";
import { buildMathematicsSyllabusGrade } from "../src/domain/curriculum/syllabus.js";
import type { SkillsFrameworkTier } from "../src/domain/curriculum/skillsFrameworkSkills.js";
import {
  buildReferenceSyllabusGrade,
  subjectLabelFor,
  type SyllabusRow,
} from "../src/domain/curriculum/subjectSyllabus.js";
import { pageMetadataFor } from "../src/seo/pageMetadata.js";
import { subjectPageBodyHtml, type SubjectPageContext } from "../src/seo/prerenderSubjectBody.js";
import { allRoutes } from "../src/seo/routes.js";
import { buildRobotsTxt } from "../src/seo/robots.js";
import { buildSitemapXml, sitemapEntriesFrom } from "../src/seo/sitemap.js";
import { thinPageReport, thinTotalsBySubject } from "../src/seo/thinPages.js";
import type { PageMetadata, RouteDescriptor } from "../src/seo/types.js";

const SITE_ORIGIN = "https://learncoreskills.com";
/** Where published content is read from at build time; page URLs always use SITE_ORIGIN. */
const CONTENT_ORIGIN = process.env.CONTENT_ORIGIN ?? SITE_ORIGIN;

/** 047-flatten-subject-urls (FR-009, research.md Decision 2): these top-level segments always
 *  out-rank `/:lang/:subjectId` in react-router's route scoring, so a subject registered under one
 *  of these ids would be silently unreachable at its own overview page. Checked at build time,
 *  where the subject registry is already enumerated to generate static pages, rather than at
 *  runtime. */
const RESERVED_SUBJECT_IDS = new Set([
  "docs",
  "blog",
  "parent",
  "privacy",
  "about",
  "contact",
  "terms",
]);

/** Throws if any subject route's id collides with a reserved top-level segment (see
 *  `RESERVED_SUBJECT_IDS`). */
export function assertNoReservedSubjectIds(routes: RouteDescriptor[]): void {
  const subjectIds = new Set(
    routes
      .filter((r) => r.kind === "subject" && r.sourceId !== null)
      .map((r) => r.sourceId as string),
  );
  for (const id of subjectIds) {
    if (RESERVED_SUBJECT_IDS.has(id)) {
      throw new Error(
        `prerender: subject id "${id}" collides with a reserved top-level route segment (${[...RESERVED_SUBJECT_IDS].join(", ")}) — rename the subject.`,
      );
    }
  }
}

function writeFile(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, "utf-8");
}

/** `/mathematics` -> `<distDir>/en/mathematics/index.html`; `/` -> `<distDir>/en/index.html`; a
 *  path already ending in `.html` (someimprovements.md #8's per-syllabus-entry/per-activity URLs,
 *  e.g. `/mathematics/count-to-1000.html`) is written at that exact filename instead of nested
 *  under its own `index.html` — it's already a concrete file path, not a directory to serve one
 *  from. */
function outputPathFor(distDir: string, lang: string, path: string): string {
  if (path.endsWith(".html")) {
    return join(distDir, lang, path);
  }
  const segment = path === "/" ? "" : path;
  return join(distDir, lang, segment, "index.html");
}

/** Output path for a `legacyRedirect` descriptor's own (bare, unprefixed) `path` — data-model.md
 *  "Derived value" / research.md Decision 1: a path ending in `.html` (041's old flat syllabus/
 *  activity URLs) is written as a literal file at that exact path — nesting it under a further
 *  `index.html` would create an unservable directory named `<slug>.html`. A path with no
 *  extension (today's existing bare-language-redirect case) keeps the current
 *  `<path>/index.html` behavior, unchanged. */
export function legacyOutputPathFor(distDir: string, path: string): string {
  if (path.endsWith(".html")) {
    return join(distDir, path);
  }
  return join(distDir, path === "/" ? "" : path, "index.html");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function headHtmlFor(metadata: PageMetadata): string {
  const jsonLd =
    metadata.structuredData !== null
      ? `\n    <script type="application/ld+json">${JSON.stringify(metadata.structuredData)}</script>`
      : "";

  const hreflangLinks = metadata.hreflangAlternates
    .map(
      (alt) => `    <link rel="alternate" hreflang="${alt.lang}" href="${escapeHtml(alt.url)}" />`,
    )
    .join("\n");

  return `    <title>${escapeHtml(metadata.title)}</title>
    <meta name="description" content="${escapeHtml(metadata.description)}" />${
      metadata.noindex === true
        ? `
    <meta name="robots" content="noindex" />`
        : ""
    }
    <link rel="canonical" href="${escapeHtml(metadata.canonicalUrl)}" />
${hreflangLinks}
    <meta property="og:title" content="${escapeHtml(metadata.openGraph.title)}" />
    <meta property="og:description" content="${escapeHtml(metadata.openGraph.description)}" />
    <meta property="og:url" content="${escapeHtml(metadata.openGraph.url)}" />
    <meta property="og:image" content="${escapeHtml(metadata.openGraph.image)}" />
    <meta property="og:type" content="${metadata.openGraph.type}" />
    <meta name="twitter:card" content="${metadata.twitter.card}" />
    <meta name="twitter:title" content="${escapeHtml(metadata.twitter.title)}" />
    <meta name="twitter:description" content="${escapeHtml(metadata.twitter.description)}" />
    <meta name="twitter:image" content="${escapeHtml(metadata.twitter.image)}" />${jsonLd}`;
}

/** The shell is written in English; each page must declare its own language. */
export function withHtmlLang(html: string, lang: Language): string {
  return html.replace('<html lang="en">', `<html lang="${lang}">`);
}

/** Real `<html><head>` (title, meta description, canonical, OG/Twitter, hreflang, JSON-LD)
 *  followed by the built `dist/index.html`'s `<body>` shell (research.md Decision 1 — the SPA's
 *  JS still boots and re-renders client-side on top). */
function pageHtmlFor(shellHtml: string, metadata: PageMetadata): string {
  const [beforeHead, afterHeadOpen] = splitOnce(shellHtml, "<head>");
  const [headContent, afterHead] = splitOnce(afterHeadOpen, "</head>");
  // Drop the shell's own static <title> — this page's derived title (below) replaces it, so the
  // final <head> has exactly one <title>, not two with the derived one merely appearing last.
  const headWithoutTitle = headContent.replace(/<title>.*?<\/title>\s*/s, "");
  return `${beforeHead}<head>\n${headWithoutTitle}\n${headHtmlFor(metadata)}\n  </head>${afterHead}`;
}

function splitOnce(source: string, marker: string): [string, string] {
  const index = source.indexOf(marker);
  if (index === -1) throw new Error(`prerender: expected to find "${marker}" in dist/index.html`);
  return [source.slice(0, index), source.slice(index + marker.length)];
}

/** A static meta-refresh redirect page pointing at `targetUrl` (research.md Decision 1):
 *  resolves for anyone with an old link, while `rel="canonical"` tells search engines the target
 *  URL is authoritative — both needed because a crawler fetching the static file never executes
 *  the live SPA's `<Navigate>` component. `targetUrl` is the caller's responsibility to compute
 *  (041-syllabus-grade-url-structure: no longer assumes "add `/en`" — callers pass their own
 *  fully-formed target, e.g. `/en${path}` for the bare-language case, `redirectTo` for the
 *  syllabus/activity legacy case). */
export function redirectHtmlFor(targetUrl: string): string {
  const canonicalUrl = `${SITE_ORIGIN}${targetUrl}`;
  const lang = targetUrl.startsWith("/fr/") ? "fr" : "en";
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="refresh" content="0;url=${targetUrl}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <title>Redirecting…</title>
  </head>
  <body>
    <p>Redirecting to <a href="${escapeHtml(targetUrl)}">${escapeHtml(targetUrl)}</a>.</p>
  </body>
</html>
`;
}

/** Static copy of the home page, written as ordinary HTML inside `<div id="root">` (SEO/GEO audit:
 *  crawlers that skip `<noscript>` or don't run JS otherwise count zero words and zero links). React
 *  replaces it on mount. The footer is appended separately by the caller (`footerHtml`).
 *  `subjects` are the subject pages to link to, as [path, label]. */
function homeStaticFor(lang: "en" | "fr", description: string, subjects: [string, string][]): string {
  const copy =
    lang === "fr"
      ? {
          h1: "Learn Core Skills — entraînement gratuit basé sur la maîtrise pour les enfants",
          h2Learn: "Ce que votre enfant peut pratiquer",
          learn:
            "Des activités de mathématiques et de compétences de vie, du préscolaire à la 5e année, avec un suivi de la maîtrise pour chaque enfant. Aucune vidéo de cours à regarder : l'enfant pratique, reçoit un retour immédiat et progresse à son rythme.",
          h2Parents: "Pour les parents",
          parents:
            "Choisissez un niveau, ajoutez vos enfants et suivez leur progression depuis l'espace parent. Les données restent sur votre appareil et peuvent être exportées ou importées.",
          links: "Explorer",
          maths: "Mathématiques",
          parent: "Espace parent",
          docs: "Documentation",
          blog: "Blogue",
          h2Subjects: "Matières",
          h2Who: "À qui s'adresse le site",
          who2: "Les enfants du préscolaire à la 5e année s'exercent seuls ou auprès d'un parent. Les parents et les enseignants utilisent l'espace parent pour ajouter des enfants, choisir un niveau et voir quelles compétences sont acquises. Le site est offert en français et en anglais, et fonctionne sur téléphone, tablette et ordinateur sans rien installer.",
          h2Faq: "Questions fréquentes",
          faq: [
            [
              "Est-ce vraiment gratuit ?",
              "Oui. Les activités, le suivi des progrès et l'espace parent sont gratuits. Les pages destinées aux adultes peuvent afficher de la publicité qui aide à financer le site ; les écrans d'activités des enfants n'en affichent jamais.",
            ],
            [
              "Faut-il un compte ?",
              "Non. Les progrès de chaque enfant sont enregistrés sur votre propre appareil, et vous pouvez les exporter ou les importer sur un autre appareil quand vous le voulez.",
            ],
            [
              "Que veut dire maîtrise ?",
              "Une compétence n'est acquise que lorsque l'enfant répond correctement et de façon constante à des questions différentes, et non après un seul coup de chance. D'ici là, la compétence revient avec de nouveaux exemples.",
            ],
            [
              "Que peut pratiquer mon enfant aujourd'hui ?",
              "Les mathématiques sont la première matière, du dénombrement et des décompositions de nombres aux fractions, à l'argent, aux mesures et à la lecture de l'heure. D'autres domaines de compétences de vie, comme la santé, l'argent et apprendre à apprendre, apparaissent dans le programme au fur et à mesure de leur création.",
            ],
            [
              "Qui écrit les activités et les articles ?",
              "L'équipe learnCoreSkills les écrit, les vérifie par rapport au niveau indiqué et corrige les erreurs signalées par les lecteurs grâce à la page Contact.",
            ],
          ],
          h2Session: "À quoi ressemble une séance de pratique",
          session:
            "Une séance est courte, habituellement de cinq à dix minutes. L'enfant voit une question à la fois, souvent avec des images qu'il peut compter, déplacer ou comparer, et touche ou écrit sa réponse. Une bonne réponse est soulignée et la question suivante est légèrement différente, de sorte que l'enfant ne peut pas simplement répéter un modèle. Une erreur reçoit une explication bienveillante et une occasion d'essayer tout de suite une question semblable. À la fin, l'enfant voit ce qui a bien fonctionné et ce qu'il doit pratiquer ensuite, et l'espace parent l'enregistre.",
          h2Trust: "Vie privée et publicité",
          trust:
            "Les données de pratique des enfants ne quittent jamais l'appareil de la famille, et nous ne demandons ni nom, ni courriel, ni mot de passe aux enfants. La publicité, lorsqu'elle apparaît, se limite aux pages écrites pour les adultes, comme les articles, et n'est jamais placée sur les écrans d'activités des enfants. Vous trouverez les détails sur la page Confidentialité, et vous pouvez nous poser vos questions par la page Contact.",
          byline: "Par l'équipe learnCoreSkills",
          h2How: "Comment ça marche",
          how: "L'enfant choisit une compétence et répond à de courtes questions. Chaque réponse est corrigée tout de suite, avec une explication quand elle est fausse. Quand une compétence est bien maîtrisée, la suivante se débloque ; sinon, l'enfant reçoit d'autres exemples. Les parents voient, compétence par compétence, ce qui est solide et ce qui mérite un nouveau regard, sans compte à créer.",
          h2Why: "Pourquoi la maîtrise",
          why: "Beaucoup d'enfants récitent une procédure sans la comprendre. Ici, on pratique une compétence jusqu'à ce qu'elle soit fiable, avec des activités variées, des images concrètes et des tâches du quotidien comme compter de la monnaie, mesurer ou lire l'heure.",
          who: "À propos de ce site",
          whoText:
            "learnCoreSkills est un projet éducatif indépendant et gratuit. Les activités sont courtes, corrigées immédiatement et suivies pour chaque enfant ; les données de pratique restent sur l'appareil de la famille. Les écrans des enfants n'affichent aucune publicité.",
        }
      : {
          h1: "Learn Core Skills — free mastery-based practice for children",
          h2Learn: "What your child can practise",
          learn:
            "Mathematics and life-skills activities from pre-kindergarten to grade 5, with mastery tracked for every child. No lesson videos to sit through: children practise, get instant feedback and move on at their own pace.",
          h2Parents: "For parents",
          parents:
            "Pick a grade, add your children and follow their progress from the parent area. Data stays on your device and can be exported or imported.",
          links: "Explore",
          maths: "Mathematics",
          parent: "Parent area",
          docs: "Documentation",
          blog: "Blog",
          privacy: "Privacy",
          about: "About",
          contact: "Contact",
          terms: "Terms of use",
          h2Subjects: "Subjects",
          h2Who: "Who it is for",
          who2: "Children from pre-kindergarten to grade 5 practise on their own or beside a parent. Parents and teachers use the parent area to add children, choose a grade and see which skills are secure. The site is available in English and French, and works on phones, tablets and computers without installing anything.",
          h2Faq: "Common questions",
          faq: [
            [
              "Is it really free?",
              "Yes. Practice activities, progress tracking and the parent area are free. Pages meant for adults may show advertising that helps pay for the site; children's activity screens never do.",
            ],
            [
              "Do we need an account?",
              "No. Each child's progress is saved on your own device, and you can export it or import it on another device whenever you like.",
            ],
            [
              "What does mastery mean?",
              "A skill counts as secure only after a child answers correctly and consistently across different questions, not after one lucky try. Until then the skill keeps coming back with fresh examples.",
            ],
            [
              "What can my child practise today?",
              "Mathematics is the first subject, from counting and number bonds to fractions, money, measuring and telling the time. More life-skills areas, such as health, money and learning how to learn, are listed in the syllabus as they are built.",
            ],
            [
              "Who writes the activities and articles?",
              "The learnCoreSkills team writes them, checks them against the grade they are labelled for, and fixes mistakes that readers report through the Contact page.",
            ],
          ],
          h2Session: "What a practice session looks like",
          session:
            "A session is short, usually five to ten minutes. The child sees one question at a time, often with pictures they can count, move or compare, and taps or types an answer. A correct answer is celebrated and the next question is slightly different, so the child cannot simply repeat a pattern. A wrong answer gets a kind explanation and a chance to try a similar question straight away. At the end the child sees what went well and what to practise next, and the parent area records it.",
          h2Trust: "Privacy and advertising",
          trust:
            "Children's practice data never leaves the family's device, and we do not ask for names, emails or passwords from children. Advertising, when it appears at all, is limited to pages written for adults, such as articles, and is never placed on children's activity screens. You can read the details on the Privacy page, and ask us anything through the Contact page.",
          byline: "By the learnCoreSkills team",
          h2How: "How it works",
          how: "A child picks a skill and answers short questions. Every answer is marked straight away, with an explanation when it is wrong. When a skill is solid the next one unlocks; otherwise the child gets more examples. Parents see, skill by skill, what is secure and what needs another look, with no account to create.",
          h2Why: "Why mastery",
          why: "Many children can recite a procedure without understanding it. Here a skill is practised until it is reliable, using varied activities, concrete pictures and everyday tasks such as counting money, measuring and telling the time.",
          who: "About this site",
          whoText:
            "learnCoreSkills is an independent, free educational project. Activities are short, marked instantly and tracked for each child; practice data stays on the family's device. Children's screens never show advertising.",
        };
  const subjectLinks = subjects
    .map(([path, label]) => `<li><a href="${escapeHtml(path)}">${escapeHtml(label)}</a></li>`)
    .join("\n            ");
  return `<header>
        <nav aria-label="${escapeHtml(copy.links)}">
          <a href="/${lang}/mathematics">${escapeHtml(copy.maths)}</a> ·
          <a href="/${lang}/parent">${escapeHtml(copy.parent)}</a> ·
          <a href="/${lang}/docs">${escapeHtml(copy.docs)}</a> ·
          <a href="/${lang}/blog">${escapeHtml(copy.blog)}</a>
        </nav>
      </header>
      <main>
        <article>
          <h1>${escapeHtml(copy.h1)}</h1>
          <p>${escapeHtml(copy.byline)}</p>
          <p>${escapeHtml(description)}</p>
          <h2>${escapeHtml(copy.h2Learn)}</h2>
          <p>${escapeHtml(copy.learn)}</p>
          <h2>${escapeHtml(copy.h2Subjects)}</h2>
          <ul>
            ${subjectLinks}
          </ul>
          <h2>${escapeHtml(copy.h2How)}</h2>
          <p>${escapeHtml(copy.how)}</p>
          <h2>${escapeHtml(copy.h2Why)}</h2>
          <p>${escapeHtml(copy.why)}</p>
          <h2>${escapeHtml(copy.h2Parents)}</h2>
          <p>${escapeHtml(copy.parents)}</p>
          <h2>${escapeHtml(copy.h2Session)}</h2>
          <p>${escapeHtml(copy.session)}</p>
          <h2>${escapeHtml(copy.h2Trust)}</h2>
          <p>${escapeHtml(copy.trust)}</p>
          <h2>${escapeHtml(copy.h2Who)}</h2>
          <p>${escapeHtml(copy.who2)}</p>
          <h2>${escapeHtml(copy.h2Faq)}</h2>
          ${copy.faq.map(([q = "", a = ""]) => `<h3>${escapeHtml(q)}</h3>\n          <p>${escapeHtml(a)}</p>`).join("\n          ")}
          <h2>${escapeHtml(copy.who)}</h2>
          <p>${escapeHtml(copy.whoText)}</p>
        </article>
      </main>`;
}

/** A subject's grade rows at build time. Competencies load asynchronously in the app, so the static
 *  pages use the framework's reference rows (the same rows the app shows before its data loads). */
function rowsForPrerender(subjectId: string, tier: SkillsFrameworkTier, lang: Language): SyllabusRow[] {
  if (subjectId === "mathematics") return buildMathematicsSyllabusGrade([], [], tier, () => {}, lang).rows;
  return buildReferenceSyllabusGrade(subjectId, tier, lang);
}

/** Subject pages for the home page's link list, in route order. */
function subjectLinksFor(routes: readonly RouteDescriptor[], lang: "en" | "fr"): [string, string][] {
  return routes
    .filter((r) => r.kind === "subject" && r.lang === lang)
    .map((r): [string, string] => [`/${lang}${r.path}`, subjectLabelFor(r.sourceId ?? r.path.slice(1), lang)]);
}

/** Inserts `content` just inside the shell's empty `<div id="root"></div>`. */
export function withRootContent(html: string, content: string): string {
  return html.replace('<div id="root"></div>', `<div id="root">${content}</div>`);
}

/** `/llms.txt` (llmstxt.org): a plain-markdown map of the site for LLM crawlers. */
export function buildLlmsTxt(): string {
  return `# Learn Core Skills

> Free, mastery-based practice activities for children across mathematics and the whole-child skills framework, tracked per child, with no lesson videos to sit through. Works in English and French; progress data stays on the family's device.

## Main pages

- [Home (English)](${SITE_ORIGIN}/en): what the product is and how to start
- [Accueil (français)](${SITE_ORIGIN}/fr): présentation du produit en français
- [Mathematics](${SITE_ORIGIN}/en/mathematics): grade-by-grade mathematics syllabus and practice activities
- [Parent area](${SITE_ORIGIN}/en/parent): follow your child's mastery progress, export or import their data

## Documentation

- [Documentation index](${SITE_ORIGIN}/en/docs): specifications and reference documents behind the product
- [Blog](${SITE_ORIGIN}/en/blog): the story of the project, one post per shipped feature

## Machine-readable

- [Sitemap](${SITE_ORIGIN}/sitemap.xml)
`;
}

/** Head of the math tips list, derived from the same-language parent page's. */
function mathTipsMetadata(base: PageMetadata, lang: Language): PageMetadata {
  const { title, description } = MATH_TIPS_META[lang];
  const url = `${SITE_ORIGIN}/${lang}${MATH_TIPS_PATH}`;
  const other = lang === "en" ? "fr" : "en";
  return {
    ...base,
    title,
    description,
    canonicalUrl: url,
    noindex: true,
    hreflangAlternates: [{ lang: other, url: `${SITE_ORIGIN}/${other}${MATH_TIPS_PATH}` }],
    openGraph: { ...base.openGraph, title, description, url },
    twitter: { ...base.twitter, title, description },
    structuredData: null,
  };
}

export async function runPrerender(distDir: string): Promise<void> {
  const blogBodyFor = (route: RouteDescriptor): string => {
    const post = blogPosts.find((p) => p.id === route.sourceId);
    const markdown = post !== undefined ? blogBodies.get(post.id) : undefined;
    return post !== undefined && markdown !== undefined ? articleBodyHtml(post, markdown) : "";
  };
  const guideBodyFor = (route: RouteDescriptor): string => {
    const guide = getGuide(route.sourceId ?? "", route.lang);
    return guide !== undefined ? guideBodyHtml(guide) : "";
  };
  const shellPath = join(distDir, "index.html");
  if (!existsSync(shellPath)) {
    throw new Error(`prerender: ${shellPath} not found — run vite build first`);
  }
  const shellHtml = readFileSync(shellPath, "utf-8");

  // 029-independent-deployment (US3, Decision 6): blog content is no longer inlined at build
  // time — fetch the deployed distrib/blog/index.json so sitemap.xml/robots.txt and every blog
  // post's prerendered <head> (title/description/OG/JSON-LD) reflect real posts. A fetch failure
  // here (e.g. blog's own deploy hasn't landed yet, or is mid-rollout) resolves to zero blog
  // routes rather than failing this build — consistent with contracts/content-index-contract.md
  // §3's "unavailable, don't crash" — app's own deploy stays independent of blog's (Decision 5).
  await ensureBlogPostsLoaded(CONTENT_ORIGIN);
  // 058-adsense-compliance (FR-021): post text is written into each post's static HTML.
  const blogBodies = await fetchBlogBodiesForPrerender(blogPosts, CONTENT_ORIGIN);
  // 029-independent-deployment (US4, Decision 6): product/architecture docs are likewise no
  // longer inlined at build time — fetch the deployed distrib/docs/index.json so sitemap.xml/
  // robots.txt and every doc's prerendered <head> reflect real content. A fetch failure here
  // resolves to just the (still build-time) spec entries rather than failing this build, same
  // "unavailable, don't crash" contract as blog above.
  await ensureNarrativeDocsLoadedForPrerender(CONTENT_ORIGIN);
  // someimprovements.md (#8): mathematics's real exercise list, needed by seo/routes.ts's
  // activityRoutes() — same "fetch the deployed content before generating routes" shape as blog
  // above; a fetch failure resolves to zero activity routes rather than failing this build
  // (content/loadMathExercisesForPrerender.ts).
  await ensureMathExercisesLoadedForPrerender(CONTENT_ORIGIN);

  const routes = allRoutes();
  assertNoReservedSubjectIds(routes);
  const canonicalRoutes = routes.filter(
    (r): r is RouteDescriptor & { kind: Exclude<RouteDescriptor["kind"], "legacyRedirect"> } =>
      r.kind !== "legacyRedirect",
  );
  const legacyRoutes = routes.filter((r) => r.kind === "legacyRedirect");

  const subjectCtx: SubjectPageContext = { routes: canonicalRoutes, rowsFor: rowsForPrerender };
  for (const route of canonicalRoutes) {
    const metadata = pageMetadataFor(route);
    let html = pageHtmlFor(shellHtml, metadata);
    const bodyHtml =
      route.kind === "home"
        ? homeStaticFor(route.lang, metadata.description, subjectLinksFor(canonicalRoutes, route.lang))
        : route.kind === "legal"
          ? legalBodyHtml(route.sourceId as LegalPageId, route.lang)
          : route.kind === "guide"
            ? guideBodyFor(route)
            : route.kind === "blogPost"
            ? blogBodyFor(route)
            : route.kind === "blogIndex"
              ? blogIndexBodyHtml(blogPosts, route.lang)
              : route.kind === "parent"
                ? parentBodyHtml(route.lang)
                : subjectPageBodyHtml(route, subjectCtx) ?? "";
    html = withRootContent(withHtmlLang(html, route.lang), `${bodyHtml}${footerHtml(route.lang)}`);
    writeFile(outputPathFor(distDir, route.lang, route.path), html);
  }

  // The math tips list is linked from the printable-sheets guides, so it needs a real file. It stays
  // noindex (and out of the sitemap): the lessons themselves only exist in the running app.
  for (const route of canonicalRoutes.filter((r) => r.kind === "parent")) {
    const metadata = mathTipsMetadata(pageMetadataFor(route), route.lang);
    const html = withRootContent(
      withHtmlLang(pageHtmlFor(shellHtml, metadata), route.lang),
      `${mathTipsBodyHtml(route.lang)}${footerHtml(route.lang)}`,
    );
    writeFile(outputPathFor(distDir, route.lang, MATH_TIPS_PATH), html);
  }

  // The bare site root `/` used to serve the raw shell (title only, no description/canonical), and
  // that same shell is GitHub Pages' 404 fallback. Keep the pristine shell as 404.html (so unknown
  // URLs don't inherit a canonical to /en; only the footer links are added), then make `/` a real, indexable page that points at
  // /en and declares x-default. The SPA still boots and redirects to the preferred language.
  writeFile(join(distDir, "404.html"), withRootContent(shellHtml, footerHtml("en")));
  const homeEn = canonicalRoutes.find((r) => r.kind === "home" && r.lang === "en");
  if (homeEn !== undefined) {
    const rootMetadata = pageMetadataFor(homeEn);
    const rootHtml = withRootContent(
      pageHtmlFor(shellHtml, rootMetadata),
      `${homeStaticFor("en", rootMetadata.description, subjectLinksFor(canonicalRoutes, "en"))}${footerHtml("en")}`,
    ).replace(
      "  </head>",
      `    <link rel="alternate" hreflang="x-default" href="${escapeHtml(rootMetadata.canonicalUrl)}" />\n  </head>`,
    );
    writeFile(shellPath, rootHtml);
  }

  for (const route of legacyRoutes) {
    if (route.redirectTo === undefined) {
      throw new Error(`prerender: legacyRedirect route "${route.path}" is missing redirectTo`);
    }
    writeFile(legacyOutputPathFor(distDir, route.path), redirectHtmlFor(route.redirectTo));
  }

  // 058-adsense-compliance (FR-020/FR-027): thin generated pages are noindex and out of the sitemap;
  // report what is still thin so enrichment progress is visible build over build.
  const thinReport = thinPageReport(canonicalRoutes);
  writeFile(
    join(distDir, "thin-pages.json"),
    `${JSON.stringify(thinReport)}
`,
  );
  const thinCount = thinReport.filter((entry) => entry.thin).length;
  console.log(
    `prerender: ${thinCount} of ${thinReport.length} generated pages are thin (noindex, not in the sitemap)`,
  );
  for (const { subject, thin, total } of thinTotalsBySubject(thinReport).slice(0, 25)) {
    console.log(`prerender:   ${subject}: ${thin}/${total} thin`);
  }

  const sitemapEntries = sitemapEntriesFrom(routes);
  writeFile(join(distDir, "sitemap.xml"), buildSitemapXml(sitemapEntries));
  writeFile(join(distDir, "robots.txt"), buildRobotsTxt(`${SITE_ORIGIN}/sitemap.xml`));
  writeFile(join(distDir, "llms.txt"), buildLlmsTxt());

  // dist/404.html (GitHub Pages SPA fallback) is written above from the pristine shell; the CI
  // step in .github/workflows/ci-cd.yml only copies index.html there if it is missing.
}
