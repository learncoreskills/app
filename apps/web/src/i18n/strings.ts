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
  "syllabusView.scorePercent": { percent: number };
  "syllabusView.scoreInfoAriaLabel": { label: string };
  "syllabusView.scoreInfoRow": { label: string; weight: number; score: string };
  "syllabusView.openPageAriaLabel": { label: string };
  "appNav.languageAriaLabel": { languageLabel: string };
  "subjectPage.backTo": { parent: string };
  "nav.announcePage": { title: string };
  "endScreen.starsSummary": { earned: number; total: number };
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
  "scene.pick.groupAria": { n: number };
  "scene.build-set.itemAria": { zone: string };
  "scene.build-set.zoneAria": { name: string; count: number };
  "scene.build-set.count": { n: number };
  "numberHunt.feedback.lookalike": { picked: number; target: number };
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
  | "scene.build-set.zone.pile"
  | "scene.build-set.zone.plate"
  | "scene.build-set.zone.tray"
  | "scene.build-set.zone.bin"
  | "scene.build-set.zone.basket"
  | "scene.build-set.zone.hand"
  | "scene.build-set.zone.person"
  | "scene.build-set.tooFew"
  | "scene.build-set.tooMany"
  | "scene.build-set.offByOne"
  | "scene.build-set.onlyOne"
  | "scene.build-set.wrong"
  | "scene.build-set.zone.groupA"
  | "scene.build-set.zone.groupB"
  | "scene.build-set.zone.together"
  | "scene.build-set.zone.away"
  | "scene.build-set.zone.leftHand"
  | "scene.build-set.zone.rightHand"
  | "scene.build-set.zone.friend1"
  | "scene.build-set.zone.friend2"
  | "scene.build-set.zone.friend3"
  | "scene.build-set.zone.purse"
  | "scene.build-set.zone.shop"
  | "scene.build-set.joinHint"
  | "scene.build-set.takeHint"
  | "scene.build-set.payTooFew"
  | "scene.build-set.payTooMany"
  | "scene.flaw.removed"
  | "scene.flaw.start"
  | "scene.flaw.recount"
  // 051 batch-1 per-misconception feedback (preschool scene redesigns)
  | "flashDots.feedback.regroup"
  | "flashDots.feedback.offByOne"
  | "tenFrame.feedback.count"
  | "tenFrame.feedback.n6"
  | "tenFrame.feedback.n7"
  | "tenFrame.feedback.n8"
  | "tenFrame.feedback.n9"
  | "tenFrame.feedback.n10"
  | "fillTheFrame.feedback.addMissing"
  | "makeTenFriends.feedback.gap"
  | "whichFrame.feedback.few"
  | "whichFrame.feedback.many"
  | "hideCounters.feedback.seen"
  | "hideCounters.feedback.total"
  | "hideCounters.feedback.recount"
  | "pv1.feedback.total"
  | "pv1.feedback.groupByTen"
  | "pv1.feedback.leftover"
  | "pv1.feedback.tensNotOnes"
  | "pv2.feedback.tensCount"
  | "pv2.feedback.wholeNumber"
  | "pv2.feedback.countHops"
  | "pv2.feedback.notWholeTen"
  | "pv3.feedback.swapped"
  | "pv3.feedback.tensOnly"
  | "pv3.feedback.onesOnly"
  | "pv3.feedback.countAll"
  | "pv3.feedback.oneTen"
  | "pv6.feedback.digitValue"
  | "pv6.feedback.onesValue"
  | "pv6.feedback.orderMatters"
  | "pv6.feedback.tensFirst"
  | "g2pv1.feedback.countAll"
  | "g2pv1.feedback.swapped"
  | "g2pv1.feedback.missingPlace"
  | "g2pv1.feedback.tenTens"
  | "g2pv1.feedback.hundredsOnly"
  | "g2pv2.feedback.digitItself"
  | "g2pv2.feedback.wrongPlace"
  | "g2pv2.feedback.otherDigit"
  | "g2pv2.feedback.compare"
  | "g2pv2.feedback.order"
  | "g2pv3.feedback.dropZero"
  | "g2pv3.feedback.movedZero"
  | "g2pv3.feedback.zeroWorth"
  | "g2pv3.feedback.compare"
  | "g2pv4.feedback.noTrade"
  | "g2pv4.feedback.tradedOnly"
  | "g2pv4.feedback.swappedParts"
  | "g2pv4.feedback.wholeNumber"
  | "g2pv4.feedback.waysCount"
  | "g2pv6.feedback.wrongAmount"
  | "g2pv6.feedback.wrongDirection"
  | "g2pv6.feedback.noBridge"
  | "g2pv6.feedback.hundredsMoved"
  | "g2pv6.feedback.chainMiss"
  | "g2pv7.feedback.tensMoved"
  | "g2pv7.feedback.onesMoved"
  | "g2pv7.feedback.wrongDirection"
  | "g2pv7.feedback.lostDigit"
  | "g2pv7.feedback.chainMiss"
  | "sameOrNot.feedback.leftover"
  | "sameOrNot.feedback.spread"
  | "sameOrNot.feedback.kindDoesNotMatter"
  | "activity.preschool-bigger-number.feedback.reveal.moreDots"
  | "activity.preschool-bigger-number.feedback.reveal.fewerDots"
  | "activity.preschool-bigger-number.feedback.zeroVsOne"
  | "activity.preschool-bigger-number.feedback.oneMore"
  | "compareNum.feedback.moreBy"
  | "compareNum.feedback.matchUp"
  | "compareNum.feedback.zero"
  | "numeralTwins.feedback.same"
  | "numeralTwins.feedback.diff"
  | "numeralTwins.hint.6-9"
  | "numeralTwins.hint.2-5"
  | "numeralTwins.hint.3-8"
  | "numeralTwins.hint.1-7"
  | "numeralTwins.hint.0-6"
  | "activity.show-the-number.hint.recount"
  | "activity.show-the-number.hint.longer-not-more"
  | "activity.show-the-number.hint.tens-first"
  | "numberHunt.feedback.generic"
  | "ordinals.feedback.countFromFlag"
  | "ordinals.feedback.neighbour"
  | "ordinals.feedback.fromEnd"
  | "ordinals.feedback.ends"
  | "ordinals.feedback.countAll"
  | "ordinals.feedback.countFlag"
  | "stillTheSame.feedback.longerNotMore"
  | "stillTheSame.feedback.pairedSame"
  | "stillTheSame.feedback.leftover"
  | "stillTheSame.feedback.addedHidden"
  | "stillTheSame.feedback.kindDoesNotMatter"
  | "whichRowHasMore.feedback.longerTrap"
  | "whichRowHasMore.feedback.spreadSame"
  | "whichRowHasMore.feedback.leftover"
  | "pickRightWay.feedback.sixNine"
  | "pickRightWay.feedback.digitOrder"
  | "pickRightWay.feedback.lookalike"
  | "isZero.feedback.oneNotZero"
  | "isZero.feedback.emptyMeansZero"
  | "isZero.feedback.zeroFirst"
  | "qw.fb.lineUp"
  | "qw.fb.leftover"
  | "qw.fb.pairSame"
  | "qw.fb.someNotNone"
  | "qw.fb.someNotAll"
  | "qw.fb.allEvery"
  | "qw.fb.noneEmpty"
  | "nameGroup.fb.showRule"
  | "nameGroup.fb.sameColourNotKind"
  | "nameGroup.fb.sameKindNotColour"
  | "solids.name.fb.coneVsCylinder"
  | "solids.name.fb.cubeVsSphere"
  | "solids.name.fb.tryAgain"
  | "oddOneOut.fb.wrongSameGroup"
  | "oddOneOut.fb.wrongIrrelevantAttr"
  | "math.geo.nameShape.fb.tryAgain"
  | "math.geo.nameShape.fb.tiltedSquare"
  | "math.geo.nameShape.fb.tiltedTriangle"
  | "math.geo.nameShape.fb.rectangle"
  | "math.geo.nameShape.fb.oval"
  | "math.p.solidmatch.hint.cubeVsSquare"
  | "math.p.solidmatch.hint.cylinderVsRect"
  | "math.p.solidmatch.hint.coneVsTriangle"
  | "math.p.solidmatch.hint.sphereRolls"
  | "measure.what.hint.longVsTall"
  | "measure.what.hint.heavyVsBig"
  | "measure.what.hint.capacityVsWeight"
  | "measure.what.hint.tryAgain"
  | "factsFive.feedback.ignoredSecond"
  | "factsFive.feedback.offByOne"
  | "factsFive.feedback.mixedOp"
  | "factsFive.feedback.reveal"
  | "activity.teen-numbers.hint.forgot-ten"
  | "activity.teen-numbers.hint.only-extras"
  | "activity.teen-numbers.hint.recount"
  | "activity.teen-numbers.hint.whole-not-extras"
  | "ea.fb.lineUp"
  | "ea.fb.matchNotCount"
  | "ea.fb.showClue"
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
  | "practiceSession.stillHerePrompt"
  | "practiceSession.stillHereButton"
  // BirthYearInput (044-birth-year-grade)
  | "birthYearInput.unsetPrompt"
  | "birthYearInput.currentGradeLabel"
  | "birthYearInput.legacyPrompt"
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
  | "nav.breadcrumbAriaLabel"
  | "nav.levelSwitcher.label"
  | "nav.levelSwitcher.easier"
  | "nav.levelSwitcher.harder"
  | "nav.levelSwitcher.noEasier"
  | "nav.levelSwitcher.noHarder"
  | "nav.levelSwitcher.noTopicEasier"
  | "nav.levelSwitcher.noTopicHarder"
  | "nav.topicSwitcher.label"
  | "nav.topicSwitcher.previous"
  | "nav.topicSwitcher.next"
  | "endScreen.nextActivity"
  | "endScreen.nextSkill"
  | "endScreen.harderLevel"
  | "endScreen.anotherTopic"
  | "endScreen.playAgain"
  | "endScreen.backToList"
  | "subjectPage.siblingSkillsHeading"
  | "subjectPage.allActivities"
  // AdSquareCard
  | "adCard.label"
  | "adCard.devPlaceholder"
  // Site chrome / ads / blog sections (058-adsense-compliance)
  | "site.footer.privacy"
  | "site.footer.about"
  | "site.footer.contact"
  | "site.footer.facebook"
  | "site.footer.terms"
  | "site.footer.consentSettings"
  | "houseBanner.text"
  | "houseBanner.dismiss"
  | "houseBanner.donate"
  | "site.otherLanguageNotice"
  | "site.otherLanguageNotice.link"
  | "blog.section.articles"
  | "blog.section.news"
  | "blog.authorLine"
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
  | "syllabusView.scoreInfoTitle"
  | "syllabusView.scoreInfoIntro"
  | "syllabusView.scoreInfoNotStarted"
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
  | "importChildButton.errorStorageFailed"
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
  | "progressReport.expandAll"
  | "progressReport.collapseAll"
  | "progressReport.notPlayed"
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
    "scene.build-set.zone.pile": "Pile",
    "scene.build-set.zone.plate": "Plate",
    "scene.build-set.zone.tray": "Tray",
    "scene.build-set.zone.bin": "Bin",
    "scene.build-set.zone.basket": "Basket",
    "scene.build-set.zone.hand": "Hand",
    "scene.build-set.zone.person": "Friend",
    "scene.build-set.tooFew": "Not enough yet. Add some more!",
    "scene.build-set.tooMany": "That is too many. Put one back!",
    "scene.build-set.offByOne": "So close! Count again, one by one.",
    "scene.build-set.onlyOne": "You only moved one group. Move them all together!",
    "scene.build-set.wrong": "Not quite. Look at both groups again.",
    "scene.build-set.zone.groupA": "First group",
    "scene.build-set.zone.groupB": "Second group",
    "scene.build-set.zone.together": "Together",
    "scene.build-set.zone.away": "Gone",
    "scene.build-set.zone.leftHand": "Left hand",
    "scene.build-set.zone.rightHand": "Right hand",
    "scene.build-set.zone.friend1": "Friend 1",
    "scene.build-set.zone.friend2": "Friend 2",
    "scene.build-set.zone.friend3": "Friend 3",
    "scene.build-set.zone.purse": "Purse",
    "scene.build-set.zone.shop": "Shop",
    "scene.build-set.joinHint": "More came, so we have more. Put them together!",
    "scene.build-set.takeHint": "Some went away, so there are fewer. Take them out!",
    "scene.flaw.removed": "Those are the ones that went away. Count the ones still here.",
    "scene.flaw.start": "That is how many we began with. Some left!",
    "scene.flaw.recount": "Take them away again, then count the ones still here.",
    "scene.build-set.payTooFew": "The shop needs more coins. Count the empty spots!",
    "scene.build-set.payTooMany": "Just enough! Put the extra coins back in the purse.",
    "flashDots.feedback.regroup": "Look for small groups, like 2 and 1.",
    "flashDots.feedback.offByOne": "So close! Look again, one more or one less.",
    "tenFrame.feedback.count": "Look again and count the counters one by one: 1, 2, 3.",
    "tenFrame.feedback.n6": "Look again: 5 and 1 more is 6.",
    "tenFrame.feedback.n7": "Look again: 5 and 2 more is 7.",
    "tenFrame.feedback.n8": "Look again: 5 and 3 more is 8.",
    "tenFrame.feedback.n9": "Look again: 5 and 4 more is 9.",
    "tenFrame.feedback.n10": "Look again: 5 and 5 more is 10.",
    "fillTheFrame.feedback.addMissing": "Count how many more animals it takes to reach the number.",
    "makeTenFriends.feedback.gap": "Count the empty seats. They are the friends that make 10.",
    "whichFrame.feedback.few": "That frame has too few counters. Count again, one by one.",
    "whichFrame.feedback.many": "That frame has too many counters. Count again, one by one.",
    "hideCounters.feedback.seen": "That is how many you can SEE. Count the hidden ones.",
    "hideCounters.feedback.total": "That is all of them. Take away the ones you can see.",
    "hideCounters.feedback.recount": "Close! Count again, one by one.",
    "pv1.feedback.total": "That is all of them. Count how many groups of ten are inside.",
    "pv1.feedback.groupByTen": "Make groups of 10: every group of 10 is 1 ten.",
    "pv1.feedback.leftover": "That is how many stay loose. Count the full groups of ten.",
    "pv1.feedback.tensNotOnes": "That is the number of tens. Look for the ones that stay loose.",
    "pv2.feedback.tensCount": "That counts the tens. A whole ten like 30 is 3 tens and 0 ones.",
    "pv2.feedback.wholeNumber": "That is the whole number. Count how many tens are in it: 60 is 6 tens.",
    "pv2.feedback.countHops": "Count each hop of ten: one hop is 10, two hops are 20.",
    "pv2.feedback.notWholeTen": "A whole ten has 0 ones: 10, 20, 30, 40 ...",
    "pv3.feedback.swapped": "Careful with the order: the tens digit comes first, then the ones digit.",
    "pv3.feedback.tensOnly": "That is only the tens. Add the loose cubes too.",
    "pv3.feedback.onesOnly": "That is only the ones. Look at the ten-rods too.",
    "pv3.feedback.countAll": "That counts every block as 1. A ten-rod is worth 10, a cube is worth 1.",
    "pv3.feedback.oneTen": "A number from 11 to 19 has 1 ten. Now count the loose cubes.",
    "pv6.feedback.digitValue": "A digit's place matters. In 47 the 4 is in the tens place, so it is worth 40.",
    "pv6.feedback.onesValue": "A digit in the ones place is worth just that many ones. In 47 the 7 is worth 7.",
    "pv6.feedback.orderMatters": "The order matters: 47 and 74 are different numbers.",
    "pv6.feedback.tensFirst": "Look at the tens first. More tens means a bigger number.",
    "g2pv1.feedback.countAll": "That counts every block as 1. A hundred-flat is worth 100, a ten-rod 10 and a cube 1.",
    "g2pv1.feedback.swapped": "Careful with the order: hundreds first, then tens, then ones.",
    "g2pv1.feedback.missingPlace": "A place is missing. Check the hundreds, the tens and the ones.",
    "g2pv1.feedback.tenTens": "Ten tens make one hundred. Trade them, then count again.",
    "g2pv1.feedback.hundredsOnly": "That is only the hundreds. Look at the other blocks too.",
    "g2pv2.feedback.digitItself": "That is the digit itself. What it is worth depends on its place.",
    "g2pv2.feedback.wrongPlace": "Check the place of that digit: hundreds, tens or ones?",
    "g2pv2.feedback.otherDigit": "That is the value of a different digit. Find the digit that is asked.",
    "g2pv2.feedback.compare": "Find the value of each digit first, then compare them.",
    "g2pv2.feedback.order": "The digit that is worth the most goes in the hundreds place.",
    "g2pv3.feedback.dropZero": "A zero is missing. The empty place needs a 0 to hold it: 305, not 35.",
    "g2pv3.feedback.movedZero": "The zero is in the wrong place. Check which place is empty.",
    "g2pv3.feedback.zeroWorth": "A zero is worth nothing, but it still holds its place. Look at where it sits.",
    "g2pv3.feedback.compare": "Compare the hundreds first, then the tens: the zero place is worth less.",
    "g2pv4.feedback.noTrade": "You traded a ten, so the ones grow. Add the 10 ones you got from the ten.",
    "g2pv4.feedback.tradedOnly": "Those are only the new ones. Count the ones that were already there too.",
    "g2pv4.feedback.swappedParts": "That is the other part. Check whether the blank is tens or ones.",
    "g2pv4.feedback.wholeNumber": "That is the whole number. The blank is only one part of it.",
    "g2pv4.feedback.waysCount": "Count every choice, from 0 tens up to all the tens.",
    "g2pv6.feedback.wrongAmount": "That moves by 1. Ten more or ten less changes the tens digit.",
    "g2pv6.feedback.wrongDirection": "Check the direction. More goes up, less goes down.",
    "g2pv6.feedback.noBridge": "The tens ran out. Going past 9 tens (or below 0) changes the hundreds digit too.",
    "g2pv6.feedback.hundredsMoved": "That is 100 away. Ten is much smaller: only one tens step.",
    "g2pv6.feedback.chainMiss": "Do every step in order, including the ones that go the other way.",
    "g2pv7.feedback.tensMoved": "That changes the tens by one. Adding or taking 100 changes the hundreds digit.",
    "g2pv7.feedback.onesMoved": "That moves by 1. A hundred is a whole hundreds step.",
    "g2pv7.feedback.wrongDirection": "Check the direction. More goes up, less goes down.",
    "g2pv7.feedback.lostDigit": "The tens and the ones stay put. Only the hundreds digit changes, so keep the other digits.",
    "g2pv7.feedback.chainMiss": "Do every step in order, including the ones that go the other way.",
    "sameOrNot.feedback.leftover": "Match them up. One is left over!",
    "sameOrNot.feedback.spread": "Spread out or squeezed in, it is the same number.",
    "sameOrNot.feedback.kindDoesNotMatter": "The pictures can differ. Only the number counts.",
    "activity.preschool-bigger-number.feedback.reveal.moreDots": "The bigger number has more dots.",
    "activity.preschool-bigger-number.feedback.reveal.fewerDots": "The smaller number has fewer dots.",
    "activity.preschool-bigger-number.feedback.zeroVsOne": "Zero is an empty frame. One has a dot.",
    "activity.preschool-bigger-number.feedback.oneMore": "Next to each other: one more is bigger.",
    "compareNum.feedback.moreBy": "Look at the frames. One has more.",
    "compareNum.feedback.matchUp": "Match the dots one to one. See the extra one?",
    "compareNum.feedback.zero": "Zero is empty. One has a dot.",
    "numeralTwins.feedback.same": "These are the same number.",
    "numeralTwins.feedback.diff": "These are different numbers.",
    "numeralTwins.hint.6-9": "The 6 curls open at the top, the 9 at the bottom.",
    "numeralTwins.hint.2-5": "The 2 has a flat bottom, the 5 has a hook.",
    "numeralTwins.hint.3-8": "The 3 is open on the left, the 8 is closed.",
    "numeralTwins.hint.1-7": "The 7 has a roof, the 1 is a stick.",
    "numeralTwins.hint.0-6": "The 0 is a closed loop, the 6 has a tail.",
    "activity.show-the-number.hint.recount": "Count again, touching each one.",
    "activity.show-the-number.hint.longer-not-more": "A longer row is not always more.",
    "activity.show-the-number.hint.tens-first": "Look at the first digit: how many tens?",
    "numberHunt.feedback.generic": "Not that one. Look at the shapes again.",
    "ordinals.feedback.countFromFlag": "Start at the flag and count: 1st, 2nd, 3rd.",
    "ordinals.feedback.neighbour": "So close! Count from the flag again, one by one.",
    "ordinals.feedback.fromEnd": "Start from the flag. The flag side is 1st.",
    "ordinals.feedback.ends": "First is next to the flag. Last is at the far end.",
    "ordinals.feedback.countAll": "Count every one in the line. The last number is how many.",
    "ordinals.feedback.countFlag": "The flag is not in line. Count only the ones in the line.",
    "stillTheSame.feedback.longerNotMore": "Longer is not more. Spreading out keeps the same number.",
    "stillTheSame.feedback.pairedSame": "Match them up one to one. Nothing is left over: same!",
    "stillTheSame.feedback.leftover": "Match them up. One is left over, so not the same.",
    "stillTheSame.feedback.addedHidden": "One was added or taken away under the cover. Match them up!",
    "stillTheSame.feedback.kindDoesNotMatter": "The pictures can differ. Only the number counts.",
    "whichRowHasMore.feedback.longerTrap": "Longer is not more. Let us match them up.",
    "whichRowHasMore.feedback.spreadSame": "Moving things apart does not add any. Match them up: same!",
    "whichRowHasMore.feedback.leftover": "Match them up. See the one left over?",
    "pickRightWay.feedback.sixNine": "The 6 has its belly at the bottom. The 9 has it at the top.",
    "pickRightWay.feedback.digitOrder": "Say the tens first. The first digit comes first.",
    "pickRightWay.feedback.lookalike": "Close, but look at how it is shaped. Try again.",
    "isZero.feedback.oneNotZero": "One is one thing. Zero is none.",
    "isZero.feedback.emptyMeansZero": "Zero means nothing inside. Look for the empty one.",
    "isZero.feedback.zeroFirst": "Zero comes first, before 1.",
    "qw.fb.lineUp": "Line them up one by one: the one with leftovers has more.",
    "qw.fb.leftover": "Look at the leftover when we pair them up.",
    "qw.fb.pairSame": "Pair them up: nothing is left over, so they are the same.",
    "qw.fb.someNotNone": "There is one inside: that is some, not none.",
    "qw.fb.someNotAll": "Some are still outside, so it is not all.",
    "qw.fb.allEvery": "All means every one. None are outside.",
    "qw.fb.noneEmpty": "None means an empty basket.",
    "nameGroup.fb.showRule": "Look at what these have in common: they go together.",
    "nameGroup.fb.sameColourNotKind": "They are the same colour, but look at what they ARE.",
    "nameGroup.fb.sameKindNotColour": "Same kind, but look at the colour.",
    "solids.name.fb.coneVsCylinder": "A cone has a point on top. A cylinder has two flat circles.",
    "solids.name.fb.cubeVsSphere": "A sphere rolls like a ball. A cube has flat faces.",
    "solids.name.fb.tryAgain": "Try again. Listen to the name and look closely.",
    "oddOneOut.fb.wrongSameGroup": "These are all alike. Find the one that is different.",
    "oddOneOut.fb.wrongIrrelevantAttr": "Look at the shape, not which way it is turned.",
    "math.geo.nameShape.fb.tryAgain": "Not that one. Look at the sides and corners.",
    "math.geo.nameShape.fb.tiltedSquare": "Still a square: 4 equal sides. Turn it and see.",
    "math.geo.nameShape.fb.tiltedTriangle": "A triangle can point any way. It has 3 corners.",
    "math.geo.nameShape.fb.rectangle": "Trace the outline: a rectangle has two longer sides.",
    "math.geo.nameShape.fb.oval": "An oval is stretched. A circle is round all over.",
    "math.p.solidmatch.hint.cubeVsSquare": "A square is flat. A cube has 6 faces you can hold.",
    "math.p.solidmatch.hint.cylinderVsRect": "A cylinder is round and flat on both ends. It can roll or stand.",
    "math.p.solidmatch.hint.coneVsTriangle": "A cone has a point and a round flat bottom. A triangle is flat.",
    "math.p.solidmatch.hint.sphereRolls": "A sphere is round all over. It rolls any way.",
    "measure.what.hint.longVsTall": "Tall goes up, long goes across.",
    "measure.what.hint.heavyVsBig": "A big thing can still be light. Feel it on the balance.",
    "measure.what.hint.capacityVsWeight": "Capacity is how much fits inside. Fill a cup.",
    "measure.what.hint.tryAgain": "Try again. Look at the thing and ask what we want to know.",
    "factsFive.feedback.ignoredSecond": "Look at the second group too. Count them all.",
    "factsFive.feedback.offByOne": "Close! Touch each one and count again.",
    "factsFive.feedback.mixedOp": "Check: do they join or go away?",
    "factsFive.feedback.reveal": "Look again at the groups, then count.",
    "activity.teen-numbers.hint.forgot-ten": "The full frame is ten. Count the extra ones too.",
    "activity.teen-numbers.hint.only-extras": "That is only the extras. Add the full ten frame.",
    "activity.teen-numbers.hint.recount": "Count the extra ones again, touching each.",
    "activity.teen-numbers.hint.whole-not-extras": "That is all of them. How many are outside the full frame?",
    "ea.fb.lineUp": "Line them up one to one. Looking bigger is not a reason.",
    "ea.fb.matchNotCount": "Matching shows one each. Draw a line from each child to a cup.",
    "ea.fb.showClue": "Look at the clue again. What did we do to find out?",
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
    "practiceSession.stillHerePrompt": "Are you still here?",
    "practiceSession.stillHereButton": "I'm here!",
    "practiceSession.progressLabel": ({ current, total }) => `Question ${current} of ${total}`,
    "practiceSession.gradeIndicator": ({ grade }) => (grade === "P" ? "P" : `Grade ${grade}`),
    "practiceSession.secondsRemainingAriaLabel": ({ seconds }) => `${seconds} seconds remaining`,
    "practiceSession.timeoutFeedback": ({ correctAnswer }) =>
      `Time's up! The answer was ${correctAnswer}.`,
    "practiceSession.incorrectFeedback": ({ correctAnswer }) =>
      `Not quite — the answer was ${correctAnswer}.`,

    "birthYearInput.unsetPrompt": "Enter your child's year of birth to see their progression chart:",
    "birthYearInput.currentGradeLabel": "Current grade:",
    "birthYearInput.legacyPrompt": "Enter your child's year of birth to keep their grade up to date.",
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
    "nav.levelSwitcher.label": "Level",
    "nav.levelSwitcher.easier": "Easier level",
    "nav.levelSwitcher.harder": "Harder level",
    "nav.levelSwitcher.noEasier": "This topic has no easier level.",
    "nav.levelSwitcher.noHarder": "This topic has no harder level.",
    "nav.levelSwitcher.noTopicEasier": "This topic isn't practised at the easier level.",
    "nav.levelSwitcher.noTopicHarder": "This topic isn't practised at the harder level.",
    "nav.topicSwitcher.label": "Topics",
    "nav.topicSwitcher.previous": "Previous topic",
    "nav.topicSwitcher.next": "Next topic",
    "endScreen.nextActivity": "Next activity",
    "endScreen.nextSkill": "Next skill",
    "endScreen.harderLevel": "Harder level",
    "endScreen.anotherTopic": "Another topic",
    "endScreen.playAgain": "Play again",
    "endScreen.backToList": "Back to list",
    "subjectPage.siblingSkillsHeading": "Other skills in this topic",
    "subjectPage.allActivities": "All activities",
    "nav.breadcrumbAriaLabel": "Breadcrumb",
    "subjectPage.noResults": "No matches — try a different search or filter.",
    "subjectPage.topicSkillCount": ({ count }) => `${count} ${count === 1 ? "skill" : "skills"}`,
    "progressStats.passed": ({ count }) => `${count} passed`,
    "progressStats.notYet": ({ count }) => `${count} to do`,

    "adCard.label": "Advertisement",
    "adCard.devPlaceholder": "Ad preview (square, 200×200) — shown here instead of a live ad while running locally",
    "site.footer.privacy": "Privacy",
    "site.footer.about": "About",
    "site.footer.contact": "Contact",
    "site.footer.facebook": "Facebook",
    "site.footer.terms": "Terms",
    "site.footer.consentSettings": "Privacy choices",
    "houseBanner.text": "Enjoying learnCoreSkills? Help us keep it free and ad-light.",
    "houseBanner.dismiss": "Dismiss",
    "houseBanner.donate": "Support the project",
    "site.otherLanguageNotice": "This article is written in French.",
    "site.otherLanguageNotice.link": "Read it in French",
    "blog.section.articles": "Articles",
    "blog.section.news": "Project news",
    "blog.authorLine": "By the learnCoreSkills team",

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

    "subjectPage.backTo": ({ parent }) => `Back to ${parent}`,
    "nav.announcePage": ({ title }) => `Now on ${title}`,
    "endScreen.starsSummary": ({ earned, total }) => `${earned} out of ${total} stars`,
    "syllabusView.previousGrade": "Previous grade",
    "syllabusView.nextGrade": "Next grade",
    "syllabusView.emptyState": "No competencies defined for this grade yet.",
    "syllabusView.comingSoon": "Coming soon",
    "syllabusView.random": "Random",
    "syllabusView.passedTotal": ({ passed, total }) => `${passed} of ${total} passed`,
    "syllabusView.scoreFraction": ({ correct, total }) => `${correct}/${total}`,
    "syllabusView.scorePercent": ({ percent }) => `${percent}%`,
    "syllabusView.scoreInfoAriaLabel": ({ label }) => `How the score for "${label}" is calculated`,
    "syllabusView.scoreInfoTitle": "How this score is calculated",
    "syllabusView.scoreInfoIntro": "Progress is the average of the activities below, each counted by its weight. An activity not started yet counts as 0%.",
    "syllabusView.scoreInfoRow": ({ label, weight, score }) => `${label}: weight ${weight}, ${score}`,
    "syllabusView.scoreInfoNotStarted": "not started",
    "syllabusView.openPageAriaLabel": ({ label }) => `Open the "${label}" page`,

    "topicMasteryTags.notEnoughAttempts": "Not enough attempts yet",

    "appNav.ariaLabel": "App navigation",
    "appNav.addOrChooseChild": "Who's learning?",
    "appNav.toggleMenu": "Toggle menu",
    "appNav.logoAriaLabel": "Learn Core Skills — go to Home",
    "appNav.brandName": "Learn Core Skills",
    "appNav.languageAriaLabel": ({ languageLabel }) => `Language: ${languageLabel}`,
    "scene.aria.slotNumber": ({ n }) => `Place ${n}`,
    "scene.pick.groupAria": ({ n }) => (n === 0 ? "empty" : n === 1 ? "1 object" : `${n} objects`),
    "scene.build-set.itemAria": ({ zone }) => `Item, in ${zone}`,
    "scene.build-set.zoneAria": ({ name, count }) => `${name}: ${count}`,
    "scene.build-set.count": ({ n }) => `${n}`,
    "numberHunt.feedback.lookalike": ({ picked, target }) => `That is ${picked}. Look for the ${target}.`,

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
    "importChildButton.errorStorageFailed":
      "The import couldn't be saved on this device, so nothing was added. Please try again.",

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
    "progressReport.expandAll": "Expand all",
    "progressReport.collapseAll": "Collapse all",
    "progressReport.notPlayed": "not played yet",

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
    "scene.build-set.zone.pile": "Tas",
    "scene.build-set.zone.plate": "Assiette",
    "scene.build-set.zone.tray": "Plateau",
    "scene.build-set.zone.bin": "Bac",
    "scene.build-set.zone.basket": "Panier",
    "scene.build-set.zone.hand": "Main",
    "scene.build-set.zone.person": "Ami",
    "scene.build-set.tooFew": "Pas assez encore. Il en faut plus !",
    "scene.build-set.tooMany": "C’est trop. Remets-en un !",
    "scene.build-set.offByOne": "Presque ! Compte encore, un par un.",
    "scene.build-set.onlyOne": "Tu n’as déplacé qu’un groupe. Mets-les tous ensemble !",
    "scene.build-set.wrong": "Pas tout à fait. Regarde bien les deux groupes.",
    "scene.build-set.zone.groupA": "Premier groupe",
    "scene.build-set.zone.groupB": "Deuxième groupe",
    "scene.build-set.zone.together": "Ensemble",
    "scene.build-set.zone.away": "Parti",
    "scene.build-set.zone.leftHand": "Main gauche",
    "scene.build-set.zone.rightHand": "Main droite",
    "scene.build-set.zone.friend1": "Ami 1",
    "scene.build-set.zone.friend2": "Ami 2",
    "scene.build-set.zone.friend3": "Ami 3",
    "scene.build-set.zone.purse": "Porte-monnaie",
    "scene.build-set.zone.shop": "Magasin",
    "scene.build-set.joinHint": "Il en est venu, donc nous en avons plus. Mets-les ensemble !",
    "scene.build-set.takeHint": "Certains sont partis, donc il y en a moins. Enlève-les !",
    "scene.flaw.removed": "Ce sont ceux qui sont partis. Compte ceux qui sont encore là.",
    "scene.flaw.start": "C’est le nombre du début. Certains sont partis !",
    "scene.flaw.recount": "Enlève-les encore, puis compte ceux qui restent.",
    "scene.build-set.payTooFew": "Le magasin veut plus de pièces. Compte les places vides !",
    "scene.build-set.payTooMany": "Juste assez ! Remets les pièces en trop dans le porte-monnaie.",
    "flashDots.feedback.regroup": "Cherche de petits groupes, comme 2 et 1.",
    "flashDots.feedback.offByOne": "Presque ! Regarde encore, un de plus ou un de moins.",
    "tenFrame.feedback.count": "Regarde encore et compte les jetons un par un : 1, 2, 3.",
    "tenFrame.feedback.n6": "Regarde encore : 5 et 1 de plus, ça fait 6.",
    "tenFrame.feedback.n7": "Regarde encore : 5 et 2 de plus, ça fait 7.",
    "tenFrame.feedback.n8": "Regarde encore : 5 et 3 de plus, ça fait 8.",
    "tenFrame.feedback.n9": "Regarde encore : 5 et 4 de plus, ça fait 9.",
    "tenFrame.feedback.n10": "Regarde encore : 5 et 5 de plus, ça fait 10.",
    "fillTheFrame.feedback.addMissing": "Compte combien d'animaux il faut encore pour atteindre le nombre.",
    "makeTenFriends.feedback.gap": "Compte les places vides. Ce sont les amis qui font 10.",
    "whichFrame.feedback.few": "Ce cadre a trop peu de jetons. Recompte un par un.",
    "whichFrame.feedback.many": "Ce cadre a trop de jetons. Recompte un par un.",
    "hideCounters.feedback.seen": "Ça, c'est ce que tu VOIS. Compte ceux qui sont cachés.",
    "hideCounters.feedback.total": "C'est le total. Enlève ceux que tu vois.",
    "hideCounters.feedback.recount": "Presque ! Recompte un par un.",
    "pv1.feedback.total": "Ça, c'est tous les éléments. Compte combien de groupes de dix il y a dedans.",
    "pv1.feedback.groupByTen": "Fais des groupes de 10 : chaque groupe de 10 fait 1 dizaine.",
    "pv1.feedback.leftover": "Ça, ce sont ceux qui restent seuls. Compte les groupes de dix complets.",
    "pv1.feedback.tensNotOnes": "Ça, c'est le nombre de dizaines. Cherche les unités qui restent seules.",
    "pv2.feedback.tensCount": "Ça, ce sont les dizaines. Une dizaine entière comme 30, c'est 3 dizaines et 0 unité.",
    "pv2.feedback.wholeNumber": "Ça, c'est le nombre entier. Compte combien de dizaines il y a dedans : 60, c'est 6 dizaines.",
    "pv2.feedback.countHops": "Compte chaque saut de dix : un saut fait 10, deux sauts font 20.",
    "pv2.feedback.notWholeTen": "Une dizaine entière a 0 unité : 10, 20, 30, 40 ...",
    "pv3.feedback.swapped": "Attention à l'ordre : le chiffre des dizaines vient en premier, puis celui des unités.",
    "pv3.feedback.tensOnly": "Ça, ce sont seulement les dizaines. Ajoute aussi les cubes seuls.",
    "pv3.feedback.onesOnly": "Ça, ce sont seulement les unités. Regarde aussi les barres de dix.",
    "pv3.feedback.countAll": "Là, chaque bloc compte pour 1. Une barre de dix vaut 10, un cube vaut 1.",
    "pv3.feedback.oneTen": "Un nombre de 11 à 19 a 1 dizaine. Maintenant compte les cubes seuls.",
    "pv6.feedback.digitValue": "La place du chiffre compte. Dans 47, le 4 est à la place des dizaines : il vaut 40.",
    "pv6.feedback.onesValue": "Un chiffre à la place des unités vaut seulement ce nombre d'unités. Dans 47, le 7 vaut 7.",
    "pv6.feedback.orderMatters": "L'ordre compte : 47 et 74 sont des nombres différents.",
    "pv6.feedback.tensFirst": "Regarde d'abord les dizaines. Plus de dizaines, c'est un plus grand nombre.",
    "g2pv1.feedback.countAll": "Là, chaque bloc compte pour 1. Une plaque de cent vaut 100, une barre de dix vaut 10 et un cube vaut 1.",
    "g2pv1.feedback.swapped": "Attention à l'ordre : les centaines d'abord, puis les dizaines, puis les unités.",
    "g2pv1.feedback.missingPlace": "Il manque une place. Regarde les centaines, les dizaines et les unités.",
    "g2pv1.feedback.tenTens": "Dix dizaines font une centaine. Échange-les, puis recompte.",
    "g2pv1.feedback.hundredsOnly": "Ça, ce sont seulement les centaines. Regarde aussi les autres blocs.",
    "g2pv2.feedback.digitItself": "Ça, c'est le chiffre lui-même. Sa valeur dépend de sa place.",
    "g2pv2.feedback.wrongPlace": "Vérifie la place de ce chiffre : centaines, dizaines ou unités ?",
    "g2pv2.feedback.otherDigit": "Ça, c'est la valeur d'un autre chiffre. Trouve le chiffre demandé.",
    "g2pv2.feedback.compare": "Trouve d'abord la valeur de chaque chiffre, puis compare.",
    "g2pv2.feedback.order": "Le chiffre qui vaut le plus se place aux centaines.",
    "g2pv3.feedback.dropZero": "Il manque un zéro. La place vide a besoin d'un 0 : 305, pas 35.",
    "g2pv3.feedback.movedZero": "Le zéro n'est pas à la bonne place. Regarde quelle place est vide.",
    "g2pv3.feedback.zeroWorth": "Un zéro ne vaut rien, mais il garde sa place. Regarde où il se trouve.",
    "g2pv3.feedback.compare": "Compare d'abord les centaines, puis les dizaines : la place du zéro vaut moins.",
    "g2pv4.feedback.noTrade": "Tu as échangé une dizaine, donc les unités augmentent. Ajoute les 10 unités de la dizaine.",
    "g2pv4.feedback.tradedOnly": "Ce sont seulement les nouvelles unités. Compte aussi celles qui étaient déjà là.",
    "g2pv4.feedback.swappedParts": "C'est l'autre partie. Vérifie si le trou est pour les dizaines ou les unités.",
    "g2pv4.feedback.wholeNumber": "C'est le nombre entier. Le trou n'est qu'une partie du nombre.",
    "g2pv4.feedback.waysCount": "Compte tous les choix, de 0 dizaine jusqu'à toutes les dizaines.",
    "g2pv6.feedback.wrongAmount": "Cela avance de 1. Dix de plus ou de moins change le chiffre des dizaines.",
    "g2pv6.feedback.wrongDirection": "Vérifie le sens. Plus, on monte ; moins, on descend.",
    "g2pv6.feedback.noBridge": "Les dizaines sont épuisées. Passer 9 dizaines (ou descendre sous 0) change aussi les centaines.",
    "g2pv6.feedback.hundredsMoved": "C'est 100 de différence. Dix est bien plus petit : un seul pas de dizaine.",
    "g2pv6.feedback.chainMiss": "Fais chaque étape dans l'ordre, même celles qui vont dans l'autre sens.",
    "g2pv7.feedback.tensMoved": "Cela change les dizaines d'un. Ajouter ou retirer 100 change le chiffre des centaines.",
    "g2pv7.feedback.onesMoved": "Cela avance de 1. Cent, c'est un pas entier de centaines.",
    "g2pv7.feedback.wrongDirection": "Vérifie le sens. Plus, on monte ; moins, on descend.",
    "g2pv7.feedback.lostDigit": "Les dizaines et les unités ne bougent pas. Seul le chiffre des centaines change : garde les autres chiffres.",
    "g2pv7.feedback.chainMiss": "Fais chaque étape dans l'ordre, même celles qui vont dans l'autre sens.",
    "sameOrNot.feedback.leftover": "Associe-les un par un. Il en reste un !",
    "sameOrNot.feedback.spread": "Écartés ou serrés, c’est le même nombre.",
    "sameOrNot.feedback.kindDoesNotMatter": "Les images peuvent changer. Seul le nombre compte.",
    "activity.preschool-bigger-number.feedback.reveal.moreDots": "Le plus grand nombre a plus de points.",
    "activity.preschool-bigger-number.feedback.reveal.fewerDots": "Le plus petit nombre a moins de points.",
    "activity.preschool-bigger-number.feedback.zeroVsOne": "Zéro, c’est une grille vide. Un a un point.",
    "activity.preschool-bigger-number.feedback.oneMore": "Côte à côte : un de plus, c’est plus grand.",
    "compareNum.feedback.moreBy": "Regarde les grilles. L’une en a plus.",
    "compareNum.feedback.matchUp": "Associe les points un par un. Tu vois celui en plus ?",
    "compareNum.feedback.zero": "Zéro est vide. Un a un point.",
    "numeralTwins.feedback.same": "C’est le même nombre.",
    "numeralTwins.feedback.diff": "Ce sont des nombres différents.",
    "numeralTwins.hint.6-9": "Le 6 a sa boucle en bas, le 9 en haut.",
    "numeralTwins.hint.2-5": "Le 2 a le pied plat, le 5 a un crochet.",
    "numeralTwins.hint.3-8": "Le 3 est ouvert à gauche, le 8 est fermé.",
    "numeralTwins.hint.1-7": "Le 7 a un toit, le 1 est un bâton.",
    "numeralTwins.hint.0-6": "Le 0 est une boucle fermée, le 6 a une queue.",
    "activity.show-the-number.hint.recount": "Compte encore, en touchant chacun.",
    "activity.show-the-number.hint.longer-not-more": "Une rangée plus longue n’en a pas toujours plus.",
    "activity.show-the-number.hint.tens-first": "Regarde le premier chiffre : combien de dizaines ?",
    "numberHunt.feedback.generic": "Pas celui-là. Regarde bien les formes.",
    "ordinals.feedback.countFromFlag": "Commence au drapeau et compte : 1er, 2e, 3e.",
    "ordinals.feedback.neighbour": "Presque ! Recompte depuis le drapeau, un par un.",
    "ordinals.feedback.fromEnd": "Commence au drapeau. Le côté du drapeau est le 1er.",
    "ordinals.feedback.ends": "Le premier est près du drapeau. Le dernier est tout au bout.",
    "ordinals.feedback.countAll": "Compte tous ceux de la file. Le dernier nombre dit combien.",
    "ordinals.feedback.countFlag": "Le drapeau n’est pas dans la file. Compte seulement ceux de la file.",
    "stillTheSame.feedback.longerNotMore": "Plus long, ce n’est pas plus. Écarter garde le même nombre.",
    "stillTheSame.feedback.pairedSame": "Associe-les un par un. Il n’en reste aucun : pareil !",
    "stillTheSame.feedback.leftover": "Associe-les. Il en reste un, donc pas pareil.",
    "stillTheSame.feedback.addedHidden": "Un a été ajouté ou enlevé sous le tissu. Associe-les !",
    "stillTheSame.feedback.kindDoesNotMatter": "Les images peuvent changer. Seul le nombre compte.",
    "whichRowHasMore.feedback.longerTrap": "Plus long, ce n’est pas plus. Associons-les.",
    "whichRowHasMore.feedback.spreadSame": "Écarter n’en ajoute pas. Associe-les : pareil !",
    "whichRowHasMore.feedback.leftover": "Associe-les. Tu vois celui qui reste ?",
    "pickRightWay.feedback.sixNine": "Le 6 a son ventre en bas. Le 9 l’a en haut.",
    "pickRightWay.feedback.digitOrder": "Dis d’abord les dizaines. Le premier chiffre vient en premier.",
    "pickRightWay.feedback.lookalike": "Presque, mais regarde sa forme. Essaie encore.",
    "isZero.feedback.oneNotZero": "Un, c’est une chose. Zéro, c’est aucune.",
    "isZero.feedback.emptyMeansZero": "Zéro veut dire rien dedans. Cherche le vide.",
    "isZero.feedback.zeroFirst": "Zéro vient en premier, avant 1.",
    "qw.fb.lineUp": "Alignons-les un par un : celui qui a des restes en a plus.",
    "qw.fb.leftover": "Regarde les restes quand on les met par deux.",
    "qw.fb.pairSame": "Mets-les par deux : il n’y a pas de reste, c’est pareil.",
    "qw.fb.someNotNone": "Il y en a un dedans : c’est quelques-uns, pas aucun.",
    "qw.fb.someNotAll": "Il en reste dehors : ce n’est pas tous.",
    "qw.fb.allEvery": "Tous, c’est chacun d’eux. Aucun n’est dehors.",
    "qw.fb.noneEmpty": "Aucun, c’est un panier vide.",
    "nameGroup.fb.showRule": "Regarde ce que ces objets ont en commun : ils vont ensemble.",
    "nameGroup.fb.sameColourNotKind": "Ils ont la même couleur, mais regarde ce qu’ils SONT.",
    "nameGroup.fb.sameKindNotColour": "C’est le même genre, mais regarde la couleur.",
    "solids.name.fb.coneVsCylinder": "Un cône a une pointe. Un cylindre a deux ronds plats.",
    "solids.name.fb.cubeVsSphere": "Une sphère roule comme une balle. Un cube a des faces plates.",
    "solids.name.fb.tryAgain": "Essaie encore. Écoute le nom et regarde bien.",
    "oddOneOut.fb.wrongSameGroup": "Ceux-là sont tous pareils. Cherche celui qui est différent.",
    "oddOneOut.fb.wrongIrrelevantAttr": "Regarde la forme, pas le sens dans lequel elle est tournée.",
    "math.geo.nameShape.fb.tryAgain": "Pas celui-là. Regarde les côtés et les coins.",
    "math.geo.nameShape.fb.tiltedSquare": "C’est toujours un carré : 4 côtés égaux. Tourne-le et regarde.",
    "math.geo.nameShape.fb.tiltedTriangle": "Un triangle peut pointer partout. Il a 3 coins.",
    "math.geo.nameShape.fb.rectangle": "Suis le contour : un rectangle a deux côtés plus longs.",
    "math.geo.nameShape.fb.oval": "Un ovale est étiré. Un cercle est rond partout.",
    "math.p.solidmatch.hint.cubeVsSquare": "Un carré est plat. Un cube a 6 faces qu'on peut tenir.",
    "math.p.solidmatch.hint.cylinderVsRect": "Un cylindre est rond et plat aux deux bouts. Il roule ou se tient debout.",
    "math.p.solidmatch.hint.coneVsTriangle": "Un cône a une pointe et un fond rond et plat. Un triangle est plat.",
    "math.p.solidmatch.hint.sphereRolls": "Une sphère est ronde partout. Elle roule dans tous les sens.",
    "measure.what.hint.longVsTall": "Grand va vers le haut, long va en travers.",
    "measure.what.hint.heavyVsBig": "Une grande chose peut être légère. Essaie sur la balance.",
    "measure.what.hint.capacityVsWeight": "La contenance, c'est ce qui rentre dedans. Remplis un verre.",
    "measure.what.hint.tryAgain": "Essaie encore. Regarde la chose et demande-toi ce qu'on veut savoir.",
    "factsFive.feedback.ignoredSecond": "Regarde aussi le deuxième groupe. Compte tout.",
    "factsFive.feedback.offByOne": "Presque ! Touche chacun et recompte.",
    "factsFive.feedback.mixedOp": "Vérifie : est-ce qu'ils s'ajoutent ou s'en vont ?",
    "factsFive.feedback.reveal": "Regarde encore les groupes, puis compte.",
    "activity.teen-numbers.hint.forgot-ten": "Le cadre plein, c'est dix. Compte aussi les jetons en plus.",
    "activity.teen-numbers.hint.only-extras": "Ce sont seulement les jetons en plus. Ajoute le cadre plein.",
    "activity.teen-numbers.hint.recount": "Recompte les jetons en plus, en touchant chacun.",
    "activity.teen-numbers.hint.whole-not-extras": "C'est le total. Combien y en a-t-il en dehors du cadre plein ?",
    "ea.fb.lineUp": "Aligne-les un par un. « Ça a l'air plus grand » n'est pas une raison.",
    "ea.fb.matchNotCount": "Associer, c'est un pour chacun. Trace un trait de chaque enfant à un verre.",
    "ea.fb.showClue": "Regarde encore l'indice. Qu'a-t-on fait pour le savoir ?",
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
    "practiceSession.stillHerePrompt": "Es-tu toujours là ?",
    "practiceSession.stillHereButton": "Je suis là !",
    "practiceSession.progressLabel": ({ current, total }) => `Question ${current} sur ${total}`,
    "practiceSession.gradeIndicator": ({ grade }) =>
      grade === "P" ? "Maternelle" : `Niveau ${grade}`,
    "practiceSession.secondsRemainingAriaLabel": ({ seconds }) => `${seconds} secondes restantes`,
    "practiceSession.timeoutFeedback": ({ correctAnswer }) =>
      `Temps écoulé ! La réponse était ${correctAnswer}.`,
    "practiceSession.incorrectFeedback": ({ correctAnswer }) =>
      `Pas tout à fait — la réponse était ${correctAnswer}.`,

    "birthYearInput.unsetPrompt":
      "Indiquez l'année de naissance de votre enfant pour voir son graphique de progression :",
    "birthYearInput.currentGradeLabel": "Niveau actuel :",
    "birthYearInput.legacyPrompt":
      "Indiquez l'année de naissance de votre enfant pour que son niveau reste à jour.",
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
    "nav.levelSwitcher.label": "Niveau",
    "nav.levelSwitcher.easier": "Niveau plus facile",
    "nav.levelSwitcher.harder": "Niveau plus difficile",
    "nav.levelSwitcher.noEasier": "Ce thème n'a pas de niveau plus facile.",
    "nav.levelSwitcher.noHarder": "Ce thème n'a pas de niveau plus difficile.",
    "nav.levelSwitcher.noTopicEasier": "Ce thème n'est pas travaillé au niveau plus facile.",
    "nav.levelSwitcher.noTopicHarder": "Ce thème n'est pas travaillé au niveau plus difficile.",
    "nav.topicSwitcher.label": "Thèmes",
    "nav.topicSwitcher.previous": "Thème précédent",
    "nav.topicSwitcher.next": "Thème suivant",
    "endScreen.nextActivity": "Activité suivante",
    "endScreen.nextSkill": "Compétence suivante",
    "endScreen.harderLevel": "Niveau plus difficile",
    "endScreen.anotherTopic": "Un autre thème",
    "endScreen.playAgain": "Rejouer",
    "endScreen.backToList": "Retour à la liste",
    "subjectPage.siblingSkillsHeading": "Autres compétences de ce thème",
    "subjectPage.allActivities": "Toutes les activités",
    "nav.breadcrumbAriaLabel": "Fil d'Ariane",
    "subjectPage.noResults": "Aucun résultat — essayez une autre recherche ou un autre filtre.",
    "subjectPage.topicSkillCount": ({ count }) => `${count} ${count === 1 ? "compétence" : "compétences"}`,
    "progressStats.passed": ({ count }) => `${count} ${count === 1 ? "réussie" : "réussies"}`,
    "progressStats.notYet": ({ count }) => `${count} à faire`,

    "adCard.label": "Publicité",
    "adCard.devPlaceholder": "Aperçu de la publicité (carré, 200×200) — affiché ici au lieu d'une vraie publicité en local",
    "site.footer.privacy": "Confidentialité",
    "site.footer.about": "À propos",
    "site.footer.contact": "Contact",
    "site.footer.facebook": "Facebook",
    "site.footer.terms": "Conditions",
    "site.footer.consentSettings": "Choix de confidentialité",
    "houseBanner.text": "Vous aimez learnCoreSkills ? Aidez-nous à le garder gratuit et peu publicitaire.",
    "houseBanner.dismiss": "Fermer",
    "houseBanner.donate": "Soutenir le projet",
    "site.otherLanguageNotice": "Cet article est rédigé en anglais.",
    "site.otherLanguageNotice.link": "Le lire en anglais",
    "blog.section.articles": "Articles",
    "blog.section.news": "Nouvelles du projet",
    "blog.authorLine": "Par l'équipe learnCoreSkills",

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

    "subjectPage.backTo": ({ parent }) => `Retour à ${parent}`,
    "nav.announcePage": ({ title }) => `Vous êtes sur ${title}`,
    "endScreen.starsSummary": ({ earned, total }) => `${earned} étoiles sur ${total}`,
    "syllabusView.previousGrade": "Précédent",
    "syllabusView.nextGrade": "Suivant",
    "syllabusView.emptyState": "Aucune compétence définie pour ce niveau pour le moment.",
    "syllabusView.comingSoon": "Bientôt disponible",
    "syllabusView.random": "Aléatoire",
    "syllabusView.passedTotal": ({ passed, total }) => `${passed} sur ${total} réussies`,
    "syllabusView.scoreFraction": ({ correct, total }) => `${correct}/${total}`,
    "syllabusView.scorePercent": ({ percent }) => `${percent} %`,
    "syllabusView.scoreInfoAriaLabel": ({ label }) => `Comment le score de « ${label} » est calculé`,
    "syllabusView.scoreInfoTitle": "Comment ce score est calculé",
    "syllabusView.scoreInfoIntro": "La progression est la moyenne des activités ci-dessous, chacune comptée selon son poids. Une activité pas encore commencée compte pour 0 %.",
    "syllabusView.scoreInfoRow": ({ label, weight, score }) => `${label} : poids ${weight}, ${score}`,
    "syllabusView.scoreInfoNotStarted": "pas commencée",
    "syllabusView.openPageAriaLabel": ({ label }) => `Ouvrir la page « ${label} »`,

    "topicMasteryTags.notEnoughAttempts": "Pas encore assez d'essais",

    "appNav.ariaLabel": "Navigation de l'application",
    "appNav.addOrChooseChild": "Qui apprend ?",
    "appNav.toggleMenu": "Ouvrir le menu",
    "appNav.logoAriaLabel": "Learn Core Skills — retour à l'accueil",
    "appNav.brandName": "Learn Core Skills",
    "appNav.languageAriaLabel": ({ languageLabel }) => `Langue : ${languageLabel}`,
    "scene.aria.slotNumber": ({ n }) => `Place ${n}`,
    "scene.pick.groupAria": ({ n }) => (n === 0 ? "vide" : n === 1 ? "1 objet" : `${n} objets`),
    "scene.build-set.itemAria": ({ zone }) => `Objet, dans ${zone}`,
    "scene.build-set.zoneAria": ({ name, count }) => `${name} : ${count}`,
    "scene.build-set.count": ({ n }) => `${n}`,
    "numberHunt.feedback.lookalike": ({ picked, target }) => `C’est le ${picked}. Cherche le ${target}.`,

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
    "importChildButton.errorStorageFailed":
      "L'import n'a pas pu être enregistré sur cet appareil, rien n'a été ajouté. Veuillez réessayer.",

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
    "progressReport.expandAll": "Tout déplier",
    "progressReport.collapseAll": "Tout replier",
    "progressReport.notPlayed": "pas encore joué",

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
