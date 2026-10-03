import type { Language } from "@learncoreskills/preferences";

/**
 * Chrome/UI text only (nav labels, headings, generic microcopy) — never a substitute for
 * `PageMetadata` content derivation (data-model.md `TranslationTable` scope boundary). Subject/doc/
 * post content stays sourced from `curriculum.ts`/`content/index.ts`.
 *
 * `TranslationValue<Params>` (contracts/translation-table.contract.md's `Interface` section): a
 * plain key's value is a string; a parameterized key's value is a function from its own `Params`
 * shape to a string, so each language's word order/pluralization can diverge independently
 * (FR-004) — `en`/`fr` for the same key are never required to place params in the same order.
 */
export type TranslationValue<Params = undefined> = Params extends undefined
  ? string
  : (params: Params) => string;

/** One entry per key that needs a dynamic value — extended by 028-french-localization (T009). */
export interface ParamsByKey {
  "practiceSession.progressLabel": { current: number; total: number };
  "practiceSession.gradeIndicator": { grade: string };
  "practiceSession.secondsRemainingAriaLabel": { seconds: number };
  "practiceSession.timeoutFeedback": { correctAnswer: string };
  "practiceSession.incorrectFeedback": { correctAnswer: string };
  "advancementReport.masteryPercent": { percent: number };
  "progressReport.subtitle": { grade: string; date: string };
  "progressReport.overall": { percent: number };
  "syllabusView.passedTotal": { passed: number; total: number };
  "subjectPage.topicSkillCount": { count: number };
  "progressStats.passed": { count: number };
  "progressStats.notYet": { count: number };
  "syllabusView.scoreFraction": { correct: number; total: number };
  "syllabusView.openPageAriaLabel": { label: string };
  "syllabusView.openActivityPageAriaLabel": { label: string };
  "appNav.languageAriaLabel": { languageLabel: string };
  "switchKidCard.switchTo": { alias: string };
  "switchKidCard.pickPicture": { alias: string };
  "radarChart.axisDescription": {
    label: string;
    state: "tracked" | "not-applicable-at-grade" | "not-tracked-yet";
    current: number;
    target: number | null;
  };
  "importConflictDialog.conflictMessage": { alias: string };
  "deleteChildButton.confirmMessage": { alias: string };
  "blogIndex.pageOf": { page: number; pageCount: number };
  "scene.aria.slotNumber": { n: number };
}

export type ParamKey = keyof ParamsByKey;

/** Every plain (non-parameterized) `StringKey` — the majority of chrome text. */
export type PlainStringKey =
  | "nav.home"
  | "countPath.skippedObject"
  // 051 scene-kit / art / shared scene namespace (scene.*, art.*)
  | "scene.button.done"
  | "scene.button.reset"
  | "scene.button.same"
  | "scene.button.undo"
  | "scene.aria.item"
  | "scene.aria.tray"
  | "scene.aria.slot"
  | "scene.aria.answerReady"
  | "scene.announce.placed"
  | "scene.announce.removed"
  | "scene.announce.correct"
  | "scene.announce.tryAgain"
  | "scene.flaw.tooFew"
  | "scene.flaw.tooMany"
  | "scene.flaw.offByOne"
  | "scene.flaw.order"
  | "scene.flaw.mirror"
  | "scene.flaw.spacing"
  | "scene.flaw.sameButDifferent"
  | "scene.build-set.label"
  | "scene.slot-order.label"
  | "scene.shape-board.label"
  | "scene.grid-moves.label"
  | "scene.measure-compare.label"
  | "art.shape.circle"
  | "art.shape.circle.near"
  | "art.shape.oval"
  | "art.shape.oval.near"
  | "art.shape.square"
  | "art.shape.square.near"
  | "art.shape.rect"
  | "art.shape.rect.near"
  | "art.shape.triangle"
  | "art.shape.triangle.near"
  | "art.shape.diamond"
  | "art.shape.diamond.near"
  | "art.shape.pentagon"
  | "art.shape.pentagon.near"
  | "art.shape.hexagon"
  | "art.shape.hexagon.near"
  | "art.shape.star"
  | "art.shape.star.near"
  | "art.solid.sphere"
  | "art.solid.cube"
  | "art.solid.cone"
  | "art.solid.cylinder"
  | "art.solid.pyramid"
  | "art.vessel.tall"
  | "art.vessel.short"
  | "art.vessel.wide"
  | "art.vessel.narrow"
  | "art.balance.level"
  | "art.balance.left"
  | "art.balance.right"
  | "art.char.bear"
  | "art.char.rabbit"
  | "art.char.cat"
  | "art.char.dog"
  | "art.char.robot"
  | "nav.documentation"
  | "nav.blog"
  | "nav.parentArea"
  | "docsIndex.heading"
  | "docsIndex.intro"
  | "blogIndex.heading"
  | "blogIndex.intro"
  | "subjectPage.comingSoon"
  // NotFoundPage (047-flatten-subject-urls)
  | "notFoundPage.heading"
  | "notFoundPage.message"
  // Storage-unavailable notice
  | "storageUnavailable.notice"
  // PracticeSession
  | "practiceSession.answerAriaLabel"
  | "practiceSession.answerOptionsAriaLabel"
  | "practiceSession.submit"
  | "practiceSession.correctFeedback"
  // BirthYearInput (044-birth-year-grade)
  | "birthYearInput.unsetPrompt"
  | "birthYearInput.currentGradeLabel"
  | "birthYearInput.ariaLabel"
  | "birthYearInput.yearLabel"
  | "birthYearInput.save"
  | "birthYearInput.invalidYear"
  // SubjectPracticePage
  | "subjectPage.activityTab"
  | "subjectPage.syllabusTab"
  | "subjectPage.searchPlaceholder"
  | "subjectPage.searchAriaLabel"
  | "subjectPage.filterAriaLabel"
  | "subjectPage.filterAll"
  | "subjectPage.filterPassed"
  | "subjectPage.filterNotYet"
  | "subjectPage.noResults"
  // AdSquareCard
  | "adCard.label"
  | "adCard.devPlaceholder"
  // SubjectsList
  | "subjectsList.heading"
  | "subjectsList.comingSoonHeading"
  | "subjectsList.comingSoonMessage"
  | "subjectsList.noSubjectsAvailable"
  | "subjectsList.intro"
  | "subjectsList.mathematics.description"
  | "subjectsList.mathematics.topics"
  | "subjectsList.open"
  | "subjectsList.desc.language-literacy"
  | "subjectsList.desc.science"
  | "subjectsList.desc.geography"
  | "subjectsList.desc.history"
  | "subjectsList.desc.civics-ethics"
  | "subjectsList.desc.money-financial-literacy"
  | "subjectsList.desc.digital-literacy"
  | "subjectsList.desc.physical-skills-sport"
  | "subjectsList.desc.health-safety-first-aid"
  | "subjectsList.desc.music"
  | "subjectsList.desc.visual-arts"
  | "subjectsList.desc.dance-drama-performance"
  | "subjectsList.desc.practical-life"
  | "subjectsList.desc.outdoors-nature"
  | "subjectsList.desc.social-emotional"
  | "subjectsList.desc.learning-how-to-learn"
  | "subjectsList.desc.second-language"
  | "subjectsList.desc.games-logic-strategy"
  | "subjectsList.desc.general-knowledge"
  // HomeIntro (040-homepage-firstvisit-content)
  | "homeIntro.headline"
  | "homeIntro.subheadline"
  | "homeIntro.freeStatement"
  | "homeIntro.syncNote"
  | "homeIntro.howItWorksHeading"
  | "homeIntro.howItWorksBody"
  | "homeIntro.teaserHeading"
  | "homeIntro.cta"
  | "homeIntro.step1Title"
  | "homeIntro.step2Title"
  | "homeIntro.step3Title"
  // SwitchKidCard
  | "switchKidCard.addFirstChildHeading"
  | "switchKidCard.switchKidHeading"
  | "switchKidCard.activeLabel"
  | "switchKidCard.childNameLabel"
  | "switchKidCard.birthYearLabel"
  | "switchKidCard.birthYearHint"
  | "switchKidCard.addChild"
  | "switchKidCard.noGradeSet"
  | "switchKidCard.choosePicture"
  // SwitchLanguageCard
  | "switchLanguageCard.heading"
  // SyllabusView
  | "syllabusView.previousGrade"
  | "syllabusView.nextGrade"
  | "syllabusView.emptyState"
  | "syllabusView.comingSoon"
  | "syllabusView.random"
  // TopicMasteryTags
  | "topicMasteryTags.notEnoughAttempts"
  // nav/AppNav
  | "appNav.ariaLabel"
  | "appNav.addOrChooseChild"
  | "appNav.toggleMenu"
  | "appNav.logoAriaLabel"
  | "appNav.brandName"
  // nav/LanguageFlagControl
  | "languageFlagControl.ariaLabel"
  | "languageFlagControl.english"
  | "languageFlagControl.french"
  // parent/ParentArea
  | "parentArea.heading"
  | "parentArea.intro"
  | "parentArea.noActiveChild"
  | "parentArea.createProfileFirstLink"
  | "parentArea.importBelowSuffix"
  | "parentArea.activeChildAriaLabel"
  // parent/DeleteChildButton
  | "deleteChildButton.label"
  | "deleteChildButton.dialogAriaLabel"
  | "deleteChildButton.confirm"
  | "deleteChildButton.cancel"
  // parent/ExportChildButton
  | "exportChildButton.label"
  // parent/ImportChildButton
  | "importChildButton.label"
  | "importChildButton.ariaLabel"
  | "importChildButton.errorUnreadable"
  | "importChildButton.errorInvalidShape"
  | "importChildButton.errorUnsupportedNewer"
  | "importChildButton.errorUnsupportedOlder"
  // parent/ImportConflictDialog
  | "importConflictDialog.ariaLabel"
  | "importConflictDialog.importAsNew"
  | "importConflictDialog.replaceExisting"
  | "importConflictDialog.cancel"
  // parent/SkillMasteryTable
  | "skillMasteryTable.ariaLabel"
  | "skillMasteryTable.subjectHeader"
  | "skillMasteryTable.skillHeader"
  // parent/MathematicsRadar
  | "mathematicsRadar.heading"
  // parent/WholeChildRadar
  | "wholeChildRadar.heading"
  | "wholeChildRadar.intro"
  // parent/RadarChart
  | "radarChart.ariaLabel"
  // parent/AdvancementReport
  | "advancementReport.heading"
  | "advancementReport.noProgressYet"
  // parent/ProgressReport
  | "progressReport.heading"
  | "progressReport.gradeUnknown"
  | "progressReport.noResults"
  | "progressReport.strengthsHeading"
  | "progressReport.workOnHeading"
  | "progressReport.noneYet"
  // docs/DocsIndex
  | "docsIndex.categorySpec"
  | "docsIndex.categoryProduct"
  | "docsIndex.categoryArchitecture"
  | "docsIndex.statusShipped"
  | "docsIndex.statusInProgress"
  | "docsIndex.statusPlanned"
  | "docsIndex.unavailable"
  // docs/DocPage
  | "docPage.notFound"
  | "docPage.backToDocumentation"
  | "docPage.unavailable"
  // docs/BlogIndex
  | "blogIndex.paginationAriaLabel"
  | "blogIndex.previous"
  | "blogIndex.next"
  | "blogIndex.unavailable"
  // docs/BlogPostPage
  | "blogPostPage.notFound"
  | "blogPostPage.backToBlog"
  | "blogPostPage.unavailable"
  // docs/MarkdownContent
  | "markdownContent.displayError";

export type StringKey = PlainStringKey | ParamKey;

/** Every `StringKey` MUST have both an "en" and "fr" entry — a missing key is a `tsc` compile
 *  error by construction (data-model.md validation rule), not a runtime gap. A plain key's value
 *  is a `string`; a parameterized key's value is a `(params) => string` function — the two
 *  languages' functions are independent bodies, not required to agree on param order or
 *  pluralization (contracts/translation-table.contract.md rule 3). */
export const strings: Record<Language, Record<PlainStringKey, string> & { [K in ParamKey]: (params: ParamsByKey[K]) => string }> = {
  en: {
    "nav.home": "Home",
    "countPath.skippedObject": "skipped object",
    "scene.button.done": "Done",
    "scene.button.reset": "Start over",
    "scene.button.same": "Same",
    "scene.button.undo": "Take back",
    "scene.aria.item": "Item",
    "scene.aria.tray": "Group",
    "scene.aria.slot": "Place",
    "scene.aria.answerReady": "Ready to check",
    "scene.announce.placed": "Placed",
    "scene.announce.removed": "Taken back",
    "scene.announce.correct": "Correct",
    "scene.announce.tryAgain": "Try again",
    "scene.flaw.tooFew": "Not enough yet. Look again!",
    "scene.flaw.tooMany": "Too many. Look again!",
    "scene.flaw.offByOne": "Almost! One more or one less.",
    "scene.flaw.order": "These are in the wrong order.",
    "scene.flaw.mirror": "Careful, it is the other way around.",
    "scene.flaw.spacing": "Count each one, not how spread out they are.",
    "scene.flaw.sameButDifferent": "They look alike, but they are not the same.",
    "scene.build-set.label": "Move the things",
    "scene.slot-order.label": "Put them in order",
    "scene.shape-board.label": "Look at the shapes",
    "scene.grid-moves.label": "Move on the grid",
    "scene.measure-compare.label": "Compare them",
    "art.shape.circle": "circle",
    "art.shape.circle.near": "circle (nearly)",
    "art.shape.oval": "oval",
    "art.shape.oval.near": "oval (nearly)",
    "art.shape.square": "square",
    "art.shape.square.near": "square (nearly)",
    "art.shape.rect": "rectangle",
    "art.shape.rect.near": "rectangle (nearly)",
    "art.shape.triangle": "triangle",
    "art.shape.triangle.near": "triangle (nearly)",
    "art.shape.diamond": "diamond",
    "art.shape.diamond.near": "diamond (nearly)",
    "art.shape.pentagon": "pentagon",
    "art.shape.pentagon.near": "pentagon (nearly)",
    "art.shape.hexagon": "hexagon",
    "art.shape.hexagon.near": "hexagon (nearly)",
    "art.shape.star": "star",
    "art.shape.star.near": "star (nearly)",
    "art.solid.sphere": "sphere",
    "art.solid.cube": "cube",
    "art.solid.cone": "cone",
    "art.solid.cylinder": "cylinder",
    "art.solid.pyramid": "pyramid",
    "art.vessel.tall": "tall glass",
    "art.vessel.short": "short glass",
    "art.vessel.wide": "wide bowl",
    "art.vessel.narrow": "narrow glass",
    "art.balance.level": "balanced scale",
    "art.balance.left": "scale tipping left",
    "art.balance.right": "scale tipping right",
    "art.char.bear": "bear",
    "art.char.rabbit": "rabbit",
    "art.char.cat": "cat",
    "art.char.dog": "dog",
    "art.char.robot": "robot",
    "nav.documentation": "Documentation",
    "nav.blog": "Blog",
    "nav.parentArea": "Parent Area",
    "docsIndex.heading": "Documentation",
    "docsIndex.intro":
      "Every specification and reference document behind this product, shipped and planned.",
    "blogIndex.heading": "Blog",
    "blogIndex.intro": "The story of this project, one post per day, newest first.",
    "subjectPage.comingSoon": "Activities for this subject are coming soon.",

    "storageUnavailable.notice":
      "Progress may not be saved on this device right now.",

    "practiceSession.answerAriaLabel": "answer",
    "practiceSession.answerOptionsAriaLabel": "answer options",
    "practiceSession.submit": "Submit",
    "practiceSession.correctFeedback": "Correct!",
    "practiceSession.progressLabel": ({ current, total }) => `Question ${current} of ${total}`,
    "practiceSession.gradeIndicator": ({ grade }) => (grade === "P" ? "P" : `Grade ${grade}`),
    "practiceSession.secondsRemainingAriaLabel": ({ seconds }) => `${seconds} seconds remaining`,
    "practiceSession.timeoutFeedback": ({ correctAnswer }) =>
      `Time's up! The answer was ${correctAnswer}.`,
    "practiceSession.incorrectFeedback": ({ correctAnswer }) =>
      `Not quite — the answer was ${correctAnswer}.`,

    "birthYearInput.unsetPrompt": "Enter your child's year of birth to see their progression chart:",
    "birthYearInput.currentGradeLabel": "Current grade:",
    "birthYearInput.ariaLabel": "Child birth year form",
    "birthYearInput.yearLabel": "Year of birth",
    "birthYearInput.save": "Save",
    "birthYearInput.invalidYear": "Enter a valid four-digit year of birth (not in the future, at most 20 years ago).",

    "subjectPage.activityTab": "Activity",
    "subjectPage.syllabusTab": "Syllabus",
    "subjectPage.searchPlaceholder": "Search…",
    "subjectPage.searchAriaLabel": "Search this grade",
    "subjectPage.filterAriaLabel": "Filter by status",
    "subjectPage.filterAll": "All",
    "subjectPage.filterPassed": "Passed",
    "subjectPage.filterNotYet": "Not yet",
    "subjectPage.noResults": "No matches — try a different search or filter.",
    "subjectPage.topicSkillCount": ({ count }) => `${count} ${count === 1 ? "skill" : "skills"}`,
    "progressStats.passed": ({ count }) => `${count} passed`,
    "progressStats.notYet": ({ count }) => `${count} to do`,

    "adCard.label": "Advertisement",
    "adCard.devPlaceholder": "Ad preview (square, 200×200) — shown here instead of a live ad while running locally",

    "subjectsList.heading": "Subjects",
    "subjectsList.comingSoonHeading": "Coming Soon",
    "subjectsList.comingSoonMessage":
      "The syllabus of each subject below is already available to browse. Interactive activities are on their way.",
    "subjectsList.noSubjectsAvailable": "No subjects available yet.",
    "subjectsList.intro":
      "Pick a subject to practise. Every subject follows a grade-by-grade syllabus, with playful activities that adapt to each child's level.",
    "subjectsList.mathematics.description":
      "Build solid maths foundations, grade by grade, through short playful activities with instant feedback and a syllabus parents can follow.",
    "subjectsList.mathematics.topics": "Numbers · Operations · Geometry · Measurement · Problem solving",
    "subjectsList.open": "Start practising",
    "subjectsList.desc.language-literacy":
      "Reading, writing, vocabulary and grammar: understand stories and express your ideas clearly.",
    "subjectsList.desc.science":
      "Explore how living things, materials, forces and the Earth work through curiosity and simple experiments.",
    "subjectsList.desc.geography":
      "Discover maps, countries, landscapes and climates, and how people live around the world.",
    "subjectsList.desc.history":
      "Travel through time to meet key events, people and civilisations that shaped our world.",
    "subjectsList.desc.civics-ethics":
      "Learn about rules, rights and respect, and how to live well together in a community.",
    "subjectsList.desc.money-financial-literacy":
      "Recognise coins and notes, count change, and learn the basics of saving and spending wisely.",
    "subjectsList.desc.digital-literacy":
      "Use computers and tablets confidently and safely: typing, searching, and staying safe online.",
    "subjectsList.desc.physical-skills-sport":
      "Build coordination, balance and strength through movement, games and sport.",
    "subjectsList.desc.health-safety-first-aid":
      "Learn healthy habits, stay safe at home and outside, and know what to do in an emergency.",
    "subjectsList.desc.music":
      "Listen, keep the rhythm, sing and recognise instruments, notes and melodies.",
    "subjectsList.desc.visual-arts":
      "Draw, paint and create: colours, shapes and techniques, and discovering famous artworks.",
    "subjectsList.desc.dance-drama-performance":
      "Express yourself with your body and voice through movement, mime, role play and stage performance.",
    "subjectsList.desc.practical-life":
      "Everyday skills for independence: tidying, cooking, dressing and looking after your things.",
    "subjectsList.desc.outdoors-nature":
      "Observe plants, animals and habitats, and learn to explore and respect the natural world.",
    "subjectsList.desc.social-emotional":
      "Understand your emotions, be kind to others, and learn to cooperate and solve conflicts.",
    "subjectsList.desc.learning-how-to-learn":
      "Learn how to learn: focus, memory, organisation and persistence, plus how to grow from mistakes.",
    "subjectsList.desc.second-language":
      "Take your first steps in another language: greetings, everyday words and simple phrases.",
    "subjectsList.desc.games-logic-strategy":
      "Sharpen your mind with puzzles, patterns, strategy games and logical reasoning.",
    "subjectsList.desc.general-knowledge":
      "Fun facts and everyday knowledge about the world that every curious child should know.",

    "homeIntro.headline": "Free practice for every core skill before middle school",
    "homeIntro.subheadline":
      "Learn Core Skills gives your child bite-sized practice in the core skills to master before middle school, mapped to a real school syllabus, right in the browser. Mathematics is available now, with more subjects on the way.",
    "homeIntro.freeStatement": "It's completely free — no signup and no payment required.",
    "homeIntro.syncNote":
      "Progress is saved on this device, and you can move it to another one anytime with export and import, for free. " +
      "One optional extra may be offered later for a fee: automatic syncing of progress across devices.",
    "homeIntro.howItWorksHeading": "How it works",
    "homeIntro.howItWorksBody":
      "Add a child below (just a name, no account needed), pick a grade, and start practicing. " +
      "Every activity tracks progress against a real syllabus, so you can see what's mastered and " +
      "what's next — at home, through the end of elementary school.",
    "homeIntro.teaserHeading": "A few of the math topics available now",
    "homeIntro.cta": "Get started",
    "homeIntro.step1Title": "Add your child",
    "homeIntro.step2Title": "Pick a grade",
    "homeIntro.step3Title": "Practice and track progress",

    "switchKidCard.addFirstChildHeading": "Add your first child",
    "switchKidCard.switchKidHeading": "Switch kid",
    "switchKidCard.activeLabel": "(active)",
    "switchKidCard.childNameLabel": "Child's name",
    "switchKidCard.birthYearLabel": "Year of birth",
    "switchKidCard.birthYearHint": "e.g. 2019",
    "switchKidCard.addChild": "Add child",
    "switchKidCard.noGradeSet": "No grade set",
    "switchKidCard.pickPicture": ({ alias }) => `Change ${alias}'s picture`,
    "switchKidCard.choosePicture": "Choose a picture",
    "switchKidCard.switchTo": ({ alias }) => `Switch to ${alias}`,

    "switchLanguageCard.heading": "Switch language",

    "syllabusView.previousGrade": "Previous grade",
    "syllabusView.nextGrade": "Next grade",
    "syllabusView.emptyState": "No competencies defined for this grade yet.",
    "syllabusView.comingSoon": "Coming soon",
    "syllabusView.random": "Random",
    "syllabusView.passedTotal": ({ passed, total }) => `${passed} of ${total} passed`,
    "syllabusView.scoreFraction": ({ correct, total }) => `${correct}/${total}`,
    "syllabusView.openPageAriaLabel": ({ label }) => `Open the "${label}" page`,
    "syllabusView.openActivityPageAriaLabel": ({ label }) => `Open the "${label}" activity's page`,

    "topicMasteryTags.notEnoughAttempts": "Not enough attempts yet",

    "appNav.ariaLabel": "App navigation",
    "appNav.addOrChooseChild": "Who's learning?",
    "appNav.toggleMenu": "Toggle menu",
    "appNav.logoAriaLabel": "Learn Core Skills — go to Home",
    "appNav.brandName": "Learn Core Skills",
    "appNav.languageAriaLabel": ({ languageLabel }) => `Language: ${languageLabel}`,
    "scene.aria.slotNumber": ({ n }) => `Place ${n}`,

    "languageFlagControl.ariaLabel": "Language preference",
    "languageFlagControl.english": "English",
    "languageFlagControl.french": "French",

    "parentArea.heading": "Parent Area",
    "parentArea.intro": "Track your child's progress and manage their profile.",
    "parentArea.noActiveChild": "No active child profile yet.",
    "parentArea.createProfileFirstLink": "Create a child profile first",
    "parentArea.importBelowSuffix": ", or import a previously exported child below.",
    "parentArea.activeChildAriaLabel": "Active child",

    "deleteChildButton.label": "Delete this child",
    "deleteChildButton.dialogAriaLabel": "Confirm child deletion",
    "deleteChildButton.confirmMessage": ({ alias }) =>
      `Delete ${alias} and all of their progress? This can't be undone — consider exporting their data first.`,
    "deleteChildButton.confirm": "Yes, delete permanently",
    "deleteChildButton.cancel": "Cancel",

    "exportChildButton.label": "Export this child's data",

    "importChildButton.label": "Import a child's data",
    "importChildButton.ariaLabel": "Import a child export file",
    "importChildButton.errorUnreadable":
      "That file couldn't be read. Make sure you selected a valid export file.",
    "importChildButton.errorInvalidShape": "That file isn't a valid child export.",
    "importChildButton.errorUnsupportedNewer":
      "That file was exported by a newer version of the app. Update the app to import it.",
    "importChildButton.errorUnsupportedOlder":
      "That file is from a version of the app that's no longer supported for import.",

    "importConflictDialog.ariaLabel": "Resolve import conflict",
    "importConflictDialog.importAsNew": "Import as a new profile",
    "importConflictDialog.replaceExisting": "Replace this profile's data",
    "importConflictDialog.cancel": "Cancel",
    "importConflictDialog.conflictMessage": ({ alias }) =>
      `A profile matching "${alias}" already exists on this device. How should this import be applied?`,

    "skillMasteryTable.ariaLabel": "Skill mastery by grade",
    "skillMasteryTable.subjectHeader": "Subject",
    "skillMasteryTable.skillHeader": "Skill",

    "mathematicsRadar.heading": "Mathematics",

    "wholeChildRadar.heading": "Whole-child skill map",
    "wholeChildRadar.intro":
      "An illustrative map of the full primary-skills framework. Only mathematics is tracked " +
      "today — every other area will show real progress once the app supports it.",

    "radarChart.ariaLabel": "Progress by category",
    "radarChart.axisDescription": ({ label, state, current, target }) => {
      if (state === "not-applicable-at-grade") return `${label}: not yet applicable at this grade`;
      if (state === "not-tracked-yet") return `${label}: not tracked yet`;
      if (target === null) return `${label}: ${current}%`;
      return `${label}: ${current}% (target ${target}%)`;
    },

    "advancementReport.heading": "Advancement Report",
    "advancementReport.noProgressYet":
      "Nothing practised yet — the webs below fill in as practice sessions are completed.",
    "advancementReport.masteryPercent": ({ percent }) => `Mental addition mastery: ${percent}%`,

    "progressReport.heading": "Progress report",
    "progressReport.subtitle": ({ grade, date }) => `${grade} · ${date}`,
    "progressReport.gradeUnknown": "Grade not set",
    "progressReport.noResults": "No results yet — a summary appears once practice sessions are completed.",
    "progressReport.overall": ({ percent }) => `Overall: ${percent}%`,
    "progressReport.strengthsHeading": "Doing well",
    "progressReport.workOnHeading": "Needs more practice",
    "progressReport.noneYet": "Nothing to report here yet.",

    "docsIndex.categorySpec": "Specifications",
    "docsIndex.categoryProduct": "Product",
    "docsIndex.categoryArchitecture": "Architecture",
    "docsIndex.statusShipped": "Shipped",
    "docsIndex.statusInProgress": "In Progress",
    "docsIndex.statusPlanned": "Planned",
    "docsIndex.unavailable": "Documentation is temporarily unavailable. Please try again later.",

    "docPage.notFound": "This document couldn't be found.",
    "docPage.backToDocumentation": "Back to documentation",
    "docPage.unavailable": "This document is temporarily unavailable. Please try again later.",

    "blogIndex.paginationAriaLabel": "Blog pages",
    "blogIndex.previous": "Previous",
    "blogIndex.next": "Next",
    "blogIndex.pageOf": ({ page, pageCount }) => `Page ${page} of ${pageCount}`,
    "blogIndex.unavailable": "The blog is temporarily unavailable. Please try again later.",

    "blogPostPage.unavailable": "This post is temporarily unavailable. Please try again later.",
    "blogPostPage.notFound": "This post couldn't be found.",
    "blogPostPage.backToBlog": "Back to blog",

    "markdownContent.displayError": "This document couldn't be displayed.",

    "notFoundPage.heading": "Page not found",
    "notFoundPage.message": "The page you're looking for doesn't exist or may have moved.",
  },
  fr: {
    "nav.home": "Accueil",
    "countPath.skippedObject": "objet oublié",
    "scene.button.done": "Terminé",
    "scene.button.reset": "Recommencer",
    "scene.button.same": "Pareil",
    "scene.button.undo": "Reprendre",
    "scene.aria.item": "Objet",
    "scene.aria.tray": "Groupe",
    "scene.aria.slot": "Case",
    "scene.aria.answerReady": "Prêt à vérifier",
    "scene.announce.placed": "Posé",
    "scene.announce.removed": "Repris",
    "scene.announce.correct": "Bravo",
    "scene.announce.tryAgain": "Essaie encore",
    "scene.flaw.tooFew": "Pas assez encore. Regarde bien !",
    "scene.flaw.tooMany": "Trop. Regarde bien !",
    "scene.flaw.offByOne": "Presque ! Un de plus ou un de moins.",
    "scene.flaw.order": "Ce n’est pas dans le bon ordre.",
    "scene.flaw.mirror": "Attention, c’est dans l’autre sens.",
    "scene.flaw.spacing": "Compte chacun, pas la place qu’ils prennent.",
    "scene.flaw.sameButDifferent": "Ils se ressemblent, mais ils ne sont pas pareils.",
    "scene.build-set.label": "Déplace les objets",
    "scene.slot-order.label": "Mets-les dans l’ordre",
    "scene.shape-board.label": "Regarde les formes",
    "scene.grid-moves.label": "Déplace-toi sur la grille",
    "scene.measure-compare.label": "Compare-les",
    "art.shape.circle": "cercle",
    "art.shape.circle.near": "cercle (presque)",
    "art.shape.oval": "ovale",
    "art.shape.oval.near": "ovale (presque)",
    "art.shape.square": "carré",
    "art.shape.square.near": "carré (presque)",
    "art.shape.rect": "rectangle",
    "art.shape.rect.near": "rectangle (presque)",
    "art.shape.triangle": "triangle",
    "art.shape.triangle.near": "triangle (presque)",
    "art.shape.diamond": "losange",
    "art.shape.diamond.near": "losange (presque)",
    "art.shape.pentagon": "pentagone",
    "art.shape.pentagon.near": "pentagone (presque)",
    "art.shape.hexagon": "hexagone",
    "art.shape.hexagon.near": "hexagone (presque)",
    "art.shape.star": "étoile",
    "art.shape.star.near": "étoile (presque)",
    "art.solid.sphere": "sphère",
    "art.solid.cube": "cube",
    "art.solid.cone": "cône",
    "art.solid.cylinder": "cylindre",
    "art.solid.pyramid": "pyramide",
    "art.vessel.tall": "grand verre",
    "art.vessel.short": "verre bas",
    "art.vessel.wide": "bol large",
    "art.vessel.narrow": "verre étroit",
    "art.balance.level": "balance en équilibre",
    "art.balance.left": "balance penchée à gauche",
    "art.balance.right": "balance penchée à droite",
    "art.char.bear": "ours",
    "art.char.rabbit": "lapin",
    "art.char.cat": "chat",
    "art.char.dog": "chien",
    "art.char.robot": "robot",
    "nav.documentation": "Docs",
    "nav.blog": "Blogue",
    "nav.parentArea": "Espace parent",
    "docsIndex.heading": "Documentation technique",
    "docsIndex.intro":
      "Chaque spécification et document de référence derrière ce produit, publié ou prévu.",
    "blogIndex.heading": "Blogue",
    "blogIndex.intro": "L'histoire de ce projet, un article par jour, du plus récent au plus ancien.",
    "subjectPage.comingSoon": "Les activités pour cette matière arrivent bientôt.",

    "storageUnavailable.notice":
      "La progression pourrait ne pas être enregistrée sur cet appareil pour le moment.",

    "practiceSession.answerAriaLabel": "réponse",
    "practiceSession.answerOptionsAriaLabel": "options de réponse",
    "practiceSession.submit": "Valider",
    "practiceSession.correctFeedback": "Correct !",
    "practiceSession.progressLabel": ({ current, total }) => `Question ${current} sur ${total}`,
    "practiceSession.gradeIndicator": ({ grade }) =>
      grade === "P" ? "Maternelle" : `${grade}e année`,
    "practiceSession.secondsRemainingAriaLabel": ({ seconds }) => `${seconds} secondes restantes`,
    "practiceSession.timeoutFeedback": ({ correctAnswer }) =>
      `Temps écoulé ! La réponse était ${correctAnswer}.`,
    "practiceSession.incorrectFeedback": ({ correctAnswer }) =>
      `Pas tout à fait — la réponse était ${correctAnswer}.`,

    "birthYearInput.unsetPrompt":
      "Indiquez l'année de naissance de votre enfant pour voir son graphique de progression :",
    "birthYearInput.currentGradeLabel": "Niveau actuel :",
    "birthYearInput.ariaLabel": "Formulaire de l'année de naissance de l'enfant",
    "birthYearInput.yearLabel": "Année de naissance",
    "birthYearInput.save": "Enregistrer",
    "birthYearInput.invalidYear":
      "Saisissez une année de naissance valide à quatre chiffres (pas dans le futur, au plus 20 ans en arrière).",

    "subjectPage.activityTab": "Activité",
    "subjectPage.syllabusTab": "Programme",
    "subjectPage.searchPlaceholder": "Rechercher…",
    "subjectPage.searchAriaLabel": "Rechercher dans ce niveau",
    "subjectPage.filterAriaLabel": "Filtrer par statut",
    "subjectPage.filterAll": "Tous",
    "subjectPage.filterPassed": "Réussis",
    "subjectPage.filterNotYet": "Pas encore",
    "subjectPage.noResults": "Aucun résultat — essayez une autre recherche ou un autre filtre.",
    "subjectPage.topicSkillCount": ({ count }) => `${count} ${count === 1 ? "compétence" : "compétences"}`,
    "progressStats.passed": ({ count }) => `${count} ${count === 1 ? "réussie" : "réussies"}`,
    "progressStats.notYet": ({ count }) => `${count} à faire`,

    "adCard.label": "Publicité",
    "adCard.devPlaceholder": "Aperçu de la publicité (carré, 200×200) — affiché ici au lieu d'une vraie publicité en local",

    "subjectsList.heading": "Matières",
    "subjectsList.comingSoonHeading": "Bientôt disponible",
    "subjectsList.comingSoonMessage":
      "Le programme de chacune des matières ci-dessous est déjà consultable. Les activités interactives arrivent bientôt.",
    "subjectsList.noSubjectsAvailable": "Aucune matière disponible pour le moment.",
    "subjectsList.intro":
      "Choisissez une matière à pratiquer. Chaque matière suit un programme niveau par niveau, avec des activités ludiques qui s'adaptent au niveau de chaque enfant.",
    "subjectsList.mathematics.description":
      "Construisez de solides bases en mathématiques, niveau par niveau, grâce à de courtes activités ludiques avec retour immédiat et un programme que les parents peuvent suivre.",
    "subjectsList.mathematics.topics":
      "Nombres · Opérations · Géométrie · Mesures · Résolution de problèmes",
    "subjectsList.open": "Commencer à s'entraîner",
    "subjectsList.desc.language-literacy":
      "Lecture, écriture, vocabulaire et grammaire : comprendre des histoires et exprimer clairement ses idées.",
    "subjectsList.desc.science":
      "Explorer le vivant, la matière, les forces et la Terre grâce à la curiosité et à de simples expériences.",
    "subjectsList.desc.geography":
      "Découvrir les cartes, les pays, les paysages et les climats, et la façon dont on vit dans le monde.",
    "subjectsList.desc.history":
      "Voyager dans le temps à la rencontre des événements, des personnages et des civilisations qui ont façonné notre monde.",
    "subjectsList.desc.civics-ethics":
      "Comprendre les règles, les droits et le respect, et apprendre à bien vivre ensemble.",
    "subjectsList.desc.money-financial-literacy":
      "Reconnaître les pièces et les billets, rendre la monnaie et découvrir les bases de l'épargne et des achats réfléchis.",
    "subjectsList.desc.digital-literacy":
      "Utiliser ordinateurs et tablettes avec assurance et en sécurité : clavier, recherche et vigilance en ligne.",
    "subjectsList.desc.physical-skills-sport":
      "Développer coordination, équilibre et force grâce au mouvement, aux jeux et au sport.",
    "subjectsList.desc.health-safety-first-aid":
      "Adopter de bonnes habitudes de santé, rester en sécurité à la maison et dehors, et savoir réagir en cas d'urgence.",
    "subjectsList.desc.music":
      "Écouter, tenir le rythme, chanter et reconnaître les instruments, les notes et les mélodies.",
    "subjectsList.desc.visual-arts":
      "Dessiner, peindre et créer : couleurs, formes et techniques, et découverte d'œuvres célèbres.",
    "subjectsList.desc.dance-drama-performance":
      "S'exprimer avec son corps et sa voix : mouvement, mime, jeux de rôle et spectacle.",
    "subjectsList.desc.practical-life":
      "Les gestes du quotidien pour gagner en autonomie : ranger, cuisiner, s'habiller et prendre soin de ses affaires.",
    "subjectsList.desc.outdoors-nature":
      "Observer les plantes, les animaux et leurs milieux, et apprendre à explorer et respecter la nature.",
    "subjectsList.desc.social-emotional":
      "Comprendre ses émotions, être bienveillant avec les autres, coopérer et résoudre les conflits.",
    "subjectsList.desc.learning-how-to-learn":
      "Apprendre à apprendre : concentration, mémoire, organisation et persévérance, et savoir progresser grâce à ses erreurs.",
    "subjectsList.desc.second-language":
      "Faire ses premiers pas dans une autre langue : salutations, mots du quotidien et phrases simples.",
    "subjectsList.desc.games-logic-strategy":
      "Aiguiser son esprit avec des énigmes, des suites logiques, des jeux de stratégie et du raisonnement.",
    "subjectsList.desc.general-knowledge":
      "Des anecdotes et des connaissances du quotidien que tout enfant curieux devrait connaître.",

    "homeIntro.headline": "Pratique gratuite de toutes les compétences de base avant le collège",
    "homeIntro.subheadline":
      "Learn Core Skills propose à votre enfant des exercices courts pour maîtriser les compétences de base avant l'entrée au collège, alignés sur un vrai programme scolaire, directement dans le navigateur. Les mathématiques sont disponibles dès maintenant, d'autres matières suivront.",
    "homeIntro.freeStatement": "C'est entièrement gratuit — aucune inscription, aucun paiement requis.",
    "homeIntro.syncNote":
      "La progression est enregistrée sur cet appareil, et vous pouvez la transférer vers un autre à tout moment par export et import, gratuitement. " +
      "Une option supplémentaire pourrait être proposée plus tard, moyennant un coût : la synchronisation automatique de la progression entre appareils.",
    "homeIntro.howItWorksHeading": "Comment ça marche",
    "homeIntro.howItWorksBody":
      "Ajoutez un enfant ci-dessous (juste un prénom, aucun compte requis), choisissez un niveau, " +
      "et commencez à pratiquer. Chaque activité suit la progression par rapport à un vrai " +
      "programme, pour voir ce qui est maîtrisé et ce qui suit — à la maison, jusqu'à la fin de " +
      "l'école primaire.",
    "homeIntro.teaserHeading": "Quelques sujets de mathématiques disponibles maintenant",
    "homeIntro.cta": "Commencer",
    "homeIntro.step1Title": "Ajoutez votre enfant",
    "homeIntro.step2Title": "Choisissez un niveau",
    "homeIntro.step3Title": "Pratiquez et suivez les progrès",

    "switchKidCard.addFirstChildHeading": "Ajoutez votre premier enfant",
    "switchKidCard.switchKidHeading": "Changer d'enfant",
    "switchKidCard.activeLabel": "(actif)",
    "switchKidCard.childNameLabel": "Prénom de l'enfant",
    "switchKidCard.birthYearLabel": "Année de naissance",
    "switchKidCard.birthYearHint": "ex. 2019",
    "switchKidCard.addChild": "Ajouter l'enfant",
    "switchKidCard.noGradeSet": "Aucun niveau défini",
    "switchKidCard.pickPicture": ({ alias }) => `Changer l'image de ${alias}`,
    "switchKidCard.choosePicture": "Choisis une image",
    "switchKidCard.switchTo": ({ alias }) => `Passer à ${alias}`,

    "switchLanguageCard.heading": "Changer de langue",

    "syllabusView.previousGrade": "Précédent",
    "syllabusView.nextGrade": "Suivant",
    "syllabusView.emptyState": "Aucune compétence définie pour ce niveau pour le moment.",
    "syllabusView.comingSoon": "Bientôt disponible",
    "syllabusView.random": "Aléatoire",
    "syllabusView.passedTotal": ({ passed, total }) => `${passed} sur ${total} réussies`,
    "syllabusView.scoreFraction": ({ correct, total }) => `${correct}/${total}`,
    "syllabusView.openPageAriaLabel": ({ label }) => `Ouvrir la page « ${label} »`,
    "syllabusView.openActivityPageAriaLabel": ({ label }) => `Ouvrir la page de l'activité « ${label} »`,

    "topicMasteryTags.notEnoughAttempts": "Pas encore assez d'essais",

    "appNav.ariaLabel": "Navigation de l'application",
    "appNav.addOrChooseChild": "Qui apprend ?",
    "appNav.toggleMenu": "Ouvrir le menu",
    "appNav.logoAriaLabel": "Learn Core Skills — retour à l'accueil",
    "appNav.brandName": "Learn Core Skills",
    "appNav.languageAriaLabel": ({ languageLabel }) => `Langue : ${languageLabel}`,
    "scene.aria.slotNumber": ({ n }) => `Place ${n}`,

    "languageFlagControl.ariaLabel": "Préférence de langue",
    "languageFlagControl.english": "Anglais",
    "languageFlagControl.french": "Français",

    "parentArea.heading": "Espace parent",
    "parentArea.intro": "Suivez les progrès de votre enfant et gérez son profil.",
    "parentArea.noActiveChild": "Aucun profil d'enfant actif pour le moment.",
    "parentArea.createProfileFirstLink": "Créez d'abord un profil d'enfant",
    "parentArea.importBelowSuffix": ", ou importez ci-dessous un enfant précédemment exporté.",
    "parentArea.activeChildAriaLabel": "Enfant actif",

    "deleteChildButton.label": "Supprimer cet enfant",
    "deleteChildButton.dialogAriaLabel": "Confirmer la suppression de l'enfant",
    "deleteChildButton.confirmMessage": ({ alias }) =>
      `Supprimer ${alias} et toute sa progression ? Cette action est irréversible — pensez à exporter ses données d'abord.`,
    "deleteChildButton.confirm": "Oui, supprimer définitivement",
    "deleteChildButton.cancel": "Annuler",

    "exportChildButton.label": "Exporter les données de cet enfant",

    "importChildButton.label": "Importer les données d'un enfant",
    "importChildButton.ariaLabel": "Importer un fichier d'export d'enfant",
    "importChildButton.errorUnreadable":
      "Ce fichier n'a pas pu être lu. Assurez-vous d'avoir sélectionné un fichier d'export valide.",
    "importChildButton.errorInvalidShape": "Ce fichier n'est pas un export d'enfant valide.",
    "importChildButton.errorUnsupportedNewer":
      "Ce fichier a été exporté par une version plus récente de l'application. Mettez à jour l'application pour l'importer.",
    "importChildButton.errorUnsupportedOlder":
      "Ce fichier provient d'une version de l'application qui n'est plus prise en charge pour l'import.",

    "importConflictDialog.ariaLabel": "Résoudre le conflit d'import",
    "importConflictDialog.importAsNew": "Importer comme nouveau profil",
    "importConflictDialog.replaceExisting": "Remplacer les données de ce profil",
    "importConflictDialog.cancel": "Annuler",
    "importConflictDialog.conflictMessage": ({ alias }) =>
      `Un profil correspondant à « ${alias} » existe déjà sur cet appareil. Comment souhaitez-vous appliquer cet import ?`,

    "skillMasteryTable.ariaLabel": "Maîtrise des compétences par niveau",
    "skillMasteryTable.subjectHeader": "Matière",
    "skillMasteryTable.skillHeader": "Compétence",

    "mathematicsRadar.heading": "Mathématiques",

    "wholeChildRadar.heading": "Carte des compétences de l'enfant",
    "wholeChildRadar.intro":
      "Une carte illustrative du référentiel complet des compétences du primaire. Seules les " +
      "mathématiques sont suivies aujourd'hui — chaque autre domaine affichera une progression " +
      "réelle une fois que l'application le prendra en charge.",

    "radarChart.ariaLabel": "Progression par catégorie",
    "radarChart.axisDescription": ({ label, state, current, target }) => {
      if (state === "not-applicable-at-grade") return `${label} : pas encore applicable à ce niveau`;
      if (state === "not-tracked-yet") return `${label} : pas encore suivi`;
      if (target === null) return `${label} : ${current} %`;
      return `${label} : ${current} % (objectif ${target} %)`;
    },

    "advancementReport.heading": "Rapport de progression",
    "advancementReport.noProgressYet":
      "Rien n'a encore été pratiqué — les toiles ci-dessous se remplissent au fil des séances de pratique.",
    "advancementReport.masteryPercent": ({ percent }) => `Maîtrise de l'addition mentale : ${percent} %`,

    "progressReport.heading": "Bulletin de progression",
    "progressReport.subtitle": ({ grade, date }) => `${grade} · ${date}`,
    "progressReport.gradeUnknown": "Année non définie",
    "progressReport.noResults":
      "Pas encore de résultats — un résumé apparaît dès que des séances de pratique sont terminées.",
    "progressReport.overall": ({ percent }) => `Global : ${percent} %`,
    "progressReport.strengthsHeading": "Points forts",
    "progressReport.workOnHeading": "À pratiquer davantage",
    "progressReport.noneYet": "Rien à signaler pour le moment.",

    "docsIndex.categorySpec": "Spécifications",
    "docsIndex.categoryProduct": "Produit",
    "docsIndex.categoryArchitecture": "Architecture logicielle",
    "docsIndex.statusShipped": "Publié",
    "docsIndex.statusInProgress": "En cours",
    "docsIndex.statusPlanned": "Prévu",
    "docsIndex.unavailable": "La documentation est temporairement indisponible. Veuillez réessayer plus tard.",

    "docPage.notFound": "Ce document est introuvable.",
    "docPage.backToDocumentation": "Retour à la documentation",
    "docPage.unavailable": "Ce document est temporairement indisponible. Veuillez réessayer plus tard.",

    "blogIndex.paginationAriaLabel": "Pages du blog",
    "blogIndex.previous": "Précédent",
    "blogIndex.next": "Suivant",
    "blogIndex.pageOf": ({ page, pageCount }) => `Page ${page} sur ${pageCount}`,
    "blogIndex.unavailable": "Le blog est temporairement indisponible. Veuillez réessayer plus tard.",

    "blogPostPage.unavailable": "Cet article est temporairement indisponible. Veuillez réessayer plus tard.",
    "blogPostPage.notFound": "Cet article est introuvable.",
    "blogPostPage.backToBlog": "Retour au blog",

    "markdownContent.displayError": "Ce document n'a pas pu être affiché.",

    "notFoundPage.heading": "Page introuvable",
    "notFoundPage.message": "La page que vous cherchez n'existe pas ou a peut-être été déplacée.",
  },
};
