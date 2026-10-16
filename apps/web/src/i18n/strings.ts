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
  "scene.slot-order.cardAria": { name: string };
  "scene.slot-order.slotEmpty": { n: number; name: string };
  "scene.slot-order.slotFilled": { n: number; name: string; card: string };
  "scene.slot-order.placed": { card: string; n: number };
  "scene.slot-order.cleared": { n: number };
  "scene.clock-face.time": { hour: number; minute: number };
  "scene.clock-face.showing": { time: string };
  "scene.clock-face.handAt": { hand: string; value: number };
  "scene.clock-face.targetHour": { n: number };
  "scene.clock-face.targetMinute": { n: number };
  "scene.clock-face.set": { time: string };
  "scene.number-chart.tileAria": { n: number };
  "scene.number-chart.blankEmpty": { row: number; col: number };
  "scene.number-chart.blankFilled": { row: number; col: number; n: number };
  "scene.number-chart.tokenAria": { n: number };
  "scene.number-chart.add": { n: number };
  "scene.number-chart.subtract": { n: number };
  "scene.number-chart.moved": { n: number };
  "scene.number-chart.placed": { n: number };
  "scene.build-set.itemAria": { zone: string };
  "scene.build-set.zoneAria": { name: string; count: number };
  "scene.build-set.count": { n: number };
  "scene.tap.objectAria": { n: number; total: number };
  "scene.tap.said": { n: number };
  "scene.tap.cloth": { n: number };
  "scene.tap.stoneAria": { n: number };
  "scene.tapFill.frameAria": { filled: number; empty: number };
  "scene.tapFill.count": { n: number };
  "scene.shape-board.picked": { n: number };
  "scene.shape-board.count": { n: number };
  "scene.shape-board.partOff": { kind: string; n: number; total: number };
  "scene.shape-board.partOn": { kind: string; n: number; total: number };
  "scene.shape-board.pieceAria": { name: string };
  "scene.shape-board.spot": { n: number };
  "scene.shape-board.binEmpty": { name: string };
  "scene.shape-board.binHolds": { name: string; piece: string };
  "scene.shape-board.chipAria": { piece: string; bin: string };
  "scene.shape-board.placed": { piece: string; bin: string };
  "scene.shape-board.removed": { piece: string };
  "scene.shape-board.demo": { piece: string; result: string };
  "scene.grid-moves.cellAria": { row: number; col: number; what: string };
  "scene.grid-moves.walkerAt": { who: string; row: number; col: number };
  "scene.grid-moves.queue": { n: number };
  "scene.measure-compare.optionAria": { pos: string; name: string };
  "scene.measure-compare.optionPlain": { pos: string };
  "numberHunt.feedback.lookalike": { picked: number; target: number };
}

export type ParamKey = keyof ParamsByKey;

/** Every plain (non-parameterized) `StringKey` — the majority of chrome text. */
export type PlainStringKey =
  | "nav.home"
  | "countPath.skippedObject"
  | "countPath.flaw.skip"
  | "countPath.flaw.repeat"
  | "countPath.flaw.swap"
  | "countPath.flaw.untouched"
  | "countPath.flaw.extra"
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
  | "scene.grid-moves.wrong"
  | "scene.grid-moves.bumpWall"
  | "scene.grid-moves.bumpBlock"
  | "scene.grid-moves.passed"
  | "scene.grid-moves.mirror"
  | "scene.grid-moves.short"
  | "scene.grid-moves.go"
  | "scene.grid-moves.model"
  | "scene.grid-moves.yours"
  | "scene.grid-moves.palette"
  | "scene.grid-moves.pad"
  | "scene.grid-moves.queueLabel"
  | "scene.grid-moves.painted"
  | "scene.grid-moves.empty"
  | "scene.grid-moves.goal"
  | "scene.grid-moves.blocked"
  | "scene.grid-moves.dir.U"
  | "scene.grid-moves.dir.D"
  | "scene.grid-moves.dir.L"
  | "scene.grid-moves.dir.R"
  | "scene.grid-moves.fwd.L"
  | "scene.grid-moves.fwd.R"
  | "scene.measure-compare.first"
  | "scene.measure-compare.second"
  | "scene.measure-compare.same"
  | "scene.measure-compare.pick"
  | "scene.clock-face.label"
  | "scene.clock-face.hourHand"
  | "scene.clock-face.minuteHand"
  | "scene.clock-face.wrong"
  | "scene.number-chart.label"
  | "scene.number-chart.wrong"
  | "scene.measure-compare.reveal.align"
  | "scene.measure-compare.reveal.pour"
  | "scene.measure-compare.reveal.tip"
  | "scene.measure-compare.reveal.race"
  | "scene.measure-compare.reveal.apply"
  | "scene.measure-compare.win.more"
  | "scene.measure-compare.win.less"
  | "scene.measure-compare.win.longer"
  | "scene.measure-compare.win.shorter"
  | "scene.measure-compare.win.heavier"
  | "scene.measure-compare.win.lighter"
  | "scene.measure-compare.win.longer-time"
  | "scene.measure-compare.win.same"
  | "scene.measure-compare.flaw.length"
  | "scene.measure-compare.flaw.capacity"
  | "scene.measure-compare.flaw.weight"
  | "scene.measure-compare.flaw.duration"
  | "scene.measure-compare.flaw.tool"
  | "scene.measure-compare.flaw.same"
  | "scene.measure-compare.flaw.notSame"
  | "whereIsBall.hint.flipped"
  | "whereIsBall.hint.touching"
  | "whereIsBall.hint.on"
  | "whereIsBall.hint.under"
  | "whereIsBall.hint.next"
  | "whereIsBall.hint.in"
  | "whereIsBall.hint.between"
  | "whereIsBall.hint.above"
  | "whereIsBall.hint.below"
  | "whereIsBall.hint.otherThing"
  | "robotSays.hint.mirror"
  | "robotSays.hint.tooFar"
  | "robotSays.hint.tooShort"
  | "robotSays.hint.axis"
  | "tiltedShapes.bin.rect"
  | "tiltedShapes.bin.hexagon"
  | "tiltedShapes.bin.other"
  | "tiltedShapes.hint.rectStill"
  | "tiltedShapes.hint.hexStill"
  | "tiltedShapes.hint.notRect"
  | "tiltedShapes.hint.notHex"
  | "tiltedShapes.hint.turn"
  | "sideTapper.hint.missed"
  | "sideTapper.hint.count"
  | "shadowGuess.bin.flat"
  | "shadowGuess.bin.solid"
  | "shadowGuess.obj.coin"
  | "shadowGuess.obj.paper"
  | "shadowGuess.obj.plate"
  | "shadowGuess.obj.leaf"
  | "shadowGuess.obj.ball"
  | "shadowGuess.obj.box"
  | "shadowGuess.obj.dice"
  | "shadowGuess.obj.cone"
  | "shadowGuess.hint.flat"
  | "shadowGuess.hint.solid"
  | "hideTheTeddy.hint.next"
  | "hideTheTeddy.hint.above"
  | "hideTheTeddy.hint.below"
  | "hideTheTeddy.hint.behind"
  | "hideTheTeddy.hint.front"
  | "hideTheTeddy.hint.between"
  | "hideTheTeddy.hint.try"
  | "behindOrInFront.slot.behind"
  | "behindOrInFront.slot.front"
  | "behindOrInFront.hint.flipped"
  | "behindOrInFront.hint.between"
  | "copyMyLayout.hint.differs"
  | "tellTheRobot.hint.stuck"
  | "tellTheRobot.hint.short"
  | "tellTheRobot.hint.far"
  | "tellTheRobot.hint.way"
  | "tellTheRobot.hint.try"
  | "treasureMapRoute.hint.gap"
  | "treasureMapRoute.hint.past"
  | "treasureMapRoute.hint.turn"
  | "treasureMapRoute.hint.try"
  | "guessMyRule.hint.colour"
  | "guessMyRule.hint.shape"
  | "guessMyRule.hint.look"
  | "realObjectGraph.hint.pile"
  | "realObjectGraph.hint.mix"
  | "showMeHow.zone.counted"
  | "showMeHow.zone.matched"
  | "showMeHow.zone.saw"
  | "showMeHow.zone.sawA"
  | "showMeHow.zone.sawB"
  | "showMeHow.hint.matchNeedsTwo"
  | "showMeHow.hint.sawTooMany"
  | "showMeHow.hint.missOne"
  | "showMeHow.hint.compareCount"
  | "showMeHow.hint.sawOne"
  | "showMeHow.hint.mixed"
  | "partyTable.hint.guestWaits"
  | "robotGrid.hint.turn"
  | "copyBuild.hint.look"
  | "copyBuild.hint.missing"
  | "copyBuild.hint.extra"
  | "copyBuild.hint.firstWrong"
  | "routes.hint.offByOne"
  | "routes.hint.overshoot"
  | "routes.hint.back"
  | "routes.hint.leftRight"
  | "routes.hint.short"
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
  | "scene.build-set.zone.eaten"
  | "scene.build-set.zone.leftHand"
  | "scene.build-set.zone.rightHand"
  | "scene.build-set.zone.friend1"
  | "scene.build-set.zone.friend2"
  | "scene.build-set.zone.friend3"
  | "scene.build-set.zone.purse"
  | "scene.build-set.zone.shop"
  | "scene.build-set.zone.stacks"
  | "scene.build-set.zone.rolls"
  | "scene.build-set.zone.both"
  | "scene.build-set.zone.heavy"
  | "scene.build-set.zone.medium"
  | "scene.build-set.zone.light"
  | "scene.build-set.zone.before"
  | "scene.build-set.zone.now"
  | "scene.build-set.zone.after"
  | "scene.build-set.joinHint"
  | "scene.build-set.takeHint"
  | "scene.build-set.payTooFew"
  | "scene.build-set.payTooMany"
  | "scene.build-set.doubleBoth"
  | "scene.build-set.oneMoreWay"
  | "scene.build-set.pairLonely"
  | "scene.build-set.pairAllPaired"
  | "scene.build-set.pairExtra"
  | "scene.build-set.noneYet"
  | "scene.build-set.sortLeft"
  | "scene.build-set.sortMix"
  | "scene.build-set.zone.pairs"
  // 051 F2 slot-order
  | "scene.slot-order.reversed"
  | "scene.slot-order.swapped"
  | "scene.slot-order.wrong"
  | "pour-and-see.tallNotMore"
  | "pour-and-see.pourSee"
  | "tool-match.tool.ruler"
  | "tool-match.tool.scale"
  | "tool-match.tool.cup"
  | "tool-match.rulerOnly"
  | "tool-match.scaleOnly"
  | "tool-match.cupOnly"
  | "tool-match.obj.snake"
  | "tool-match.obj.pencil"
  | "tool-match.obj.rope"
  | "tool-match.obj.rock"
  | "tool-match.obj.melon"
  | "tool-match.obj.bag"
  | "tool-match.obj.bottle"
  | "tool-match.obj.bucket"
  | "tool-match.obj.teapot"
  | "calendar-corner.notYesterday"
  | "calendar-corner.notToday"
  | "calendar-corner.notYet"
  | "race-the-timer.stillRunning"
  | "week-song.after.mon"
  | "week-song.after.tue"
  | "week-song.after.wed"
  | "week-song.after.thu"
  | "week-song.after.fri"
  | "week-song.after.sat"
  | "week-song.after.sun"
  | "week-song.startMon"
  | "what-can-i-buy.sortAll"
  | "what-can-i-buy.notSold"
  | "what-can-i-buy.stall.fruit"
  | "what-can-i-buy.stall.bakery"
  | "what-can-i-buy.stall.toys"
  | "what-can-i-buy.stall.keep"
  | "coin-match-shop.tillNo"
  | "coin-match-shop.notThisOne"
  | "pair-up-partners.loneDancer"
  | "pair-up-partners.everyonePaired"
  | "pair-up-partners.twoEach"
  | "pair-up-partners.zone.pairs"
  | "left-over-sock.pulse"
  | "left-over-sock.leaves.2"
  | "left-over-sock.leaves.3"
  | "left-over-sock.leaves.4"
  | "left-over-sock.leaves.5"
  | "left-over-sock.leaves.6"
  | "left-over-sock.leaves.7"
  | "left-over-sock.leaves.8"
  | "left-over-sock.leaves.9"
  | "left-over-sock.leaves.10"
  | "left-over-sock.zone.pairs"
  | "left-over-sock.zone.left"
  | "even-odd-sort.zone.pairsUp"
  | "even-odd-sort.zone.oneLeft"
  | "even-odd-sort.sortAll"
  | "even-odd-sort.dotsPair"
  | "even-odd-sort.loneDot"
  | "slotOrder.day.mon"
  | "slotOrder.day.tue"
  | "slotOrder.day.wed"
  | "slotOrder.day.thu"
  | "slotOrder.day.fri"
  | "slotOrder.day.sat"
  | "slotOrder.day.sun"
  | "slotOrder.word.yesterday"
  | "slotOrder.word.today"
  | "slotOrder.word.tomorrow"
  | "slotOrder.days.weekend"
  | "slotOrder.days.wrap"
  | "slotOrder.days.order"
  | "slotOrder.days.reversed"
  | "slotOrder.days.tomorrowHint"
  | "slotOrder.days.yesterdayHint"
  | "slotOrder.days.countOne"
  | "slotOrder.ytt.hintBefore"
  | "slotOrder.ytt.hintNow"
  | "slotOrder.ytt.hintAfter"
  | "slotOrder.event.birthday"
  | "slotOrder.event.football"
  | "slotOrder.event.swimming"
  | "slotOrder.event.art"
  | "slotOrder.event.music"
  | "slotOrder.event.beach"
  | "slotOrder.pattern.neighbour"
  | "slotOrder.pattern.notInPattern"
  | "slotOrder.pattern.readIt"
  | "slotOrder.pattern.unit"
  | "slotOrder.beat.clap"
  | "slotOrder.beat.stomp"
  | "slotOrder.beat.copy"
  | "fair-cut-or-not.fair"
  | "fair-cut-or-not.uneven"
  | "fair-cut-or-not.hint"
  | "half-or-not.halves"
  | "half-or-not.notHalves"
  | "half-or-not.hint"
  | "fold-the-half.hint"
  | "fold-the-half.line.vertical"
  | "fold-the-half.line.horizontal"
  | "fold-the-half.line.diagonalUp"
  | "fold-the-half.line.diagonalDown"
  | "fold-the-half.line.offCentre"
  | "fold-halves-quarters.unequal"
  | "fold-halves-quarters.same"
  | "pizza-quarters.unequal"
  | "pizza-quarters.same"
  | "half-the-set.more"
  | "half-of-my-toys.more"
  | "fix-the-pattern.hint"
  | "fix-the-pattern.wrongTile"
  | "abc-parade.hint"
  | "abb-clap-stomp.hint"
  | "pattern-maker.hint"
  | "pattern-gallery.hint"
  | "sound-to-colour.hint"
  | "sound-to-colour.red"
  | "sound-to-colour.blue"
  | "sound-to-colour.green"
  | "sound-to-colour.drum"
  | "count-on-hop-chart.startCounted"
  | "count-on-hop-chart.tooFar"
  | "count-on-hop-chart.hopsOnly"
  | "count-on-hop-chart.stayed"
  | "count-back-rocket.startCounted"
  | "count-back-rocket.tooFar"
  | "count-back-rocket.goesUp"
  | "count-back-rocket.stepsOnly"
  | "backwards-stairs.oneLess"
  | "backwards-stairs.onStairs"
  | "backwards-stairs.order"
  | "missing-number-chart-patch.across"
  | "missing-number-chart-patch.onChart"
  | "missing-number-chart-patch.order"
  | "skip-count-frog-hops.byOnes"
  | "skip-count-frog-hops.oneMore"
  | "skip-count-frog-hops.oneShort"
  | "five-hand-count.handsOnly"
  | "five-hand-count.missedHand"
  | "five-hand-count.extraHand"
  | "five-hand-count.fingers"
  | "five-hand-count.byOnes"
  | "numeral-match-dash.tensFirst"
  | "numeral-match-dash.reversed"
  | "word-number-snap.teen"
  | "word-number-snap.ty"
  | "word-number-snap.wrong"
  | "count-and-ordinal-race.front"
  | "count-and-ordinal-race.swap"
  | "ordinal-queue-puzzle.recheck"
  | "ordinal-queue-puzzle.fromBack"
  | "ten-more-chart-slide.oneNotTen"
  | "ten-more-chart-slide.wrongWay"
  | "ten-more-chart-slide.diagonal"
  | "ten-more-chart-slide.jumps"
  | "crocodile-mouth-compare.bigger"
  | "crocodile-mouth-compare.same"
  | "crocodile-mouth-compare.tens"
  | "crocodile-mouth-compare.notSame"
  | "number-line-lander.near"
  | "number-line-lander.far"
  | "guess-jar-check.leftover"
  | "guess-jar-check.uneven"
  | "syllabus-g5-rounds-decimals-to-given-places.up"
  | "syllabus-g5-rounds-decimals-to-given-places.stay"
  | "syllabus-g5-rounds-decimals-to-given-places.carry"
  | "syllabus-g5-rounds-decimals-to-given-places.onlyNext"
  | "syllabus-g5-rounds-decimals-to-given-places.far"
  | "count-and-ordinal-race.place.1"
  | "count-and-ordinal-race.word.1"
  | "ordinal-queue-puzzle.place.1"
  | "count-and-ordinal-race.place.2"
  | "count-and-ordinal-race.word.2"
  | "ordinal-queue-puzzle.place.2"
  | "count-and-ordinal-race.place.3"
  | "count-and-ordinal-race.word.3"
  | "ordinal-queue-puzzle.place.3"
  | "count-and-ordinal-race.place.4"
  | "count-and-ordinal-race.word.4"
  | "ordinal-queue-puzzle.place.4"
  | "count-and-ordinal-race.place.5"
  | "count-and-ordinal-race.word.5"
  | "ordinal-queue-puzzle.place.5"
  | "count-and-ordinal-race.place.6"
  | "count-and-ordinal-race.word.6"
  | "ordinal-queue-puzzle.place.6"
  | "count-and-ordinal-race.place.7"
  | "count-and-ordinal-race.word.7"
  | "ordinal-queue-puzzle.place.7"
  | "count-and-ordinal-race.place.8"
  | "count-and-ordinal-race.word.8"
  | "ordinal-queue-puzzle.place.8"
  | "count-and-ordinal-race.place.9"
  | "count-and-ordinal-race.word.9"
  | "ordinal-queue-puzzle.place.9"
  | "count-and-ordinal-race.place.10"
  | "count-and-ordinal-race.word.10"
  | "ordinal-queue-puzzle.place.10"
  | "word-number-snap.word.0"
  | "word-number-snap.word.1"
  | "word-number-snap.word.2"
  | "word-number-snap.word.3"
  | "word-number-snap.word.4"
  | "word-number-snap.word.5"
  | "word-number-snap.word.6"
  | "word-number-snap.word.7"
  | "word-number-snap.word.8"
  | "word-number-snap.word.9"
  | "word-number-snap.word.10"
  | "word-number-snap.word.11"
  | "word-number-snap.word.12"
  | "word-number-snap.word.13"
  | "word-number-snap.word.14"
  | "word-number-snap.word.15"
  | "word-number-snap.word.16"
  | "word-number-snap.word.17"
  | "word-number-snap.word.18"
  | "word-number-snap.word.19"
  | "word-number-snap.word.20"
  | "word-number-snap.word.30"
  | "word-number-snap.word.40"
  | "word-number-snap.word.50"
  | "word-number-snap.word.60"
  | "word-number-snap.word.70"
  | "word-number-snap.word.80"
  | "word-number-snap.word.90"
  | "bundle-the-sticks.notTen"
  | "bundle-the-sticks.moreBundles"
  | "bundle-the-sticks.none"
  | "ten-frame-trade-up.countEmpty"
  | "ten-frame-trade-up.fullFrame"
  | "ten-frame-trade-up.offByOne"
  | "ten-frame-trade-up.notFull"
  | "ten-frame-trade-up.nothing"
  | "tens-hundred-square-jump.byOnes"
  | "tens-hundred-square-jump.jumpsOnly"
  | "tens-hundred-square-jump.oneMore"
  | "tens-hundred-square-jump.oneShort"
  | "tens-hundred-square-jump.wrongWay"
  | "ten-rod-shop.short"
  | "ten-rod-shop.over"
  | "ten-rod-shop.wholeTens"
  | "ten-rod-shop.basket"
  | "ten-rod-shop.spare"
  | "build-it-with-blocks.swapped"
  | "build-it-with-blocks.tensOnly"
  | "build-it-with-blocks.onesOnly"
  | "build-it-with-blocks.recount"
  | "build-it-with-blocks.tradeTen"
  | "build-it-with-blocks.tens"
  | "build-it-with-blocks.ones"
  | "read-the-blocks.reversed"
  | "read-the-blocks.tensOnly"
  | "read-the-blocks.countAll"
  | "read-the-blocks.onesOnly"
  | "place-value-mat-flip.swapped"
  | "place-value-mat-flip.wrong"
  | "place-value-mat-flip.tens"
  | "place-value-mat-flip.ones"
  | "digit-value-detective.tensPlace"
  | "digit-value-detective.onesPlace"
  | "digit-value-detective.tens"
  | "digit-value-detective.ones"
  | "swap-the-digits.unchanged"
  | "swap-the-digits.mixed"
  | "swap-the-digits.tensFirst"
  | "swap-the-digits.same"
  | "swap-the-digits.tens"
  | "swap-the-digits.ones"
  | "swap-the-digits.bigger"
  | "swap-the-digits.smaller"
  | "swap-the-digits.sameNumber"
  | "bond-pairs-memory.needTwo"
  | "bond-pairs-memory.near"
  | "swap-and-check-towers.zoneFirst"
  | "swap-and-check-towers.zoneSecond"
  | "swap-and-check-towers.slotFirst"
  | "swap-and-check-towers.slotSecond"
  | "swap-and-check-towers.slotTotal"
  | "swap-and-check-towers.order"
  | "swap-and-check-towers.bigFirst"
  | "swap-and-check-towers.allCubes"
  | "swap-and-check-towers.unchanged"
  | "swap-and-check-towers.total"
  | "friendly-pairs-trio.pairOnly"
  | "friendly-pairs-trio.find"
  | "friendly-pairs-trio.off"
  | "three-dice-ten-hunt.pairOnly"
  | "three-dice-ten-hunt.firstOnly"
  | "three-dice-ten-hunt.off"
  | "three-kinds-of-minus.zoneGone"
  | "three-kinds-of-minus.notMoved"
  | "three-kinds-of-minus.oneOff"
  | "three-kinds-of-minus.left"
  | "three-kinds-of-minus.add"
  | "three-kinds-of-minus.big"
  | "three-kinds-of-minus.line"
  | "three-kinds-of-minus.shown"
  | "three-kinds-of-minus.total"
  | "difference-towers.zoneTall"
  | "difference-towers.zoneShort"
  | "difference-towers.zoneGap"
  | "difference-towers.notMoved"
  | "difference-towers.oneLeft"
  | "difference-towers.tooMany"
  | "fact-family-houses.roomAddSmall"
  | "fact-family-houses.roomAddBig"
  | "fact-family-houses.roomSubBig"
  | "fact-family-houses.roomSubSmall"
  | "fact-family-houses.wrongRoom"
  | "fact-family-houses.order"
  | "fact-family-houses.stay"
  | "tens-ones-blocks-add.zoneTens"
  | "tens-ones-blocks-add.zoneOnes"
  | "tens-ones-blocks-add.moreToAdd"
  | "tens-ones-blocks-add.tooMany"
  | "tens-ones-blocks-add.tensWithTens"
  | "tens-ones-blocks-add.regroup"
  | "tens-ones-blocks-add.forgot"
  | "tens-then-ones-jump-line.tensOnly"
  | "tens-then-ones-jump-line.onesOnly"
  | "tens-then-ones-jump-line.tensAsOnes"
  | "tens-then-ones-jump-line.wrongWay"
  | "trade-ten-for-ones.zoneBox"
  | "trade-ten-for-ones.notTen"
  | "trade-ten-for-ones.noTrade"
  | "trade-ten-for-ones.regroup"
  | "trade-ten-for-ones.breakTen"
  | "trade-ten-for-ones.flipped"
  | "trade-ten-for-ones.forgot"
  | "sticker-sheet-groups.uneven"
  | "sticker-sheet-groups.undealt"
  | "sticker-sheet-groups.sheet"
  | "array-turner.same"
  | "array-turner.turn"
  | "array-turner.slotFirst"
  | "array-turner.slotSecond"
  | "array-turner.slotTotal"
  | "share-or-group-sort.sharing"
  | "share-or-group-sort.grouping"
  | "share-or-group-sort.hint"
  | "table-track-runner.step"
  | "table-track-runner.oneMore"
  | "table-track-runner.oneShort"
  | "table-track-runner.hopsOnly"
  | "within-ten-flash-race.first"
  | "within-ten-flash-race.take"
  | "within-ten-flash-race.missing"
  | "within-ten-flash-race.off"
  | "count-on-dice-jump.startBig"
  | "count-on-dice-jump.countStart"
  | "count-on-dice-jump.diceOnly"
  | "count-on-dice-jump.off"
  | "make-ten-frames.zoneFrame"
  | "make-ten-frames.fillFirst"
  | "make-ten-frames.notFull"
  | "make-ten-frames.onlyTen"
  | "make-ten-frames.off"
  | "double-mirror-dominoes.bothSides"
  | "double-mirror-dominoes.halfShown"
  | "double-mirror-dominoes.off"
  | "double-mirror-dominoes.wholeShown"
  | "near-double-detective.zoneDouble"
  | "near-double-detective.zoneExtra"
  | "near-double-detective.doubleFirst"
  | "near-double-detective.extraOne"
  | "near-double-detective.onlyDouble"
  | "near-double-detective.biggerDouble"
  | "near-double-detective.off"
  | "think-add-to-subtract.zoneKnown"
  | "think-add-to-subtract.zoneGap"
  | "think-add-to-subtract.notMoved"
  | "think-add-to-subtract.oneLeft"
  | "think-add-to-subtract.stays"
  | "think-add-to-subtract.sentence"
  | "think-add-to-subtract.off"
  | "subtract-through-ten.onesFirst"
  | "subtract-through-ten.extrasOnly"
  | "subtract-through-ten.allAtOnce"
  | "subtract-through-ten.off"
  | "ten-lift-tower.onesStay"
  | "ten-lift-tower.noChange"
  | "ten-lift-tower.wrongWay"
  | "ten-lift-tower.off"
  | "bridge-the-ten-hopscotch.hopTen"
  | "bridge-the-ten-hopscotch.onlyTen"
  | "bridge-the-ten-hopscotch.forgotTen"
  | "bridge-the-ten-hopscotch.off"
  | "back-over-ten-hop.hopBack"
  | "back-over-ten-hop.onlyTen"
  | "back-over-ten-hop.swapped"
  | "back-over-ten-hop.off"
  | "bridge-down-number-line.land"
  | "bridge-down-number-line.order"
  | "bridge-down-number-line.wholeJump"
  | "bridge-down-number-line.landing"
  | "bridge-down-number-line.slotStart"
  | "bridge-down-number-line.slotJump1"
  | "bridge-down-number-line.slotLand1"
  | "bridge-down-number-line.slotJump2"
  | "bridge-down-number-line.slotLand2"
  | "tens-twin-facts.twin"
  | "tens-twin-facts.onesOnly"
  | "tens-twin-facts.stuck"
  | "tens-twin-facts.off"
  | "partition-and-jump.tensFirst"
  | "partition-and-jump.tensOnly"
  | "partition-and-jump.onesOnly"
  | "partition-and-jump.tensAsOnes"
  | "partition-and-jump.wrongWay"
  | "plus-or-minus-story-sort.zoneJoin"
  | "plus-or-minus-story-sort.zoneTake"
  | "plus-or-minus-story-sort.hint"
  | "plus-or-minus-story-sort.join0"
  | "plus-or-minus-story-sort.join1"
  | "plus-or-minus-story-sort.join2"
  | "plus-or-minus-story-sort.join3"
  | "plus-or-minus-story-sort.join4"
  | "plus-or-minus-story-sort.join5"
  | "plus-or-minus-story-sort.join6"
  | "plus-or-minus-story-sort.join7"
  | "plus-or-minus-story-sort.take0"
  | "plus-or-minus-story-sort.take1"
  | "plus-or-minus-story-sort.take2"
  | "plus-or-minus-story-sort.take3"
  | "plus-or-minus-story-sort.take4"
  | "plus-or-minus-story-sort.take5"
  | "plus-or-minus-story-sort.take6"
  | "plus-or-minus-story-sort.take7"
  | "plus-or-minus-story-sort.part0"
  | "plus-or-minus-story-sort.part1"
  | "plus-or-minus-story-sort.part2"
  | "plus-or-minus-story-sort.part3"
  | "plus-or-minus-story-sort.part4"
  | "plus-or-minus-story-sort.part5"
  | "plus-or-minus-story-sort.compare0"
  | "plus-or-minus-story-sort.compare1"
  | "plus-or-minus-story-sort.compare2"
  | "plus-or-minus-story-sort.compare3"
  | "plus-or-minus-story-sort.compare4"
  | "plus-or-minus-story-sort.compare5"
  | "story-type-detective.zoneJoin"
  | "story-type-detective.zoneTake"
  | "story-type-detective.zonePart"
  | "story-type-detective.zoneCompare"
  | "story-type-detective.hint"
  | "story-type-detective.join0"
  | "story-type-detective.join1"
  | "story-type-detective.join2"
  | "story-type-detective.join3"
  | "story-type-detective.join4"
  | "story-type-detective.join5"
  | "story-type-detective.join6"
  | "story-type-detective.join7"
  | "story-type-detective.take0"
  | "story-type-detective.take1"
  | "story-type-detective.take2"
  | "story-type-detective.take3"
  | "story-type-detective.take4"
  | "story-type-detective.take5"
  | "story-type-detective.take6"
  | "story-type-detective.take7"
  | "story-type-detective.part0"
  | "story-type-detective.part1"
  | "story-type-detective.part2"
  | "story-type-detective.part3"
  | "story-type-detective.part4"
  | "story-type-detective.part5"
  | "story-type-detective.compare0"
  | "story-type-detective.compare1"
  | "story-type-detective.compare2"
  | "story-type-detective.compare3"
  | "story-type-detective.compare4"
  | "story-type-detective.compare5"
  | "hidden-number-stories.zoneCup"
  | "hidden-number-stories.zoneKnown"
  | "hidden-number-stories.zonePile"
  | "hidden-number-stories.tooFew"
  | "hidden-number-stories.tooMany"
  | "cube-bar-story.zoneOne"
  | "cube-bar-story.zoneTwo"
  | "cube-bar-story.zonePile"
  | "cube-bar-story.tooFew"
  | "cube-bar-story.tooMany"
  | "story-to-sentence-match.sign"
  | "story-to-sentence-match.order"
  | "story-to-sentence-match.total"
  | "story-to-sentence-match.hidden"
  | "tell-how-you-know.start"
  | "tell-how-you-know.order"
  | "tell-how-you-know.spare"
  | "explain-it-to-the-puppet.count"
  | "explain-it-to-the-puppet.puppet"
  | "explain-it-to-the-puppet.sign"
  | "spot-the-wrong-answer.countBack"
  | "spot-the-wrong-answer.swap"
  | "spot-the-wrong-answer.draw"
  | "spot-the-wrong-answer.puppet"
  | "mystery-rule-sort.groupA"
  | "mystery-rule-sort.groupB"
  | "mystery-rule-sort.other"
  | "mystery-rule-sort.common"
  | "carroll-table-fill.redCircle"
  | "carroll-table-fill.blueCircle"
  | "carroll-table-fill.redSquare"
  | "carroll-table-fill.blueSquare"
  | "carroll-table-fill.none"
  | "carroll-table-fill.animalFly"
  | "carroll-table-fill.animalWalk"
  | "carroll-table-fill.thingFly"
  | "carroll-table-fill.thingGround"
  | "carroll-table-fill.row"
  | "venn-hoops-sort.both"
  | "venn-hoops-sort.outside"
  | "venn-hoops-sort.hoopA"
  | "venn-hoops-sort.hoopB"
  | "venn-hoops-sort.s1a"
  | "venn-hoops-sort.s1b"
  | "venn-hoops-sort.s2a"
  | "venn-hoops-sort.s2b"
  | "venn-hoops-sort.s3a"
  | "venn-hoops-sort.s3b"
  | "venn-hoops-sort.s4a"
  | "venn-hoops-sort.s4b"
  | "venn-hoops-sort.animals"
  | "venn-hoops-sort.food"
  | "venn-hoops-sort.vehicles"
  | "venn-hoops-sort.hint"
  | "pictogram-build.apples"
  | "pictogram-build.bananas"
  | "pictogram-build.pears"
  | "pictogram-build.grapes"
  | "pictogram-build.hint"
  | "block-graph-stack.zonePile"
  | "block-graph-stack.red"
  | "block-graph-stack.blue"
  | "block-graph-stack.green"
  | "block-graph-stack.yellow"
  | "block-graph-stack.same"
  | "block-graph-stack.fewest"
  | "more-or-fewer-detective.pair"
  | "more-or-fewer-detective.leftover"
  | "more-or-fewer-detective.fewer"
  | "bag-of-colours-guess.most"
  | "bag-of-colours-guess.close"
  | "left-right-simon.left"
  | "left-right-simon.right"
  | "left-right-simon.leftHand"
  | "left-right-simon.swap"
  | "left-right-simon.order"
  | "follow-my-steps.back"
  | "follow-my-steps.short"
  | "follow-my-steps.far"
  | "turn-the-puppet.quarterRight"
  | "turn-the-puppet.quarterLeft"
  | "turn-the-puppet.half"
  | "turn-the-puppet.quarter"
  | "turn-the-puppet.direction"
  | "g1-route-robot-grid.short"
  | "g1-route-robot-grid.far"
  | "g1-route-robot-grid.turn"
  | "floor-robot-obstacle-course.rock"
  | "floor-robot-obstacle-course.short"
  | "floor-robot-obstacle-course.far"
  | "classroom-plan-hunt.two"
  | "classroom-plan-hunt.three"
  | "classroom-plan-hunt.next"
  | "classroom-plan-hunt.above"
  | "classroom-plan-hunt.below"
  | "shape-name-hunt.ovalDecoy"
  | "shape-name-hunt.sides"
  | "tilted-shape-sort.circle"
  | "tilted-shape-sort.square"
  | "tilted-shape-sort.triangle"
  | "tilted-shape-sort.rect"
  | "tilted-shape-sort.turn"
  | "tilted-shape-sort.stretch"
  | "what-makes-a-triangle.exactly"
  | "what-makes-a-triangle.gap"
  | "sides-and-corners-count.match"
  | "mystery-solid-bag.sphere"
  | "mystery-solid-bag.cube"
  | "mystery-solid-bag.cuboid"
  | "mystery-solid-bag.cylinder"
  | "mystery-solid-bag.cone"
  | "mystery-solid-bag.pyramid"
  | "shape-scavenger-hunt.flat"
  | "tangram-house.noFit"
  | "dot-paper-twin.count"
  | "dot-paper-twin.extra"
  | "dot-paper-twin.missing"
  | "dot-paper-twin.flipped"
  | "curved-or-straight-sort.zoneStraight"
  | "curved-or-straight-sort.zoneCurved"
  | "curved-or-straight-sort.bends"
  | "coin-snap.look"
  | "coin-snap.shape"
  | "coin-snap.same"
  | "coin-value-sort.value"
  | "coin-value-sort.shelf1"
  | "coin-value-sort.shelf2"
  | "coin-value-sort.shelf5"
  | "coin-value-sort.shelf10"
  | "coin-value-sort.shelf20"
  | "coin-value-sort.shelf50"
  | "coin-swap-shop.notEqual"
  | "coin-swap-shop.count"
  | "count-the-fives-purse.skip"
  | "count-the-fives-purse.missed"
  | "coin-row-race.gap"
  | "coin-row-race.over"
  | "coin-row-race.zonePile"
  | "coin-row-race.zoneRow"
  | "coin-row-race.coin"
  | "purse-total-puzzle.big"
  | "purse-total-puzzle.total"
  | "purse-total-puzzle.spare"
  | "purse-total-puzzle.slotTotal"
  | "corner-shop-pay.short"
  | "corner-shop-pay.over"
  | "corner-shop-pay.slotCounter"
  | "purse-or-price.zoneBuy"
  | "purse-or-price.zoneNo"
  | "purse-or-price.compare"
  | "enough-or-short.zoneEnough"
  | "enough-or-short.zoneShort"
  | "enough-or-short.short"
  | "enough-or-short.equal"
  | "enough-or-short.more"
  | "set-the-clock-hour.shortHand"
  | "set-the-clock-hour.longHand"
  | "set-the-clock-hour.swapped"
  | "half-past-clock-set.halfway"
  | "half-past-clock-set.six"
  | "half-past-clock-set.swapped"
  | "half-past-clock-set.nextHour"
  | "hour-or-half-sort.zoneOclock"
  | "hour-or-half-sort.zoneHalf"
  | "hour-or-half-sort.minute"
  | "clock-match-snap.noMatch"
  | "digital-twin-writer.halfPast"
  | "digital-twin-writer.onHour"
  | "digital-twin-writer.hourHand"
  | "digital-twin-writer.swapped"
  | "race-the-sand-timer.stillGoing"
  | "race-the-sand-timer.shorter"
  | "race-the-sand-timer.order"
  | "race-the-sand-timer.shortest"
  | "race-the-sand-timer.longest"
  | "seconds-minutes-hours-sort.zoneSeconds"
  | "seconds-minutes-hours-sort.zoneMinutes"
  | "seconds-minutes-hours-sort.zoneHours"
  | "seconds-minutes-hours-sort.hint"
  | "how-long-does-it-take.unitSeconds"
  | "how-long-does-it-take.unitMinutes"
  | "how-long-does-it-take.unitHours"
  | "how-long-does-it-take.hint"
  | "days-of-week-order.start"
  | "days-of-week-order.after0"
  | "days-of-week-order.after1"
  | "days-of-week-order.after2"
  | "days-of-week-order.after3"
  | "days-of-week-order.after4"
  | "days-of-week-order.after5"
  | "days-of-week-order.after6"
  | "yesterday-today-tomorrow.today"
  | "yesterday-today-tomorrow.yesterday"
  | "yesterday-today-tomorrow.tomorrow"
  | "yesterday-today-tomorrow.wrap"
  | "year-wheel-builder.month0"
  | "year-wheel-builder.month1"
  | "year-wheel-builder.month2"
  | "year-wheel-builder.month3"
  | "year-wheel-builder.month4"
  | "year-wheel-builder.month5"
  | "year-wheel-builder.month6"
  | "year-wheel-builder.month7"
  | "year-wheel-builder.month8"
  | "year-wheel-builder.month9"
  | "year-wheel-builder.month10"
  | "year-wheel-builder.month11"
  | "year-wheel-builder.winter"
  | "year-wheel-builder.spring"
  | "year-wheel-builder.summer"
  | "year-wheel-builder.autumn"
  | "year-wheel-builder.after0"
  | "year-wheel-builder.after1"
  | "year-wheel-builder.after2"
  | "year-wheel-builder.after3"
  | "year-wheel-builder.after4"
  | "year-wheel-builder.after5"
  | "year-wheel-builder.after6"
  | "year-wheel-builder.after7"
  | "year-wheel-builder.after8"
  | "year-wheel-builder.after9"
  | "year-wheel-builder.after10"
  | "year-wheel-builder.after11"
  | "year-wheel-builder.seasons"
  | "g1-compare-order-length.shortest"
  | "g1-compare-order-length.longest"
  | "g1-compare-order-length.baseline"
  | "g1-compare-order-length.swapped"
  | "g1-compare-order-length.arrow"
  | "string-stick-compare.carry"
  | "string-stick-compare.start"
  | "fit-through-the-door.sticksOut"
  | "fit-through-the-door.gap"
  | "lay-it-end-to-end.zoneTray"
  | "lay-it-end-to-end.zonePile"
  | "lay-it-end-to-end.gap"
  | "lay-it-end-to-end.overlap"
  | "lay-it-end-to-end.bigger"
  | "g1-nonstandard-units.count"
  | "g1-nonstandard-units.biggerUnit"
  | "gaps-and-overlaps-error-hunt.look"
  | "gaps-and-overlaps-error-hunt.fine"
  | "gaps-and-overlaps-error-hunt.missed"
  | "g1-mass-balance.down"
  | "g1-mass-balance.order"
  | "cubes-to-balance.zoneObject"
  | "cubes-to-balance.zonePan"
  | "cubes-to-balance.zonePile"
  | "cubes-to-balance.tooFew"
  | "cubes-to-balance.tooMany"
  | "cubes-to-balance.difference"
  | "how-many-cubes-weigh.count"
  | "how-many-cubes-weigh.heavier"
  | "g1-capacity-pouring.tall"
  | "g1-capacity-pouring.pour"
  | "g1-capacity-pouring.cups"
  | "full-half-empty-fill.empty"
  | "full-half-empty-fill.full"
  | "full-half-empty-fill.half"
  | "full-half-empty-fill.less"
  | "full-half-empty-fill.more"
  | "full-half-empty-fill.middle"
  | "full-half-empty-fill.top"
  | "balance-the-scale.zoneRight"
  | "balance-the-scale.zoneLeft"
  | "balance-the-scale.zonePile"
  | "balance-the-scale.addMore"
  | "balance-the-scale.tooMany"
  | "balance-the-scale.untouched"
  | "true-or-false-sentences.zoneTrue"
  | "true-or-false-sentences.zoneFalse"
  | "true-or-false-sentences.sides"
  | "equation-sorter.zoneRight"
  | "equation-sorter.zoneLeft"
  | "equation-sorter.zonePile"
  | "equation-sorter.more"
  | "equation-sorter.fewer"
  | "equation-sorter.same"
  | "mystery-box-sums.zoneBox"
  | "mystery-box-sums.zoneKnown"
  | "mystery-box-sums.zoneKnownB"
  | "mystery-box-sums.zonePile"
  | "mystery-box-sums.tooFew"
  | "mystery-box-sums.tooMany"
  | "hidden-start-puzzles.zoneStart"
  | "hidden-start-puzzles.zoneTaken"
  | "hidden-start-puzzles.zoneLeft"
  | "hidden-start-puzzles.zonePile"
  | "hidden-start-puzzles.check"
  | "hidden-start-puzzles.takeAway"
  | "pattern-train-builder.repeat"
  | "pattern-train-builder.swapped"
  | "pattern-detective.jump"
  | "pattern-detective.back"
  | "rule-machine-peek.rule"
  | "rule-machine-peek.sameRule"
  | "growing-tile-staircase.zoneNext"
  | "growing-tile-staircase.zonePile"
  | "growing-tile-staircase.grow"
  | "growing-tile-staircase.tooFew"
  | "growing-tile-staircase.tooMany"
  | "next-shape-builder.grow"
  | "next-shape-builder.extra"
  | "next-shape-builder.missing"
  | "next-shape-builder.same"
  | "shape-splitter.line.vertical"
  | "shape-splitter.line.horizontal"
  | "shape-splitter.line.diagonalUp"
  | "shape-splitter.line.diagonalDown"
  | "shape-splitter.line.offLeft"
  | "shape-splitter.line.offTop"
  | "shape-splitter.unequal"
  | "shape-splitter.zoneEqual"
  | "shape-splitter.zoneNot"
  | "shape-splitter.look"
  | "same-share-different-shape.zoneHalves"
  | "same-share-different-shape.zoneQuarters"
  | "same-share-different-shape.zoneThirds"
  | "same-share-different-shape.count"
  | "fraction-card-match.noMatch"
  | "shade-three-quarters.zoneLeft"
  | "shade-three-quarters.zoneShaded"
  | "shade-three-quarters.tooFew"
  | "shade-three-quarters.tooMany"
  | "shade-three-quarters.left"
  | "fraction-pizza-orders.zonePlate"
  | "fraction-pizza-orders.zoneOne"
  | "fraction-pizza-orders.zoneHalf"
  | "fraction-pizza-orders.zoneThree"
  | "fraction-pizza-orders.tooFew"
  | "fraction-pizza-orders.tooMany"
  | "fraction-pizza-orders.left"
  | "two-quarters-make-a-half.zoneHalf"
  | "two-quarters-make-a-half.zoneIn"
  | "two-quarters-make-a-half.zoneOut"
  | "two-quarters-make-a-half.tooFew"
  | "two-quarters-make-a-half.tooMany"
  | "two-quarters-make-a-half.onlyQuarters"
  | "fold-and-compare.line.vertical"
  | "fold-and-compare.line.horizontal"
  | "fold-and-compare.line.diagonalUp"
  | "fold-and-compare.line.diagonalDown"
  | "fold-and-compare.line.offLeft"
  | "fold-and-compare.line.offTop"
  | "fold-and-compare.halfEdges"
  | "fold-and-compare.quarterLines"
  | "fold-and-compare.same"
  | "fair-halves-sort.zoneA"
  | "fair-halves-sort.zoneB"
  | "fair-halves-sort.zoneNo"
  | "fair-halves-sort.moveOne"
  | "fair-halves-sort.odd"
  | "fair-halves-sort.even"
  | "fair-halves-sort.all"
  | "quarter-the-cubes.zoneTray"
  | "quarter-the-cubes.unequal"
  | "quarter-the-cubes.all"
  | "quarter-the-cubes.fraction"
  | "quarter-the-cubes.third"
  | "count-the-halves-hop.same"
  | "count-the-halves-hop.quarters"
  | "count-the-halves-hop.order"
  | "odd-even-pairing-trains.zoneSeats"
  | "odd-even-pairing-trains.zoneStanding"
  | "odd-even-pairing-trains.lone"
  | "odd-even-pairing-trains.none"
  | "odd-even-pairing-trains.twoSeats"
  | "odd-even-pairing-trains.finish"
  | "pair-up-party.zoneFloor"
  | "pair-up-party.zoneOut"
  | "pair-up-party.zoneEven"
  | "pair-up-party.zoneOdd"
  | "pair-up-party.lone"
  | "pair-up-party.none"
  | "pair-up-party.twoEach"
  | "pair-up-party.sort"
  | "hundred-square-patterns.wrongSet"
  | "hundred-square-patterns.extra"
  | "hundred-square-patterns.missing"
  | "last-digit-sorter.zoneEven"
  | "last-digit-sorter.zoneOdd"
  | "last-digit-sorter.lens"
  | "last-digit-sorter.digit0"
  | "last-digit-sorter.digit1"
  | "last-digit-sorter.digit2"
  | "last-digit-sorter.digit3"
  | "last-digit-sorter.digit4"
  | "last-digit-sorter.digit5"
  | "last-digit-sorter.digit6"
  | "last-digit-sorter.digit7"
  | "last-digit-sorter.digit8"
  | "last-digit-sorter.digit9"
  | "double-it-split.zoneA"
  | "double-it-split.zoneB"
  | "double-it-split.zoneNo"
  | "double-it-split.unequal"
  | "double-it-split.oddNoHalves"
  | "double-it-split.evenSplits"
  | "double-it-split.all"
  | "double-it-split.doubleEven"
  | "oneMoreLess.hint.same"
  | "oneMoreLess.hint.wrongWay"
  | "oneMoreLess.hint.tooFar"
  | "jar-guess.zone.jar"
  | "jar-guess.zone.counted"
  | "jar-guess.close"
  | "mirror-doubles.zone.left"
  | "mirror-doubles.zone.right"
  | "mirror-doubles.match"
  | "mirror-doubles.count"
  | "mirror-halves.zone.wing"
  | "mirror-halves.zone.whole"
  | "mirror-halves.whole"
  | "two-plates-halves.moveOne"
  | "quick-twenty.zone.answer"
  | "quick-twenty.calm"
  | "fact-flash-cards.dots"
  | "fact-flash-cards.later"
  | "draw-the-story.zone.drawing"
  | "draw-the-story.zone.marks"
  | "draw-the-story.leftOut"
  | "draw-the-story.distractor"
  | "sentence-builder.sign"
  | "sentence-builder.total"
  | "five-fact-fishing.back"
  | "bridge-to-twenty.zone.frame"
  | "bridge-to-twenty.zone.hops"
  | "bridge-to-twenty.zone.more"
  | "bridge-to-twenty.keepHopping"
  | "teen-train.zone.train"
  | "teen-train.zone.depot"
  | "teen-train.ten"
  | "fair-or-not-plates.zone.left"
  | "fair-or-not-plates.larger"
  | "equal-groups-bags.mismatch"
  | "groups-of-snap.odd"
  | "groups-of-snap.missed"
  | "jar-guess.recount"
  | "mirror-halves.recount"
  | "two-plates-halves.recount"
  | "draw-the-story.recount"
  | "bridge-to-twenty.recount"
  | "teen-train.recount"
  | "fair-or-not-plates.recount"
  | "sentence-builder.order"
  | "slotOrder.houses.alreadyHere"
  | "slotOrder.houses.countAlong"
  | "slotOrder.houses.direction"
  | "slotOrder.slot.first"
  | "slotOrder.slot.next"
  | "slotOrder.slot.then"
  | "slotOrder.slot.tens"
  | "slotOrder.slot.units"
  | "slotOrder.numeral.tensFirst"
  | "slotOrder.numeral.lookAlike"
  | "slotOrder.slot.last"
  | "slotOrder.routine.startFirst"
  | "slotOrder.routine.thinkAgain"
  | "slotOrder.routine.notThis"
  | "slotOrder.routine.endFirst"
  | "slotOrder.step.wake.1"
  | "slotOrder.step.wake.2"
  | "slotOrder.step.wake.3"
  | "slotOrder.step.wake.4"
  | "slotOrder.step.bed.1"
  | "slotOrder.step.bed.2"
  | "slotOrder.step.bed.3"
  | "slotOrder.step.plant.1"
  | "slotOrder.step.plant.2"
  | "slotOrder.step.plant.3"
  | "slotOrder.step.plant.4"
  | "slotOrder.step.cook.1"
  | "slotOrder.step.cook.2"
  | "slotOrder.step.cook.3"
  | "slotOrder.step.cook.4"
  | "slotOrder.step.teeth.1"
  | "slotOrder.step.teeth.2"
  | "slotOrder.step.teeth.3"
  | "slotOrder.step.park.1"
  | "slotOrder.step.park.2"
  | "slotOrder.step.park.3"
  | "slotOrder.step.dress.1"
  | "slotOrder.step.dress.2"
  | "slotOrder.step.dress.3"
  | "slotOrder.step.tidy.1"
  | "slotOrder.step.tidy.2"
  | "slotOrder.step.tidy.3"
  | "slotOrder.step.sandwich.1"
  | "slotOrder.step.sandwich.2"
  | "slotOrder.step.sandwich.3"
  | "slotOrder.step.bus.1"
  | "slotOrder.step.bus.2"
  | "slotOrder.step.bus.3"
  | "slotOrder.step.bus.4"
  | "slotOrder.step.paint.1"
  | "slotOrder.step.paint.2"
  | "slotOrder.step.paint.3"
  | "slotOrder.step.party.1"
  | "slotOrder.step.party.2"
  | "slotOrder.step.party.3"
  | "slotOrder.zone.day"
  | "slotOrder.zone.night"
  | "slotOrder.zone.morning"
  | "slotOrder.zone.afternoon"
  | "slotOrder.zone.evening"
  | "slotOrder.sky.look"
  | "shapeBoard.cue.sphere"
  | "shapeBoard.cue.cube"
  | "shapeBoard.cue.cylinder"
  | "shapeBoard.cue.cone"
  | "shapeBoard.cue.cuboid"
  | "shapeBoard.bin.flat"
  | "shapeBoard.bin.solid"
  | "shapeBoard.bin.rolls"
  | "shapeBoard.bin.stacks"
  | "shapeBoard.bin.both"
  | "shapeBoard.bin.corners"
  | "shapeBoard.bin.round"
  | "shapeBoard.bin.circle"
  | "shapeBoard.bin.square"
  | "shapeBoard.bin.triangle"
  | "shapeBoard.cc.oval"
  | "shapeBoard.cc.turned"
  | "shapeBoard.cue.circle"
  | "shapeBoard.cue.oval"
  | "shapeBoard.cue.square"
  | "shapeBoard.cue.rect"
  | "shapeBoard.cue.triangle"
  | "shapeBoard.cue.trapezoid"
  | "shapeBoard.cue.diamond"
  | "shapeBoard.cue.pentagon"
  | "shapeBoard.cue.hexagon"
  | "shapeBoard.squareVsRect"
  | "shapeBoard.rect.missed"
  | "shapeBoard.parts.more"
  | "shapeBoard.corners.hint"
  | "shapeBoard.sides.hint"
  | "shapeBoard.round.noCorners"
  | "shapeBoard.round.curved"
  | "shapeBoard.count.each"
  | "shapeBoard.count.which"
  | "shapeBoard.match.colour"
  | "shapeBoard.match.size"
  | "shapeBoard.match.turned"
  | "shapeBoard.match.hole"
  | "shapeBoard.roll.sphere"
  | "shapeBoard.roll.cube"
  | "shapeBoard.roll.cuboid"
  | "shapeBoard.roll.cylinder"
  | "shapeBoard.roll.cone"
  | "shapeBoard.roll.pyramid"
  | "shapeBoard.roll.tower"
  | "shapeBoard.sf.solidInFlat"
  | "shapeBoard.sf.flatInSolid"
  | "shapeBoard.sf.ballCircle"
  | "shapeBoard.compose.noFit"
  | "shapeBoard.pos.on"
  | "shapeBoard.pos.under"
  | "shapeBoard.pos.next"
  | "shapeBoard.pos.in"
  | "shapeBoard.pos.flipped"
  | "shapeBoard.pos.thing"
  | "scene.replay"
  | "scene.sticker"
  | "scene.grid-moves.river"
  | "shapeBoard.odd.sameGroup"
  | "shapeBoard.odd.turned"
  | "shapeBoard.build.fell"
  | "shapeBoard.puzzle.spare"
  | "shapeBoard.puzzle.tryAnother"
  | "shapeBoard.object.clock"
  | "shapeBoard.object.plate"
  | "shapeBoard.object.wheel"
  | "shapeBoard.object.coin"
  | "shapeBoard.object.window"
  | "shapeBoard.object.tile"
  | "shapeBoard.object.cushion"
  | "shapeBoard.object.napkin"
  | "shapeBoard.object.door"
  | "shapeBoard.object.book"
  | "shapeBoard.object.phone"
  | "shapeBoard.object.bed"
  | "shapeBoard.object.roof"
  | "shapeBoard.object.sign"
  | "shapeBoard.object.sail"
  | "shapeBoard.object.pizza"
  | "shapeBoard.object.kite"
  | "shapeBoard.object.ball"
  | "shapeBoard.object.dice"
  | "shapeBoard.object.tin"
  | "shapeBoard.object.hat"
  | "shapeBoard.object.box"
  | "scene.shape-board.wrong"
  | "scene.shape-board.none"
  | "scene.shape-board.already"
  | "scene.shape-board.tryIt"
  | "scene.shape-board.kind.side"
  | "scene.shape-board.kind.corner"
  | "scene.shape-board.kind.curve"
  | "art.solid.cuboid"
  | "slotOrder.sky.firstThen"
  | "slotOrder.act.wake"
  | "slotOrder.act.dress"
  | "slotOrder.act.breakfast"
  | "slotOrder.act.school"
  | "slotOrder.act.lunch"
  | "slotOrder.act.play"
  | "slotOrder.act.snack"
  | "slotOrder.act.walk"
  | "slotOrder.act.brush"
  | "slotOrder.act.dinner"
  | "slotOrder.act.bath"
  | "slotOrder.act.pyjamas"
  | "slotOrder.act.story"
  | "slotOrder.act.sleep"
  | "slotOrder.act.stars"
  | "slotOrder.act.moon"
  | "slotOrder.slot.before"
  | "slotOrder.slot.now"
  | "slotOrder.slot.later"
  | "slotOrder.bnl.putLater"
  | "slotOrder.bnl.putBefore"
  | "slotOrder.bnl.order"
  | "slotOrder.story.skipped"
  | "slotOrder.story.odd"
  | "slotOrder.bnl.wash.1"
  | "slotOrder.bnl.wash.2"
  | "slotOrder.bnl.wash.3"
  | "slotOrder.bnl.wash.4"
  | "slotOrder.bnl.shoes.1"
  | "slotOrder.bnl.shoes.2"
  | "slotOrder.bnl.shoes.3"
  | "slotOrder.bnl.shoes.4"
  | "slotOrder.bnl.paint.1"
  | "slotOrder.bnl.paint.2"
  | "slotOrder.bnl.paint.3"
  | "slotOrder.bnl.paint.4"
  | "slotOrder.bnl.plant.1"
  | "slotOrder.bnl.plant.2"
  | "slotOrder.bnl.plant.3"
  | "slotOrder.bnl.plant.4"
  | "slotOrder.bnl.cake.1"
  | "slotOrder.bnl.cake.2"
  | "slotOrder.bnl.cake.3"
  | "slotOrder.bnl.cake.4"
  | "slotOrder.bnl.bed.1"
  | "slotOrder.bnl.bed.2"
  | "slotOrder.bnl.bed.3"
  | "slotOrder.bnl.bed.4"
  | "slotOrder.size.small"
  | "slotOrder.size.big"
  | "slotOrder.size.middle"
  | "slotOrder.size.arrow"
  | "slotOrder.size.closer"
  | "slotOrder.size.tooBig"
  | "slotOrder.size.tooSmall"
  | "slotOrder.dir.shortest"
  | "slotOrder.dir.longest"
  | "slotOrder.dir.lightest"
  | "slotOrder.dir.heaviest"
  | "slotOrder.track.alreadyThere"
  | "slotOrder.track.between"
  | "slotOrder.track.smallFirst"
  | "slotOrder.track.order"
  | "scene.tap.removed"
  | "scene.tap.askStone"
  | "scene.tapFill.add"
  | "scene.tapFill.takeBack"
  | "scene.tapFill.full"
  | "howManyLastTag.feedback.lastNumber"
  | "howManyLastTag.feedback.skipped"
  | "oneToOne.feedback.offByOne"
  | "oneToOne.feedback.lastNumber"
  | "howManyLeft.feedback.forgotRemove"
  | "howManyLeft.feedback.countedGone"
  | "howManyLeft.feedback.offByOne"
  | "howManyLeft.feedback.reveal"
  | "anotherWay.hint.same"
  | "anotherWay.hint.mirror"
  | "whichPicture.hint.removed"
  | "whichPicture.hint.start"
  | "whichPicture.hint.recount"
  | "howManyAllTogether.hint.recount"
  | "howManyAllTogether.hint.lastWord"
  | "emptyBasket.hint.zero"
  | "emptyBasket.hint.removed"
  | "emptyBasket.hint.recount"
  | "countOn.hintStart"
  | "countOn.hintNotFromOne"
  | "countOn.hintTooFar"
  | "count.thirty.feedback.repeat"
  | "count.thirty.feedback.skip"
  | "count.thirty.feedback.decade"
  | "count.thirty.feedback.tensAsOnes"
  | "count.back.feedback.up"
  | "count.back.feedback.repeat"
  | "count.back.feedback.skip"
  | "count.back.feedback.teenSlip"
  | "count.back.feedback.stopAtOne"
  | "makeTen.feedback.same"
  | "makeTen.feedback.offByOne"
  | "tenFrame.feedback.fullRow"
  | "tenFrame.feedback.countEmpty"
  | "estimate.feedback.compare"
  | "estimate.feedback.anchorHint"
  | "estimate.feedback.wasClose"
  | "estimate.feedback.wasFar"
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
  | "tenPairs.feedback.same"
  | "tenPairs.feedback.tooFew"
  | "tenPairs.feedback.tooMany"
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
  | "alg.missing.fb.inverse"
  | "alg.missing.fb.copied"
  | "alg.missing.fb.offByOne"
  | "alg.missing.fb.wrongOp"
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
  | "ordinalOrCount.start"
  | "ordinalOrCount.hint.front"
  | "ordinalOrCount.hint.howManyVsWhich"
  | "ordinalOrCount.hint.neighbour"
  | "ordinalOrCount.hint.fromEnd"
  | "ordinalOrCount.hint.ends"
  | "ordinalOrCount.count.offByOne"
  | "ordinalOrCount.count.place"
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
  | "traceNumeral.feedback.firstStroke"
  | "traceNumeral.feedback.strokeCount"
  | "traceNumeral.feedback.tensFirst"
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
  | "art.thing.feather"
  | "art.thing.mouse"
  | "art.thing.apple"
  | "art.thing.cat"
  | "art.thing.bike"
  | "art.thing.car"
  | "art.thing.elephant"
  | "art.thing.ship"
  | "art.thing.balloon"
  | "art.thing.rock"
  | "art.thing.blink"
  | "art.thing.clap"
  | "art.thing.wash"
  | "art.thing.brush"
  | "art.thing.snack"
  | "art.thing.story"
  | "art.thing.bath"
  | "art.thing.walk"
  | "art.thing.film"
  | "art.thing.school"
  | "art.thing.sleep"
  | "howlong.fb.hint.bar"
  | "howlong.fb.hint.replay"
  | "howlong.fb.hint.first"
  | "tools.fb.balanceNotLong"
  | "tools.fb.rulerNotHeavy"
  | "tools.fb.pourShows"
  | "tools.fb.alignStart"
  | "activity.heavy.tip"
  | "activity.heavy.lighterUp"
  | "activity.heavy.bigTrap"
  | "activity.heavy.words"
  | "art.bar.pencil"
  | "art.bar.ribbon"
  | "art.bar.snake"
  | "art.bar.tower"
  | "activity.longerShorter.hintAlign"
  | "activity.longerShorter.feedbackOverhang"
  | "activity.holdsMore.spills"
  | "activity.holdsMore.tallTrap"
  | "activity.holdsMore.lessHint"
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
    "countPath.flaw.skip": "A number got jumped over.",
    "countPath.flaw.repeat": "That one was counted twice.",
    "countPath.flaw.swap": "These numbers are out of order.",
    "countPath.flaw.untouched": "This one was never touched.",
    "countPath.flaw.extra": "That number has no object.",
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
    "scene.grid-moves.wrong": "Not quite. Watch where it ends up.",
    "scene.grid-moves.bumpWall": "Oops, that is the edge. Try another way.",
    "scene.grid-moves.bumpBlock": "Oops, something is in the way. Go around it.",
    "scene.grid-moves.passed": "It went too far. Stop sooner!",
    "scene.grid-moves.mirror": "Oops, the goal is the other way!",
    "scene.grid-moves.short": "Not far enough. Keep going!",
    "scene.grid-moves.go": "Go",
    "scene.grid-moves.model": "The model",
    "scene.grid-moves.yours": "Your grid",
    "scene.grid-moves.palette": "Pieces",
    "scene.grid-moves.pad": "Arrows",
    "scene.grid-moves.queueLabel": "Your moves",
    "scene.grid-moves.painted": "painted",
    "scene.grid-moves.empty": "empty",
    "scene.grid-moves.goal": "star",
    "scene.grid-moves.blocked": "blocked",
    "scene.grid-moves.dir.U": "Up",
    "scene.grid-moves.dir.D": "Down",
    "scene.grid-moves.dir.L": "Left",
    "scene.grid-moves.dir.R": "Right",
    "scene.grid-moves.fwd.L": "Back",
    "scene.grid-moves.fwd.R": "Forward",
    "scene.measure-compare.first": "First",
    "scene.measure-compare.second": "Second",
    "scene.measure-compare.same": "They are the same",
    "scene.measure-compare.pick": "Choose one, then press Done.",
    "scene.clock-face.label": "Clock",
    "scene.clock-face.hourHand": "Hour hand",
    "scene.clock-face.minuteHand": "Minute hand",
    "scene.clock-face.wrong": "Not quite. Look at where each hand points.",
    "scene.number-chart.label": "Number chart",
    "scene.number-chart.wrong": "Not quite. Look at the numbers around it.",
    "scene.measure-compare.reveal.align": "Lined up at the start, so you can see the ends.",
    "scene.measure-compare.reveal.pour": "Poured to the same level.",
    "scene.measure-compare.reveal.tip": "The balance shows which side is heavier.",
    "scene.measure-compare.reveal.race": "Both start together. Who finishes first?",
    "scene.measure-compare.reveal.apply": "Counting the same tool on each one.",
    "scene.measure-compare.win.more": "This one has more.",
    "scene.measure-compare.win.less": "This one has less.",
    "scene.measure-compare.win.longer": "This one is longer.",
    "scene.measure-compare.win.shorter": "This one is shorter.",
    "scene.measure-compare.win.heavier": "This one is heavier.",
    "scene.measure-compare.win.lighter": "This one is lighter.",
    "scene.measure-compare.win.longer-time": "This one takes longer.",
    "scene.measure-compare.win.same": "Both are the same.",
    "scene.measure-compare.flaw.length": "Not quite. Line them up at the start, then look at the ends.",
    "scene.measure-compare.flaw.capacity": "Not quite. Tall is not always more. Look at how much fits.",
    "scene.measure-compare.flaw.weight": "Not quite. Big is not always heavy. Watch which side goes down.",
    "scene.measure-compare.flaw.duration": "Not quite. Watch who finishes first.",
    "scene.measure-compare.flaw.tool": "Not quite. Count the same tool on each one.",
    "scene.measure-compare.flaw.same": "Not quite. Are they really the same? Look again.",
    "scene.measure-compare.flaw.notSame": "Not quite. These are not the same. Look at the difference.",
    "whereIsBall.hint.flipped": "Up and down are the other way. Look again!",
    "whereIsBall.hint.touching": "It has to be touching, with no gap.",
    "whereIsBall.hint.on": "On means right on top of it.",
    "whereIsBall.hint.under": "Under means right below it.",
    "whereIsBall.hint.next": "Next to means right beside it.",
    "whereIsBall.hint.in": "In means inside it.",
    "whereIsBall.hint.between": "Between means in the middle of the two.",
    "whereIsBall.hint.above": "Above means higher up, in the same column.",
    "whereIsBall.hint.below": "Below means lower down, in the same column.",
    "whereIsBall.hint.otherThing": "That is the other thing. Look for the one in the words.",
    "robotSays.hint.mirror": "Oops, the star is that way.",
    "robotSays.hint.tooFar": "Too far. Stop on the star.",
    "robotSays.hint.tooShort": "Not there yet. Keep going to the star.",
    "robotSays.hint.axis": "Forward and back go sideways. Up and down go up and down.",
    "tiltedShapes.bin.rect": "Rectangle",
    "tiltedShapes.bin.hexagon": "Hexagon",
    "tiltedShapes.bin.other": "Other",
    "tiltedShapes.hint.rectStill": "It still has 4 square corners. Turning it does not change that.",
    "tiltedShapes.hint.hexStill": "It still has 6 sides. Turning it does not change that.",
    "tiltedShapes.hint.notRect": "A rectangle has 4 square corners. Check the corners.",
    "tiltedShapes.hint.notHex": "A hexagon has 6 sides. Count the sides.",
    "tiltedShapes.hint.turn": "Turn it in your mind. The corners and sides stay the same.",
    "sideTapper.hint.missed": "Some sides are still waiting. Tap every side once.",
    "sideTapper.hint.count": "Count the sides one by one, going around.",
    "shadowGuess.bin.flat": "Flat shelf",
    "shadowGuess.bin.solid": "Solid shelf",
    "shadowGuess.obj.coin": "Coin",
    "shadowGuess.obj.paper": "Paper",
    "shadowGuess.obj.plate": "Plate",
    "shadowGuess.obj.leaf": "Leaf",
    "shadowGuess.obj.ball": "Ball",
    "shadowGuess.obj.box": "Box",
    "shadowGuess.obj.dice": "Dice",
    "shadowGuess.obj.cone": "Cone",
    "shadowGuess.hint.flat": "Tilt the light: a flat thing makes a thin shadow. This one is flat.",
    "shadowGuess.hint.solid": "Tilt the light: a solid keeps a fat shadow. This one is solid.",
    "hideTheTeddy.hint.next": "Beside means right next to it, on the left or the right.",
    "hideTheTeddy.hint.above": "Above means higher up, in the same column.",
    "hideTheTeddy.hint.below": "Below means lower down, in the same column.",
    "hideTheTeddy.hint.behind": "Behind means on the far side of it, away from you.",
    "hideTheTeddy.hint.front": "In front means on your side of it, closer to you.",
    "hideTheTeddy.hint.between": "Between means in the middle of the two.",
    "hideTheTeddy.hint.try": "Read the clue again and try another spot.",
    "behindOrInFront.slot.behind": "Behind",
    "behindOrInFront.slot.front": "In front",
    "behindOrInFront.hint.flipped": "Behind is the far side of the box. In front is the side closer to you.",
    "behindOrInFront.hint.between": "Between means in the middle of the two. Check who stands next to the box.",
    "copyMyLayout.hint.differs": "The wobbling tiles are different. Look at the model again.",
    "tellTheRobot.hint.stuck": "The robot is stuck at the block. Go around it.",
    "tellTheRobot.hint.short": "The robot stopped before the star. Add a step.",
    "tellTheRobot.hint.far": "The robot went past the star. One step too many.",
    "tellTheRobot.hint.way": "The robot went the other way. Check the arrows.",
    "tellTheRobot.hint.try": "Not at the star yet. Watch the robot and try again.",
    "treasureMapRoute.hint.gap": "You stopped short of the treasure. Check the last card.",
    "treasureMapRoute.hint.past": "You went past the treasure. One card too many.",
    "treasureMapRoute.hint.turn": "Check which way each card goes: left, right, up or down.",
    "treasureMapRoute.hint.try": "Say the route again, card by card.",
    "guessMyRule.hint.colour": "Look at the colours. The rule is about colour.",
    "guessMyRule.hint.shape": "Look at the shapes. The rule is about shape.",
    "guessMyRule.hint.look": "Look at what the samples share, then try again.",
    "realObjectGraph.hint.pile": "Some cubes are still in the pile. Stack them all.",
    "realObjectGraph.hint.mix": "Each column holds one colour. A cube is in the wrong column.",
    "showMeHow.zone.counted": "I counted",
    "showMeHow.zone.matched": "I matched",
    "showMeHow.zone.saw": "I saw",
    "showMeHow.zone.sawA": "I saw a group",
    "showMeHow.zone.sawB": "and another group",
    "showMeHow.hint.matchNeedsTwo": "Matching needs two sets side by side. Here, count one by one.",
    "showMeHow.hint.sawTooMany": "That is too many to see at a glance. Count them one by one.",
    "showMeHow.hint.missOne": "One is still left out. Use every one.",
    "showMeHow.hint.compareCount": "To compare, match one to one and see who has extras.",
    "showMeHow.hint.sawOne": "Split it into two small groups you can see at a glance.",
    "showMeHow.hint.mixed": "Pick one way: count all of them, or two groups you saw.",
    "partyTable.hint.guestWaits": "A guest is still waiting for a cup. Give every guest one.",
    "robotGrid.hint.turn": "The star is past the turn. Add the arrows after it.",
    "copyBuild.hint.look": "Not the same. Look at the model again.",
    "copyBuild.hint.missing": "A square is missing. Look at the model.",
    "copyBuild.hint.extra": "One square is painted that is not in the model.",
    "copyBuild.hint.firstWrong": "Check the first tile that is different.",
    "routes.hint.offByOne": "Start here, then count 1, 2. Count the steps, not the start.",
    "routes.hint.overshoot": "That is one step too many. Stop sooner.",
    "routes.hint.back": "Back means the other way. The robot walks back.",
    "routes.hint.leftRight": "Check left and right again. Right is your right hand.",
    "routes.hint.short": "The robot stopped before the star. Add a step.",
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
    "scene.build-set.zone.eaten": "Yum",
    "scene.build-set.zone.leftHand": "Left hand",
    "scene.build-set.zone.rightHand": "Right hand",
    "scene.build-set.zone.friend1": "Friend 1",
    "scene.build-set.zone.friend2": "Friend 2",
    "scene.build-set.zone.friend3": "Friend 3",
    "scene.build-set.zone.purse": "Purse",
    "scene.build-set.zone.shop": "Shop",
    "scene.build-set.zone.stacks": "Stacks",
    "scene.build-set.zone.rolls": "Rolls",
    "scene.build-set.zone.both": "Both",
    "scene.build-set.zone.heavy": "Heavy",
    "scene.build-set.zone.medium": "In between",
    "scene.build-set.zone.light": "Light",
    "scene.build-set.zone.before": "Before",
    "scene.build-set.zone.now": "Now",
    "scene.build-set.zone.after": "After",
    "scene.build-set.joinHint": "More came, so we have more. Put them together!",
    "scene.build-set.takeHint": "Some went away, so there are fewer. Take them out!",
    "scene.flaw.removed": "Those are the ones that went away. Count the ones still here.",
    "scene.flaw.start": "That is how many we began with. Some left!",
    "scene.flaw.recount": "Take them away again, then count the ones still here.",
    "scene.build-set.payTooFew": "The shop needs more coins. Count the empty spots!",
    "scene.build-set.payTooMany": "Just enough! Put the extra coins back in the purse.",
    "scene.build-set.doubleBoth": "Double means two groups the same. Make both the same!",
    "scene.build-set.oneMoreWay": "One more means more. Add one!",
    "scene.build-set.pairLonely": "This one has no friend. Leave it out!",
    "scene.build-set.pairAllPaired": "Every one has a friend. Pack them all!",
    "scene.build-set.pairExtra": "Pair them one to one. The ones left over are the extra!",
    "scene.build-set.noneYet": "A friend is still waiting. Give one out!",
    "scene.build-set.sortLeft": "Some are still in the pile. Sort them all!",
    "scene.build-set.sortMix": "Each place gets one kind. Look at the picture on top!",
    "scene.build-set.zone.pairs": "Pairs",
    // 051 F2 slot-order
    "scene.slot-order.reversed": "Look at the other end. Start there!",
    "scene.slot-order.swapped": "Two of them are swapped. Look again!",
    "scene.slot-order.wrong": "Not quite. Look at the order again.",
    "pour-and-see.tallNotMore": "Tall is not always more, pour and see!",
    "pour-and-see.pourSee": "Pour and see which one holds more.",
    "tool-match.tool.ruler": "Ruler",
    "tool-match.tool.scale": "Scale",
    "tool-match.tool.cup": "Measuring cup",
    "tool-match.rulerOnly": "The ruler only tells how long. It cannot do this one.",
    "tool-match.scaleOnly": "The scale only tells how heavy. It cannot do this one.",
    "tool-match.cupOnly": "The cup only tells how much it holds. It cannot do this one.",
    "tool-match.obj.snake": "Snake",
    "tool-match.obj.pencil": "Pencil",
    "tool-match.obj.rope": "Rope",
    "tool-match.obj.rock": "Rock",
    "tool-match.obj.melon": "Melon",
    "tool-match.obj.bag": "Bag",
    "tool-match.obj.bottle": "Bottle",
    "tool-match.obj.bucket": "Bucket",
    "tool-match.obj.teapot": "Teapot",
    "calendar-corner.notYesterday": "That is not what happened yesterday.",
    "calendar-corner.notToday": "That is not what happens today.",
    "calendar-corner.notYet": "Tomorrow has not happened yet.",
    "race-the-timer.stillRunning": "Still running, so it takes longer.",
    "week-song.after.mon": "After Monday comes Tuesday.",
    "week-song.after.tue": "After Tuesday comes Wednesday.",
    "week-song.after.wed": "After Wednesday comes Thursday.",
    "week-song.after.thu": "After Thursday comes Friday.",
    "week-song.after.fri": "After Friday comes Saturday.",
    "week-song.after.sat": "After Saturday comes Sunday.",
    "week-song.after.sun": "After Sunday comes Monday.",
    "week-song.startMon": "The week song starts on Monday.",
    "what-can-i-buy.sortAll": "Send every item to a stall.",
    "what-can-i-buy.notSold": "We don't sell that here.",
    "what-can-i-buy.stall.fruit": "Fruit stall",
    "what-can-i-buy.stall.bakery": "Bakery",
    "what-can-i-buy.stall.toys": "Toy shop",
    "what-can-i-buy.stall.keep": "Keep it",
    "coin-match-shop.tillNo": "The till says no. Look at the price tag.",
    "coin-match-shop.notThisOne": "Not this one. Look at the number on the coin.",
    "pair-up-partners.loneDancer": "One dancer has no partner. The lone dancer waves.",
    "pair-up-partners.everyonePaired": "Everyone has a partner: nobody waves.",
    "pair-up-partners.twoEach": "A pair is exactly two dancers.",
    "pair-up-partners.zone.pairs": "Partners",
    "left-over-sock.pulse": "This sock has no partner, so it is left over.",
    "left-over-sock.leaves.2": "2 pairs up with none left.",
    "left-over-sock.leaves.3": "3 leaves one.",
    "left-over-sock.leaves.4": "4 pairs up with none left.",
    "left-over-sock.leaves.5": "5 leaves one.",
    "left-over-sock.leaves.6": "6 pairs up with none left.",
    "left-over-sock.leaves.7": "7 leaves one.",
    "left-over-sock.leaves.8": "8 pairs up with none left.",
    "left-over-sock.leaves.9": "9 leaves one.",
    "left-over-sock.leaves.10": "10 pairs up with none left.",
    "left-over-sock.zone.pairs": "Pairs",
    "left-over-sock.zone.left": "Left over",
    "even-odd-sort.zone.pairsUp": "Pairs up",
    "even-odd-sort.zone.oneLeft": "One left over",
    "even-odd-sort.sortAll": "Put every tile in a box.",
    "even-odd-sort.dotsPair": "Look at the dots: if they all pair up, none is left over.",
    "even-odd-sort.loneDot": "Look at the dots: this number has a lone dot left.",
    "slotOrder.day.mon": "Monday",
    "slotOrder.day.tue": "Tuesday",
    "slotOrder.day.wed": "Wednesday",
    "slotOrder.day.thu": "Thursday",
    "slotOrder.day.fri": "Friday",
    "slotOrder.day.sat": "Saturday",
    "slotOrder.day.sun": "Sunday",
    "slotOrder.word.yesterday": "Yesterday",
    "slotOrder.word.today": "Today",
    "slotOrder.word.tomorrow": "Tomorrow",
    "slotOrder.days.weekend": "The weekend days come together.",
    "slotOrder.days.wrap": "After Sunday, a new week starts with Monday.",
    "slotOrder.days.order": "Days go in order. Which one comes next?",
    "slotOrder.days.reversed": "Monday comes first and Sunday last.",
    "slotOrder.days.tomorrowHint": "Tomorrow is the next day.",
    "slotOrder.days.yesterdayHint": "Yesterday is the day before.",
    "slotOrder.days.countOne": "Count just one step from today.",
    "slotOrder.ytt.hintBefore": "Yesterday comes before today.",
    "slotOrder.ytt.hintNow": "Today is now.",
    "slotOrder.ytt.hintAfter": "Tomorrow comes after today.",
    "slotOrder.event.birthday": "Birthday",
    "slotOrder.event.football": "Football",
    "slotOrder.event.swimming": "Swimming",
    "slotOrder.event.art": "Art class",
    "slotOrder.event.music": "Music class",
    "slotOrder.event.beach": "Beach trip",
    "slotOrder.pattern.neighbour": "Look at the whole pattern, not only the one next to it.",
    "slotOrder.pattern.notInPattern": "That one is not in this pattern.",
    "slotOrder.pattern.readIt": "Say the pattern out loud. What comes there?",
    "slotOrder.pattern.unit": "Look at the top row. Which ones are the same?",
    "slotOrder.beat.clap": "Clap",
    "slotOrder.beat.stomp": "Stomp",
    "slotOrder.beat.copy": "Look at the pictures above. Tap clap or stomp, one for each, in the same order.",
    "fair-cut-or-not.fair": "Fair",
    "fair-cut-or-not.uneven": "Uneven",
    "fair-cut-or-not.hint": "Look at the parts. One part sticks out bigger, so the cut is not fair.",
    "half-or-not.halves": "Halves",
    "half-or-not.notHalves": "Not halves",
    "half-or-not.hint": "Two parts, but not equal. Halves are exactly 2 equal parts.",
    "fold-the-half.hint": "The edges do not meet. Fold so one half lies exactly on the other.",
    "fold-the-half.line.vertical": "Fold up and down",
    "fold-the-half.line.horizontal": "Fold across",
    "fold-the-half.line.diagonalUp": "Fold corner to corner, going up",
    "fold-the-half.line.diagonalDown": "Fold corner to corner, going down",
    "fold-the-half.line.offCentre": "Fold off the middle",
    "fold-halves-quarters.unequal": "4 parts, but not the same size. Fold so all four match.",
    "fold-halves-quarters.same": "Two folds the same way make only 2 parts. Fold a different way the second time.",
    "pizza-quarters.unequal": "Not fair for everyone: some slices are bigger. Cut so all four friends get the same.",
    "pizza-quarters.same": "Two cuts the same way make only 3 slices, and four friends need 4. Cut across the first cut.",
    "half-the-set.more": "One plate has more. Move a snack over until both plates match.",
    "half-of-my-toys.more": "One mat has more toys. Move one over until both mats match.",
    "fix-the-pattern.hint": "Find the group that repeats, then swap the tile that breaks it.",
    "fix-the-pattern.wrongTile": "Swap me",
    "abc-parade.hint": "Three costumes repeat in the same order. Look at the first three, then keep going.",
    "abb-clap-stomp.hint": "The beat is clap, stomp, stomp. Say it again and carry on.",
    "pattern-maker.hint": "It must repeat. Make a small group of tiles that comes round again.",
    "pattern-gallery.hint": "The robot cannot tell what comes next. Make a clear group that can repeat.",
    "sound-to-colour.hint": "Match each sound to its colour, one tile for each sound, in order.",
    "sound-to-colour.red": "Red",
    "sound-to-colour.blue": "Blue",
    "sound-to-colour.green": "Green",
    "sound-to-colour.drum": "Drum",
    "count-on-hop-chart.startCounted": "Start on the number, then count the next ones.",
    "count-on-hop-chart.tooFar": "One hop too many. Stop after the last hop.",
    "count-on-hop-chart.hopsOnly": "That is how many hops. Say the number where the frog lands.",
    "count-on-hop-chart.stayed": "The frog moved. Count on from the start.",
    "count-back-rocket.startCounted": "Count back: start on the number, then say the next ones.",
    "count-back-rocket.tooFar": "One step too many. Stop on the last number.",
    "count-back-rocket.goesUp": "Count back: the numbers get smaller.",
    "count-back-rocket.stepsOnly": "That is how many steps. Say the number where the rocket stops.",
    "backwards-stairs.oneLess": "Going down, each step is one smaller.",
    "backwards-stairs.onStairs": "That number is already on a step. Check the step above.",
    "backwards-stairs.order": "These two are swapped. The bigger one goes higher.",
    "missing-number-chart-patch.across": "Across, next is one more. Down, ten more.",
    "missing-number-chart-patch.onChart": "That number is already on the chart. Look at the neighbours.",
    "missing-number-chart-patch.order": "These two are swapped. Check across and down.",
    "skip-count-frog-hops.byOnes": "Each hop adds the same amount, not just one.",
    "skip-count-frog-hops.oneMore": "One hop too many. Stop after the last hop.",
    "skip-count-frog-hops.oneShort": "One hop short. The frog has one more hop to make.",
    "five-hand-count.handsOnly": "That counts hands. Each hand is 5 more.",
    "five-hand-count.missedHand": "One hand was missed. Each hand is 5 more.",
    "five-hand-count.extraHand": "One hand too many. Count the hands you see.",
    "five-hand-count.fingers": "That is fingers. How many more hands?",
    "five-hand-count.byOnes": "Count in fives: 5, 10, 15.",
    "numeral-match-dash.tensFirst": "Tens first, then ones. The tall sticks are tens.",
    "numeral-match-dash.reversed": "The digits are the wrong way round. Tens first, then ones.",
    "word-number-snap.teen": "-teen means ten and some more.",
    "word-number-snap.ty": "-ty means tens: thirty is 3 tens.",
    "word-number-snap.wrong": "Read the word again and count the dots.",
    "count-and-ordinal-race.front": "Count from the front: 3rd means three from the front.",
    "count-and-ordinal-race.swap": "Two runners swapped places. Count from the front again.",
    "ordinal-queue-puzzle.recheck": "Read the clues again and check each place.",
    "ordinal-queue-puzzle.fromBack": "From the front it is 3rd, from the back 5th. Check which way you count.",
    "ten-more-chart-slide.oneNotTen": "That is one more. Ten more is one row down.",
    "ten-more-chart-slide.wrongWay": "Wrong way. Down is ten more, up is ten less.",
    "ten-more-chart-slide.diagonal": "Slide straight down or up. Ten more changes the tens digit only.",
    "ten-more-chart-slide.jumps": "Count the rows you slide. Each row is ten.",
    "crocodile-mouth-compare.bigger": "The mouth opens to the bigger number.",
    "crocodile-mouth-compare.same": "Same number? Then the crocodile has nothing to eat: use =.",
    "crocodile-mouth-compare.tens": "Same tens, so look at the ones.",
    "crocodile-mouth-compare.notSame": "These are not the same number. Which is bigger?",
    "number-line-lander.near": "Almost! Look for the nearest ten, then count on.",
    "number-line-lander.far": "Look for the nearest ten, then count on.",
    "guess-jar-check.leftover": "Some beads are still in the pile. Move them all into rows.",
    "guess-jar-check.uneven": "Fill each row completely before you start the next one.",
    "syllabus-g5-rounds-decimals-to-given-places.up": "Look at the next digit. It is 5 or more, so go up to the bigger tick.",
    "syllabus-g5-rounds-decimals-to-given-places.stay": "Look at the next digit. It is less than 5, so stay on the smaller tick.",
    "syllabus-g5-rounds-decimals-to-given-places.carry": "The next digit is 5 or more, so go up. The 9 turns over and carries into the next place.",
    "syllabus-g5-rounds-decimals-to-given-places.onlyNext": "Only the very next digit decides. Ignore the digits after it.",
    "syllabus-g5-rounds-decimals-to-given-places.far": "Pick one of the two ticks right next to the number.",
    "count-and-ordinal-race.place.1": "1st",
    "count-and-ordinal-race.word.1": "first",
    "ordinal-queue-puzzle.place.1": "1st",
    "count-and-ordinal-race.place.2": "2nd",
    "count-and-ordinal-race.word.2": "second",
    "ordinal-queue-puzzle.place.2": "2nd",
    "count-and-ordinal-race.place.3": "3rd",
    "count-and-ordinal-race.word.3": "third",
    "ordinal-queue-puzzle.place.3": "3rd",
    "count-and-ordinal-race.place.4": "4th",
    "count-and-ordinal-race.word.4": "fourth",
    "ordinal-queue-puzzle.place.4": "4th",
    "count-and-ordinal-race.place.5": "5th",
    "count-and-ordinal-race.word.5": "fifth",
    "ordinal-queue-puzzle.place.5": "5th",
    "count-and-ordinal-race.place.6": "6th",
    "count-and-ordinal-race.word.6": "sixth",
    "ordinal-queue-puzzle.place.6": "6th",
    "count-and-ordinal-race.place.7": "7th",
    "count-and-ordinal-race.word.7": "seventh",
    "ordinal-queue-puzzle.place.7": "7th",
    "count-and-ordinal-race.place.8": "8th",
    "count-and-ordinal-race.word.8": "eighth",
    "ordinal-queue-puzzle.place.8": "8th",
    "count-and-ordinal-race.place.9": "9th",
    "count-and-ordinal-race.word.9": "ninth",
    "ordinal-queue-puzzle.place.9": "9th",
    "count-and-ordinal-race.place.10": "10th",
    "count-and-ordinal-race.word.10": "tenth",
    "ordinal-queue-puzzle.place.10": "10th",
    "word-number-snap.word.0": "zero",
    "word-number-snap.word.1": "one",
    "word-number-snap.word.2": "two",
    "word-number-snap.word.3": "three",
    "word-number-snap.word.4": "four",
    "word-number-snap.word.5": "five",
    "word-number-snap.word.6": "six",
    "word-number-snap.word.7": "seven",
    "word-number-snap.word.8": "eight",
    "word-number-snap.word.9": "nine",
    "word-number-snap.word.10": "ten",
    "word-number-snap.word.11": "eleven",
    "word-number-snap.word.12": "twelve",
    "word-number-snap.word.13": "thirteen",
    "word-number-snap.word.14": "fourteen",
    "word-number-snap.word.15": "fifteen",
    "word-number-snap.word.16": "sixteen",
    "word-number-snap.word.17": "seventeen",
    "word-number-snap.word.18": "eighteen",
    "word-number-snap.word.19": "nineteen",
    "word-number-snap.word.20": "twenty",
    "word-number-snap.word.30": "thirty",
    "word-number-snap.word.40": "forty",
    "word-number-snap.word.50": "fifty",
    "word-number-snap.word.60": "sixty",
    "word-number-snap.word.70": "seventy",
    "word-number-snap.word.80": "eighty",
    "word-number-snap.word.90": "ninety",
    "bundle-the-sticks.notTen": "9 sticks is not a ten yet. Add one more.",
    "bundle-the-sticks.moreBundles": "Every 10 loose sticks make a bundle. Bundle the rest.",
    "bundle-the-sticks.none": "Drag 10 sticks into the band to make a bundle.",
    "ten-frame-trade-up.countEmpty": "That is how many are there. Count the empty squares.",
    "ten-frame-trade-up.fullFrame": "You only fill the empty squares. Count them.",
    "ten-frame-trade-up.offByOne": "Close! Count the empty squares again.",
    "ten-frame-trade-up.notFull": "The frame is not full yet. Put 10 in, then trade.",
    "ten-frame-trade-up.nothing": "Fill the frame with 10 counters to trade for a ten.",
    "tens-hundred-square-jump.byOnes": "Ten jumps drop one row and land on a zero.",
    "tens-hundred-square-jump.jumpsOnly": "That is how many jumps. Say the number where you land.",
    "tens-hundred-square-jump.oneMore": "One jump too many. Stop after the last jump.",
    "tens-hundred-square-jump.oneShort": "One jump short. Make the last jump.",
    "tens-hundred-square-jump.wrongWay": "Going back, the number gets ten smaller each jump.",
    "ten-rod-shop.short": "One rod short. Count the rods in the basket.",
    "ten-rod-shop.over": "One rod too many. Count the rods in the basket.",
    "ten-rod-shop.wholeTens": "Only whole tens here. A cube is a one, not a ten.",
    "ten-rod-shop.basket": "basket of rods",
    "ten-rod-shop.spare": "spare cube",
    "build-it-with-blocks.swapped": "Rods are tens, cubes are ones. Check each mat.",
    "build-it-with-blocks.tensOnly": "Add cubes on the ones mat too.",
    "build-it-with-blocks.onesOnly": "Add rods on the tens mat too.",
    "build-it-with-blocks.recount": "Close! Count the rods and cubes again.",
    "build-it-with-blocks.tradeTen": "10 cubes make a rod. Use a rod for the ten.",
    "build-it-with-blocks.tens": "tens",
    "build-it-with-blocks.ones": "ones",
    "read-the-blocks.reversed": "Tens first: 3 rods = 30, 4 cubes = 4, so 34.",
    "read-the-blocks.tensOnly": "Those are only the tens. Add the cubes.",
    "read-the-blocks.countAll": "A rod is 10, a cube is 1. Do not count them all as 1.",
    "read-the-blocks.onesOnly": "Those are only the ones. Add the rods.",
    "place-value-mat-flip.swapped": "Recount: rods go in the tens slot, cubes in the ones slot.",
    "place-value-mat-flip.wrong": "Count the tens first, then the ones.",
    "place-value-mat-flip.tens": "tens",
    "place-value-mat-flip.ones": "ones",
    "digit-value-detective.tensPlace": "A digit in the tens place is worth that many tens.",
    "digit-value-detective.onesPlace": "A digit in the ones place is worth just itself.",
    "digit-value-detective.tens": "tens place",
    "digit-value-detective.ones": "ones place",
    "swap-the-digits.unchanged": "The cards did not move. Swap the tens and ones.",
    "swap-the-digits.mixed": "Use the two digits of the number. Swap them.",
    "swap-the-digits.tensFirst": "Look at the tens place first: it counts most.",
    "swap-the-digits.same": "The same digit twice: swapping changes nothing.",
    "swap-the-digits.tens": "tens",
    "swap-the-digits.ones": "ones",
    "swap-the-digits.bigger": "bigger",
    "swap-the-digits.smaller": "smaller",
    "swap-the-digits.sameNumber": "the same",
    "bond-pairs-memory.needTwo": "A pair is two cards. Tap two cards that make the number.",
    "bond-pairs-memory.near": "Not quite. Count both cards together: how many more to make the number?",
    "swap-and-check-towers.zoneFirst": "first tower",
    "swap-and-check-towers.zoneSecond": "second tower",
    "swap-and-check-towers.slotFirst": "first number",
    "swap-and-check-towers.slotSecond": "second number",
    "swap-and-check-towers.slotTotal": "total",
    "swap-and-check-towers.order": "Build the first number first, then the second.",
    "swap-and-check-towers.bigFirst": "Start with the bigger number: build the bigger tower first.",
    "swap-and-check-towers.allCubes": "Use every cube. Same cubes, same total.",
    "swap-and-check-towers.unchanged": "The numbers did not swap. Put the second number first.",
    "swap-and-check-towers.total": "Swapping does not change the total. Check the total.",
    "friendly-pairs-trio.pairOnly": "Look for two numbers that make 10 first. Tap the pair.",
    "friendly-pairs-trio.find": "Look for two numbers that make 10 first.",
    "friendly-pairs-trio.off": "Close! Make tens first: pair the numbers that make 10, then add.",
    "three-dice-ten-hunt.pairOnly": "That is only two dice. Add the third die too.",
    "three-dice-ten-hunt.firstOnly": "Find the two dice that go together, then add the last die.",
    "three-dice-ten-hunt.off": "Close! Add the pair first, then the third die.",
    "three-kinds-of-minus.zoneGone": "taken away",
    "three-kinds-of-minus.notMoved": "Nothing was taken away yet. Drag the ones that leave.",
    "three-kinds-of-minus.oneOff": "Close! Take away exactly the number in the story.",
    "three-kinds-of-minus.left": "Take away: start with the whole, remove some, count what is left.",
    "three-kinds-of-minus.add": "This is a minus story. Do not add.",
    "three-kinds-of-minus.big": "That is one of the groups. Find how many more.",
    "three-kinds-of-minus.line": "Line them up and count the extra ones.",
    "three-kinds-of-minus.shown": "That is how many you can see. Count the hidden ones.",
    "three-kinds-of-minus.total": "That is all of them. Take away the ones you can see.",
    "difference-towers.zoneTall": "taller tower",
    "difference-towers.zoneShort": "shorter tower",
    "difference-towers.zoneGap": "the difference",
    "difference-towers.notMoved": "Line them up. The cubes sticking out are the difference.",
    "difference-towers.oneLeft": "One more cube sticks out. Move it too.",
    "difference-towers.tooMany": "Only the cubes sticking out go in the box.",
    "fact-family-houses.roomAddSmall": "small + big",
    "fact-family-houses.roomAddBig": "big + small",
    "fact-family-houses.roomSubBig": "total - big",
    "fact-family-houses.roomSubSmall": "total - small",
    "fact-family-houses.wrongRoom": "Adding goes in the add rooms, taking away in the others.",
    "fact-family-houses.order": "Same numbers, but check which one comes first.",
    "fact-family-houses.stay": "The three numbers stay in the family. Pick the sentence that uses them.",
    "tens-ones-blocks-add.zoneTens": "tens mat",
    "tens-ones-blocks-add.zoneOnes": "ones mat",
    "tens-ones-blocks-add.moreToAdd": "Some blocks are still in the pile. Add all you need.",
    "tens-ones-blocks-add.tooMany": "That is too many. Add only what the sum says.",
    "tens-ones-blocks-add.tensWithTens": "Tens go with tens, ones with ones.",
    "tens-ones-blocks-add.regroup": "10 ones make 1 ten. Trade them!",
    "tens-ones-blocks-add.forgot": "Do not forget the new ten.",
    "tens-then-ones-jump-line.tensOnly": "You jumped only the tens. Now jump the ones.",
    "tens-then-ones-jump-line.onesOnly": "Jump the tens first, then the ones.",
    "tens-then-ones-jump-line.tensAsOnes": "A jump of tens is 10 each time.",
    "tens-then-ones-jump-line.wrongWay": "Taking away: the number gets smaller.",
    "trade-ten-for-ones.zoneBox": "trade box",
    "trade-ten-for-ones.notTen": "Trade exactly ten ones for one ten.",
    "trade-ten-for-ones.noTrade": "10 ones make 1 ten. Trade them!",
    "trade-ten-for-ones.regroup": "10 ones make 1 ten. Trade them!",
    "trade-ten-for-ones.breakTen": "Not enough ones. Break a ten into 10 ones first.",
    "trade-ten-for-ones.flipped": "Take the small number away from the big one, ones from ones.",
    "trade-ten-for-ones.forgot": "Do not forget the ten you traded.",
    "sticker-sheet-groups.uneven": "Each group must have the same number.",
    "sticker-sheet-groups.undealt": "Put every sticker on a sheet.",
    "sticker-sheet-groups.sheet": "sheet",
    "array-turner.same": "Same dots, same total. Fill every spot.",
    "array-turner.turn": "Turn it: the rows become columns.",
    "array-turner.slotFirst": "first number",
    "array-turner.slotSecond": "second number",
    "array-turner.slotTotal": "total",
    "share-or-group-sort.sharing": "sharing between",
    "share-or-group-sort.grouping": "groups of",
    "share-or-group-sort.hint": "Sharing: how many in each? Grouping: how many groups?",
    "table-track-runner.step": "Each hop is the same size. Count the hops: 5, 10, 15.",
    "table-track-runner.oneMore": "One hop too many. Stop at the last landing.",
    "table-track-runner.oneShort": "One hop short. Make the last hop.",
    "table-track-runner.hopsOnly": "That is how many hops. Say where the runner lands.",
    "within-ten-flash-race.first": "That is only the first number. Put both numbers together.",
    "within-ten-flash-race.take": "Take away: start with the first number and take the second away.",
    "within-ten-flash-race.missing": "Count how many more you need to reach the total.",
    "within-ten-flash-race.off": "Close! Count the dots on the ten-frame again.",
    "count-on-dice-jump.startBig": "Start at the big number, then count on.",
    "count-on-dice-jump.countStart": "Do not count the start number. Count the hops after it.",
    "count-on-dice-jump.diceOnly": "That is the die. Start at the big number and hop that many.",
    "count-on-dice-jump.off": "Close! Hop one at a time from the start.",
    "make-ten-frames.zoneFrame": "ten-frame",
    "make-ten-frames.fillFirst": "Fill the frame to 10 first.",
    "make-ten-frames.notFull": "The frame is not full yet. Move more counters in.",
    "make-ten-frames.onlyTen": "That is the ten. Add the extra ones too.",
    "make-ten-frames.off": "Close! Make a ten first, then add the rest.",
    "double-mirror-dominoes.bothSides": "A double has the same on both sides.",
    "double-mirror-dominoes.halfShown": "That is one side only. A double has the same on both sides.",
    "double-mirror-dominoes.off": "Close! Both sides must be the same.",
    "double-mirror-dominoes.wholeShown": "That is the whole. A half is one of two equal parts.",
    "near-double-detective.zoneDouble": "the double",
    "near-double-detective.zoneExtra": "one more",
    "near-double-detective.doubleFirst": "Build the double first: the same number twice.",
    "near-double-detective.extraOne": "Put just one counter in the one-more tray.",
    "near-double-detective.onlyDouble": "That is only the double. Add one more.",
    "near-double-detective.biggerDouble": "That is the bigger double. Take one away.",
    "near-double-detective.off": "Close! Use a double and one more.",
    "think-add-to-subtract.zoneKnown": "the small number",
    "think-add-to-subtract.zoneGap": "the gap",
    "think-add-to-subtract.notMoved": "What do I add to the small number to reach the big one?",
    "think-add-to-subtract.oneLeft": "Not there yet. Keep adding until you reach the big number.",
    "think-add-to-subtract.stays": "The small number stays. Add on top of it.",
    "think-add-to-subtract.sentence": "Think: what do I add to the small number to reach the big one?",
    "think-add-to-subtract.off": "Close! Count up from the small number to the big one.",
    "subtract-through-ten.onesFirst": "Take off the ones first to reach 10.",
    "subtract-through-ten.extrasOnly": "That is only the first step. Take off the rest too.",
    "subtract-through-ten.allAtOnce": "That is the whole take away. Say how many are left, not how many go.",
    "subtract-through-ten.off": "Close! Go to 10 first, then take the rest.",
    "ten-lift-tower.onesStay": "Only the tens digit changes.",
    "ten-lift-tower.noChange": "Lift or drop one ten. The number changes by 10.",
    "ten-lift-tower.wrongWay": "Check the way: lifting a ten makes it more, dropping makes it less.",
    "ten-lift-tower.off": "Close! Change the tens by one.",
    "bridge-the-ten-hopscotch.hopTen": "Hop to the next ten first.",
    "bridge-the-ten-hopscotch.onlyTen": "That is only the first hop. Hop the rest too.",
    "bridge-the-ten-hopscotch.forgotTen": "You passed a ten. The tens digit goes up.",
    "bridge-the-ten-hopscotch.off": "Close! Count the hops after the ten.",
    "back-over-ten-hop.hopBack": "Hop back to the ten first.",
    "back-over-ten-hop.onlyTen": "That is only the first hop. Hop back the rest too.",
    "back-over-ten-hop.swapped": "Take the ones away from the ten, not the other way round.",
    "back-over-ten-hop.off": "Close! Count the hops after the ten.",
    "bridge-down-number-line.land": "Land on the ten, then jump again.",
    "bridge-down-number-line.order": "Land on the ten first, then jump again.",
    "bridge-down-number-line.wholeJump": "Split the jump in two. The first lands on the ten.",
    "bridge-down-number-line.landing": "Each jump ends on a landing number. Check them.",
    "bridge-down-number-line.slotStart": "start",
    "bridge-down-number-line.slotJump1": "first jump",
    "bridge-down-number-line.slotLand1": "lands on",
    "bridge-down-number-line.slotJump2": "second jump",
    "bridge-down-number-line.slotLand2": "lands on",
    "tens-twin-facts.twin": "3 ones + 4 ones, so 3 tens + 4 tens.",
    "tens-twin-facts.onesOnly": "That is the ones fact. The tens twin is ten times bigger.",
    "tens-twin-facts.stuck": "Do not join the numbers. Count tens: the fact gives how many tens.",
    "tens-twin-facts.off": "Close! Use the fact, then say it in tens.",
    "partition-and-jump.tensFirst": "Jump the tens first, then the ones.",
    "partition-and-jump.tensOnly": "You jumped only the tens. Now jump the ones.",
    "partition-and-jump.onesOnly": "You jumped only the ones. Jump the tens too.",
    "partition-and-jump.tensAsOnes": "A jump of tens is 10 each time.",
    "partition-and-jump.wrongWay": "Taking away: the number gets smaller.",
    "plus-or-minus-story-sort.zoneJoin": "+ join (more)",
    "plus-or-minus-story-sort.zoneTake": "- take away (fewer)",
    "plus-or-minus-story-sort.hint": "Joining makes more. Taking away makes fewer.",
    "plus-or-minus-story-sort.join0": "5 birds. 3 more come.",
    "plus-or-minus-story-sort.join1": "Mia has 4 stars. She gets 2 more.",
    "plus-or-minus-story-sort.join2": "6 ducks. 4 more swim in.",
    "plus-or-minus-story-sort.join3": "Leo has 7 marbles. He finds 3.",
    "plus-or-minus-story-sort.join4": "8 children play. 6 more join.",
    "plus-or-minus-story-sort.join5": "9 books. 4 more are added.",
    "plus-or-minus-story-sort.join6": "Sam picks 10 flowers, then 7 more.",
    "plus-or-minus-story-sort.join7": "11 cars. 3 more drive in.",
    "plus-or-minus-story-sort.take0": "7 cookies. 3 are eaten.",
    "plus-or-minus-story-sort.take1": "9 balloons. 4 fly away.",
    "plus-or-minus-story-sort.take2": "Tom has 8 sweets. He gives 2 away.",
    "plus-or-minus-story-sort.take3": "10 ducks. 6 swim away.",
    "plus-or-minus-story-sort.take4": "12 pencils. 5 are taken out.",
    "plus-or-minus-story-sort.take5": "Zoe has 14 stickers. She uses 6.",
    "plus-or-minus-story-sort.take6": "15 children on a bus. 8 get off.",
    "plus-or-minus-story-sort.take7": "11 fish. 4 move to another tank.",
    "plus-or-minus-story-sort.part0": "3 red cars and 4 blue cars.",
    "plus-or-minus-story-sort.part1": "8 girls and 7 boys.",
    "plus-or-minus-story-sort.part2": "5 green apples and 6 red apples.",
    "plus-or-minus-story-sort.part3": "9 cows and 5 sheep.",
    "plus-or-minus-story-sort.part4": "4 cats and 6 dogs.",
    "plus-or-minus-story-sort.part5": "7 red beads and 8 blue beads.",
    "plus-or-minus-story-sort.compare0": "Ben has 9 cards. Ella has 5.",
    "plus-or-minus-story-sort.compare1": "A red tower has 8 cubes. A blue one has 12.",
    "plus-or-minus-story-sort.compare2": "Kim has 10 shells. Raj has 7.",
    "plus-or-minus-story-sort.compare3": "14 boys and 9 girls.",
    "plus-or-minus-story-sort.compare4": "Nina has 13 stickers. Omar has 8.",
    "plus-or-minus-story-sort.compare5": "A dog has 4 toys. A cat has 11.",
    "story-type-detective.zoneJoin": "join",
    "story-type-detective.zoneTake": "take away",
    "story-type-detective.zonePart": "part and part make the whole",
    "story-type-detective.zoneCompare": "compare",
    "story-type-detective.hint": "Two groups that stay together make a whole. Something that changes joins or leaves. Comparing asks how many more.",
    "story-type-detective.join0": "5 birds. 3 more come.",
    "story-type-detective.join1": "Mia has 4 stars. She gets 2 more.",
    "story-type-detective.join2": "6 ducks. 4 more swim in.",
    "story-type-detective.join3": "Leo has 7 marbles. He finds 3.",
    "story-type-detective.join4": "8 children play. 6 more join.",
    "story-type-detective.join5": "9 books. 4 more are added.",
    "story-type-detective.join6": "Sam picks 10 flowers, then 7 more.",
    "story-type-detective.join7": "11 cars. 3 more drive in.",
    "story-type-detective.take0": "7 cookies. 3 are eaten.",
    "story-type-detective.take1": "9 balloons. 4 fly away.",
    "story-type-detective.take2": "Tom has 8 sweets. He gives 2 away.",
    "story-type-detective.take3": "10 ducks. 6 swim away.",
    "story-type-detective.take4": "12 pencils. 5 are taken out.",
    "story-type-detective.take5": "Zoe has 14 stickers. She uses 6.",
    "story-type-detective.take6": "15 children on a bus. 8 get off.",
    "story-type-detective.take7": "11 fish. 4 move to another tank.",
    "story-type-detective.part0": "3 red cars and 4 blue cars.",
    "story-type-detective.part1": "8 girls and 7 boys.",
    "story-type-detective.part2": "5 green apples and 6 red apples.",
    "story-type-detective.part3": "9 cows and 5 sheep.",
    "story-type-detective.part4": "4 cats and 6 dogs.",
    "story-type-detective.part5": "7 red beads and 8 blue beads.",
    "story-type-detective.compare0": "Ben has 9 cards. Ella has 5.",
    "story-type-detective.compare1": "A red tower has 8 cubes. A blue one has 12.",
    "story-type-detective.compare2": "Kim has 10 shells. Raj has 7.",
    "story-type-detective.compare3": "14 boys and 9 girls.",
    "story-type-detective.compare4": "Nina has 13 stickers. Omar has 8.",
    "story-type-detective.compare5": "A dog has 4 toys. A cat has 11.",
    "hidden-number-stories.zoneCup": "under the cup",
    "hidden-number-stories.zoneKnown": "outside the cup",
    "hidden-number-stories.zonePile": "spare counters",
    "hidden-number-stories.tooFew": "The story does not balance yet. Put more under the cup.",
    "hidden-number-stories.tooMany": "That is too many. Try fewer under the cup.",
    "cube-bar-story.zoneOne": "first part",
    "cube-bar-story.zoneTwo": "second part",
    "cube-bar-story.zonePile": "cubes",
    "cube-bar-story.tooFew": "The bar should show the total. Add cubes to this part.",
    "cube-bar-story.tooMany": "The bar is too long. Take cubes off this part.",
    "story-to-sentence-match.sign": "Join means plus. Take away means minus.",
    "story-to-sentence-match.order": "Read the story again. Which number comes first?",
    "story-to-sentence-match.total": "The total goes after the equals sign.",
    "story-to-sentence-match.hidden": "The number you do not know goes in the empty place.",
    "tell-how-you-know.start": "First we start with the number we have.",
    "tell-how-you-know.order": "Tell it in order: start, then add or take, then the answer.",
    "tell-how-you-know.spare": "One card does not belong to this story. Leave it out.",
    "explain-it-to-the-puppet.count": "Count the counters again, one by one.",
    "explain-it-to-the-puppet.puppet": "The puppet counted wrong. Count every counter once.",
    "explain-it-to-the-puppet.sign": "Check the sign: joining is plus, taking away is minus.",
    "spot-the-wrong-answer.countBack": "Count back again to check the answer.",
    "spot-the-wrong-answer.swap": "Swap the numbers: the total must be the same.",
    "spot-the-wrong-answer.draw": "Draw it and count again to check.",
    "spot-the-wrong-answer.puppet": "That is the puppet's answer. It is not right. Check again.",
    "mystery-rule-sort.groupA": "like the first example",
    "mystery-rule-sort.groupB": "like the second example",
    "mystery-rule-sort.other": "other",
    "mystery-rule-sort.common": "What do the two examples have in common? Look for the same colour, shape or kind.",
    "carroll-table-fill.redCircle": "red and round",
    "carroll-table-fill.blueCircle": "blue and round",
    "carroll-table-fill.redSquare": "red and square",
    "carroll-table-fill.blueSquare": "blue and square",
    "carroll-table-fill.none": "no cell fits",
    "carroll-table-fill.animalFly": "animal that flies",
    "carroll-table-fill.animalWalk": "animal that does not fly",
    "carroll-table-fill.thingFly": "not an animal, flies",
    "carroll-table-fill.thingGround": "not an animal, does not fly",
    "carroll-table-fill.row": "Check the row and the column. Both words must be true for the item.",
    "venn-hoops-sort.both": "in both hoops",
    "venn-hoops-sort.outside": "in neither hoop",
    "venn-hoops-sort.hoopA": "first hoop",
    "venn-hoops-sort.hoopB": "second hoop",
    "venn-hoops-sort.s1a": "has wings only",
    "venn-hoops-sort.s1b": "is a pet only",
    "venn-hoops-sort.s2a": "yellow only",
    "venn-hoops-sort.s2b": "is a fruit only",
    "venn-hoops-sort.s3a": "lives in water only",
    "venn-hoops-sort.s3b": "can fly only",
    "venn-hoops-sort.s4a": "round only",
    "venn-hoops-sort.s4b": "red only",
    "venn-hoops-sort.animals": "animals",
    "venn-hoops-sort.food": "food",
    "venn-hoops-sort.vehicles": "vehicles",
    "venn-hoops-sort.hint": "Not here. Does it fit one hoop, both hoops, or neither?",
    "pictogram-build.apples": "apples",
    "pictogram-build.bananas": "bananas",
    "pictogram-build.pears": "pears",
    "pictogram-build.grapes": "grapes",
    "pictogram-build.hint": "One picture for each one, in the column of its kind.",
    "block-graph-stack.zonePile": "box of blocks",
    "block-graph-stack.red": "red votes",
    "block-graph-stack.blue": "blue votes",
    "block-graph-stack.green": "green votes",
    "block-graph-stack.yellow": "yellow votes",
    "block-graph-stack.same": "Same number of blocks as votes. Count each column again.",
    "block-graph-stack.fewest": "The fewest is the shortest column.",
    "more-or-fewer-detective.pair": "Pair them off one for one. The extras are how many more.",
    "more-or-fewer-detective.leftover": "Count the ones left over after pairing.",
    "more-or-fewer-detective.fewer": "Fewer means the smaller group. Pair them to see how many fewer.",
    "bag-of-colours-guess.most": "Most likely does not mean always. The colour with the most in the bag comes out most often.",
    "bag-of-colours-guess.close": "Close! Count each colour in the bag and pick the biggest group.",
    "left-right-simon.left": "left",
    "left-right-simon.right": "right",
    "left-right-simon.leftHand": "Your left hand is the one that makes an L with the thumb and finger.",
    "left-right-simon.swap": "Check Simon's call again: this one is the other hand.",
    "left-right-simon.order": "Simon's calls go in order. Listen to the first one, then the next.",
    "follow-my-steps.back": "Back goes the other way. Count the steps backwards.",
    "follow-my-steps.short": "Not far enough. Count the steps again.",
    "follow-my-steps.far": "One step too many. Stop sooner.",
    "turn-the-puppet.quarterRight": "quarter turn right",
    "turn-the-puppet.quarterLeft": "quarter turn left",
    "turn-the-puppet.half": "half turn",
    "turn-the-puppet.quarter": "A quarter turn is one corner. A half turn is two corners.",
    "turn-the-puppet.direction": "Check which way the puppet turns: right or left.",
    "g1-route-robot-grid.short": "The robot stops before the token. Add a card.",
    "g1-route-robot-grid.far": "The robot goes past the token. Take a card out.",
    "g1-route-robot-grid.turn": "Check each arrow: does it go the way you want?",
    "floor-robot-obstacle-course.rock": "Boing! A rock is in the way. Go around it.",
    "floor-robot-obstacle-course.short": "The robot has not reached the token yet. Add a card.",
    "floor-robot-obstacle-course.far": "The robot went past the token. Take a card out.",
    "classroom-plan-hunt.two": "Read both clues. The spot must fit both.",
    "classroom-plan-hunt.three": "Read all three clues. The spot must fit every one.",
    "classroom-plan-hunt.next": "Next to means right beside it, touching its side.",
    "classroom-plan-hunt.above": "Above means straight up from it, in the same column.",
    "classroom-plan-hunt.below": "Below means straight down from it, in the same column.",
    "shape-name-hunt.ovalDecoy": "That one is an oval, stretched out. A circle is round all over.",
    "shape-name-hunt.sides": "That one has 4 sides. Count again!",
    "tilted-shape-sort.circle": "circle",
    "tilted-shape-sort.square": "square",
    "tilted-shape-sort.triangle": "triangle",
    "tilted-shape-sort.rect": "rectangle",
    "tilted-shape-sort.turn": "Turning a shape does not change it. Count its sides and corners.",
    "tilted-shape-sort.stretch": "Stretched or squashed, a shape keeps its name. Count its sides.",
    "what-makes-a-triangle.exactly": "A triangle has exactly 3 sides and 3 corners.",
    "what-makes-a-triangle.gap": "This shape has a gap or a flat top. Close it up: a triangle has 3 sides.",
    "sides-and-corners-count.match": "Count the sides. Sides and corners always match.",
    "mystery-solid-bag.sphere": "sphere",
    "mystery-solid-bag.cube": "cube",
    "mystery-solid-bag.cuboid": "box (cuboid)",
    "mystery-solid-bag.cylinder": "cylinder",
    "mystery-solid-bag.cone": "cone",
    "mystery-solid-bag.pyramid": "pyramid",
    "shape-scavenger-hunt.flat": "That one is flat, like a drawing. A solid shape can be held.",
    "tangram-house.noFit": "It does not fit there. Turn it around and try again.",
    "dot-paper-twin.count": "Count across, then up, from the corner to each dot.",
    "dot-paper-twin.extra": "One dot is in a different place from the model.",
    "dot-paper-twin.missing": "A dot is missing. Look at the model.",
    "dot-paper-twin.flipped": "Your figure is flipped. Check which way the model points.",
    "curved-or-straight-sort.zoneStraight": "straight",
    "curved-or-straight-sort.zoneCurved": "curved",
    "curved-or-straight-sort.bends": "If it bends, it is curved. If you can lay a ruler along it, it is straight.",
    "coin-snap.look": "Look at the number on each coin. The same number means the same value.",
    "coin-snap.shape": "Same shape, but the numbers are different, so the coins are not the same.",
    "coin-snap.same": "These two say the same number, so SNAP!",
    "coin-value-sort.value": "A coin is worth the number printed on it.",
    "coin-value-sort.shelf1": "worth 1",
    "coin-value-sort.shelf2": "worth 2",
    "coin-value-sort.shelf5": "worth 5",
    "coin-value-sort.shelf10": "worth 10",
    "coin-value-sort.shelf20": "worth 20",
    "coin-value-sort.shelf50": "worth 50",
    "coin-swap-shop.notEqual": "These do not add up to the same value.",
    "coin-swap-shop.count": "Add up the coins you give. Do they make the same as the one you swap?",
    "count-the-fives-purse.skip": "Count in steps of the coin's value. For 5s: 5, 10, 15.",
    "count-the-fives-purse.missed": "A coin was skipped. Tap every coin once.",
    "coin-row-race.gap": "Not there yet: the row needs one more coin.",
    "coin-row-race.over": "One coin too many. Take a coin back.",
    "coin-row-race.zonePile": "coin box",
    "coin-row-race.zoneRow": "the row",
    "coin-row-race.coin": "A bigger coin needs fewer coins to reach the target.",
    "purse-total-puzzle.big": "Start with the big coin, then count on.",
    "purse-total-puzzle.total": "Add the coins again, big one first, to find the total.",
    "purse-total-puzzle.spare": "One coin is not in this purse. Leave it out.",
    "purse-total-puzzle.slotTotal": "total",
    "corner-shop-pay.short": "You have not paid enough yet. Add another coin.",
    "corner-shop-pay.over": "That is too much. Pay exactly the price.",
    "corner-shop-pay.slotCounter": "counter",
    "purse-or-price.zoneBuy": "I can buy it",
    "purse-or-price.zoneNo": "not enough",
    "purse-or-price.compare": "Compare your purse with the price. Is it as much or more?",
    "enough-or-short.zoneEnough": "enough",
    "enough-or-short.zoneShort": "short",
    "enough-or-short.short": "The customer has less than the price. Count how many more are needed.",
    "enough-or-short.equal": "Having exactly the price is enough.",
    "enough-or-short.more": "Take the smaller amount away from the price to find how much more.",
    "set-the-clock-hour.shortHand": "The short hand tells the hour.",
    "set-the-clock-hour.longHand": "On the hour the long hand points straight up at 12.",
    "set-the-clock-hour.swapped": "The hands are the wrong way round. The short hand is for the hour.",
    "half-past-clock-set.halfway": "At half past, the short hand is halfway between two numbers.",
    "half-past-clock-set.six": "At half past, the long hand points to the 6.",
    "half-past-clock-set.swapped": "The hands are the wrong way round. The long hand is for the minutes.",
    "half-past-clock-set.nextHour": "At half past 3, the short hand has passed the 3 but not reached the 4.",
    "hour-or-half-sort.zoneOclock": "o'clock",
    "hour-or-half-sort.zoneHalf": "half past",
    "hour-or-half-sort.minute": "Minute hand on 12 is o'clock. Minute hand on 6 is half past.",
    "clock-match-snap.noMatch": "Those do not match. Look at the long hand, then the short hand.",
    "digital-twin-writer.halfPast": "Half past is :30, with the long hand on the 6.",
    "digital-twin-writer.onHour": "On the hour the digits end in :00.",
    "digital-twin-writer.hourHand": "The short hand tells the hour, before the colon.",
    "digital-twin-writer.swapped": "You swapped the hands. The long hand gives the minutes.",
    "race-the-sand-timer.stillGoing": "That one was still going, so it takes longer.",
    "race-the-sand-timer.shorter": "Look at the one that finished first: it takes less time.",
    "race-the-sand-timer.order": "Play each one. The one that stops first takes the least time.",
    "race-the-sand-timer.shortest": "takes least time",
    "race-the-sand-timer.longest": "takes most time",
    "seconds-minutes-hours-sort.zoneSeconds": "seconds",
    "seconds-minutes-hours-sort.zoneMinutes": "minutes",
    "seconds-minutes-hours-sort.zoneHours": "hours",
    "seconds-minutes-hours-sort.hint": "A clap takes seconds, brushing teeth takes minutes, a film takes hours.",
    "how-long-does-it-take.unitSeconds": "seconds",
    "how-long-does-it-take.unitMinutes": "minutes",
    "how-long-does-it-take.unitHours": "hours",
    "how-long-does-it-take.hint": "Press Play and watch: short things take seconds, longer ones minutes, the longest hours.",
    "days-of-week-order.start": "The week starts on Monday.",
    "days-of-week-order.after0": "After Monday comes Tuesday.",
    "days-of-week-order.after1": "After Tuesday comes Wednesday.",
    "days-of-week-order.after2": "After Wednesday comes Thursday.",
    "days-of-week-order.after3": "After Thursday comes Friday.",
    "days-of-week-order.after4": "After Friday comes Saturday.",
    "days-of-week-order.after5": "After Saturday comes Sunday.",
    "days-of-week-order.after6": "After Sunday comes Monday.",
    "yesterday-today-tomorrow.today": "Today is the day with the sun.",
    "yesterday-today-tomorrow.yesterday": "Yesterday is the day before today.",
    "yesterday-today-tomorrow.tomorrow": "Tomorrow is the day after today.",
    "yesterday-today-tomorrow.wrap": "After Sunday a new week begins with Monday.",
    "year-wheel-builder.month0": "January",
    "year-wheel-builder.month1": "February",
    "year-wheel-builder.month2": "March",
    "year-wheel-builder.month3": "April",
    "year-wheel-builder.month4": "May",
    "year-wheel-builder.month5": "June",
    "year-wheel-builder.month6": "July",
    "year-wheel-builder.month7": "August",
    "year-wheel-builder.month8": "September",
    "year-wheel-builder.month9": "October",
    "year-wheel-builder.month10": "November",
    "year-wheel-builder.month11": "December",
    "year-wheel-builder.winter": "Winter",
    "year-wheel-builder.spring": "Spring",
    "year-wheel-builder.summer": "Summer",
    "year-wheel-builder.autumn": "Autumn",
    "year-wheel-builder.after0": "After January comes February.",
    "year-wheel-builder.after1": "After February comes March.",
    "year-wheel-builder.after2": "After March comes April.",
    "year-wheel-builder.after3": "After April comes May.",
    "year-wheel-builder.after4": "After May comes June.",
    "year-wheel-builder.after5": "After June comes July.",
    "year-wheel-builder.after6": "After July comes August.",
    "year-wheel-builder.after7": "After August comes September.",
    "year-wheel-builder.after8": "After September comes October.",
    "year-wheel-builder.after9": "After October comes November.",
    "year-wheel-builder.after10": "After November comes December.",
    "year-wheel-builder.after11": "After December comes January.",
    "year-wheel-builder.seasons": "The seasons go round: winter, spring, summer, autumn.",
    "g1-compare-order-length.shortest": "shortest",
    "g1-compare-order-length.longest": "longest",
    "g1-compare-order-length.baseline": "Start at the same line, then compare where each one ends.",
    "g1-compare-order-length.swapped": "Two are the wrong way round. Compare the neighbours again.",
    "g1-compare-order-length.arrow": "Check the labels: shortest goes at one end, longest at the other.",
    "string-stick-compare.carry": "Use the string to carry the length from one to the other.",
    "string-stick-compare.start": "Check where each one starts. Line up the starts first.",
    "fit-through-the-door.sticksOut": "Too long: it sticks out of the door.",
    "fit-through-the-door.gap": "There is a gap, so it is shorter than the door.",
    "lay-it-end-to-end.zoneTray": "along the object",
    "lay-it-end-to-end.zonePile": "box of clips",
    "lay-it-end-to-end.gap": "There is still a gap. Lay one more clip, with no gaps and no overlaps.",
    "lay-it-end-to-end.overlap": "Too many: the clips overlap the end. No gaps, no overlaps.",
    "lay-it-end-to-end.bigger": "A bigger clip is longer, so you need fewer of them.",
    "g1-nonstandard-units.count": "Count the units, not the marks between them.",
    "g1-nonstandard-units.biggerUnit": "The longer the unit, the fewer you need.",
    "gaps-and-overlaps-error-hunt.look": "Is there a gap or an overlap? Look at where each clip starts.",
    "gaps-and-overlaps-error-hunt.fine": "That one is placed well. Look for a gap or an overlap.",
    "gaps-and-overlaps-error-hunt.missed": "There is another mistake. Look again.",
    "g1-mass-balance.down": "The side that goes down is heavier. Big is not always heavy.",
    "g1-mass-balance.order": "Compare two at a time on the balance, then line them up.",
    "cubes-to-balance.zoneObject": "the object",
    "cubes-to-balance.zonePan": "cube pan",
    "cubes-to-balance.zonePile": "box of cubes",
    "cubes-to-balance.tooFew": "The cube pan is still higher. Keep adding until the pans are level.",
    "cubes-to-balance.tooMany": "Now the cube pan is lower. Take a cube off.",
    "cubes-to-balance.difference": "Take the smaller number of cubes from the bigger one.",
    "how-many-cubes-weigh.count": "Level means the same. Count the cubes on the pan.",
    "how-many-cubes-weigh.heavier": "The one that needs more cubes to balance is heavier.",
    "g1-capacity-pouring.tall": "Tall is not always more. Pour and see!",
    "g1-capacity-pouring.pour": "Pour one into the other to see which holds more.",
    "g1-capacity-pouring.cups": "Count how many cups fill it. More cups means it holds more.",
    "full-half-empty-fill.empty": "empty",
    "full-half-empty-fill.full": "full",
    "full-half-empty-fill.half": "half full",
    "full-half-empty-fill.less": "less than half",
    "full-half-empty-fill.more": "more than half",
    "full-half-empty-fill.middle": "Half means the water reaches the middle.",
    "full-half-empty-fill.top": "Full means the water reaches the top. Empty means no water.",
    "balance-the-scale.zoneRight": "right pan",
    "balance-the-scale.zoneLeft": "left pan",
    "balance-the-scale.zonePile": "spare counters",
    "balance-the-scale.addMore": "Both sides need to be the same. Add more here.",
    "balance-the-scale.tooMany": "Now this side has too many. Take some back.",
    "balance-the-scale.untouched": "The pans do not match yet. Move counters until they are level.",
    "true-or-false-sentences.zoneTrue": "true",
    "true-or-false-sentences.zoneFalse": "false",
    "true-or-false-sentences.sides": "Work out both sides. If they are the same, it is true.",
    "equation-sorter.zoneRight": "right side",
    "equation-sorter.zoneLeft": "left side",
    "equation-sorter.zonePile": "spare counters",
    "equation-sorter.more": "One side has more. Add or take away counters to match.",
    "equation-sorter.fewer": "Now the other side has more. Check both sides again.",
    "equation-sorter.same": "The sentence is still false. The two sides must be equal.",
    "mystery-box-sums.zoneBox": "mystery box",
    "mystery-box-sums.zoneKnown": "the number we know",
    "mystery-box-sums.zoneKnownB": "the other number we know",
    "mystery-box-sums.zonePile": "spare counters",
    "mystery-box-sums.tooFew": "The parts do not make the total yet. Put more in the box.",
    "mystery-box-sums.tooMany": "That makes more than the total. Take some out of the box.",
    "hidden-start-puzzles.zoneStart": "hidden start pile",
    "hidden-start-puzzles.zoneTaken": "taken away",
    "hidden-start-puzzles.zoneLeft": "left over",
    "hidden-start-puzzles.zonePile": "spare counters",
    "hidden-start-puzzles.check": "Check it: take the away counters off your pile. Does the same number stay?",
    "hidden-start-puzzles.takeAway": "The start pile is the counters taken away plus the ones left.",
    "pattern-train-builder.repeat": "Look at what repeats. Say the pattern from the start.",
    "pattern-train-builder.swapped": "These two wagons are in the wrong places. Say the pattern again.",
    "pattern-detective.jump": "Check the jump from one number to the next. It is the same each time.",
    "pattern-detective.back": "The numbers go down by the same amount each time.",
    "rule-machine-peek.rule": "Look at a pair that went through: what happened to the number?",
    "rule-machine-peek.sameRule": "The machine does the same thing to every number.",
    "growing-tile-staircase.zoneNext": "next step",
    "growing-tile-staircase.zonePile": "spare tiles",
    "growing-tile-staircase.grow": "Look at how many tiles each step adds. Add the same again.",
    "growing-tile-staircase.tooFew": "The step needs more tiles to match the pattern.",
    "growing-tile-staircase.tooMany": "That is too many tiles for this step.",
    "next-shape-builder.grow": "Each shape grows by the same amount. Count the squares in the shape before.",
    "next-shape-builder.extra": "One painted square does not belong. Check the shape again.",
    "next-shape-builder.missing": "A square is missing from the new shape.",
    "next-shape-builder.same": "That is the shape before. The new one is bigger.",
    "shape-splitter.line.vertical": "straight down the middle",
    "shape-splitter.line.horizontal": "straight across the middle",
    "shape-splitter.line.diagonalUp": "corner to corner, rising",
    "shape-splitter.line.diagonalDown": "corner to corner, falling",
    "shape-splitter.line.offLeft": "near the left edge",
    "shape-splitter.line.offTop": "near the top edge",
    "shape-splitter.unequal": "That cut makes parts of different sizes. Equal shares must be the same size.",
    "shape-splitter.zoneEqual": "equal parts",
    "shape-splitter.zoneNot": "not equal",
    "shape-splitter.look": "Look at the parts: are they all the same size?",
    "same-share-different-shape.zoneHalves": "halves",
    "same-share-different-shape.zoneQuarters": "quarters",
    "same-share-different-shape.zoneThirds": "thirds",
    "same-share-different-shape.count": "Count the parts: 2 parts are halves, 3 are thirds, 4 are quarters.",
    "fraction-card-match.noMatch": "Those two do not match. Count the shaded parts and all the parts.",
    "shade-three-quarters.zoneLeft": "not shaded",
    "shade-three-quarters.zoneShaded": "shaded",
    "shade-three-quarters.tooFew": "Shade more parts. The shape has 4 parts in all.",
    "shade-three-quarters.tooMany": "That is too many. Count the shaded parts again.",
    "shade-three-quarters.left": "3 of the 4 parts shaded leaves 1 part not shaded.",
    "fraction-pizza-orders.zonePlate": "the order",
    "fraction-pizza-orders.zoneOne": "wants one quarter",
    "fraction-pizza-orders.zoneHalf": "wants a half",
    "fraction-pizza-orders.zoneThree": "wants three quarters",
    "fraction-pizza-orders.tooFew": "Add more quarter slices. The order is not full yet.",
    "fraction-pizza-orders.tooMany": "That is more than the order. Take a slice back.",
    "fraction-pizza-orders.left": "Serve every customer exactly what they asked for.",
    "two-quarters-make-a-half.zoneHalf": "covers one half",
    "two-quarters-make-a-half.zoneIn": "in the half",
    "two-quarters-make-a-half.zoneOut": "keep out",
    "two-quarters-make-a-half.tooFew": "There is still a gap. Add another quarter.",
    "two-quarters-make-a-half.tooMany": "These overlap. 2 quarters fit into 1 half.",
    "two-quarters-make-a-half.onlyQuarters": "Only quarters fit: two of them cover the half.",
    "fold-and-compare.line.vertical": "straight down the middle",
    "fold-and-compare.line.horizontal": "straight across the middle",
    "fold-and-compare.line.diagonalUp": "corner to corner, rising",
    "fold-and-compare.line.diagonalDown": "corner to corner, falling",
    "fold-and-compare.line.offLeft": "near the left edge",
    "fold-and-compare.line.offTop": "near the top edge",
    "fold-and-compare.halfEdges": "The edges do not meet. Fold so both parts are the same size.",
    "fold-and-compare.quarterLines": "Two folds make quarters only when both go through the middle.",
    "fold-and-compare.same": "2 quarters cover the same space as 1 half.",
    "fair-halves-sort.zoneA": "plate one",
    "fair-halves-sort.zoneB": "plate two",
    "fair-halves-sort.zoneNo": "cannot share fairly",
    "fair-halves-sort.moveOne": "One plate has more. Move one across.",
    "fair-halves-sort.odd": "There is one left over, so it cannot be shared fairly.",
    "fair-halves-sort.even": "These can be shared fairly. Put the same on both plates.",
    "fair-halves-sort.all": "Move every item to a plate.",
    "quarter-the-cubes.zoneTray": "tray",
    "quarter-the-cubes.unequal": "The trays need the same number of cubes.",
    "quarter-the-cubes.all": "Put every cube in a tray.",
    "quarter-the-cubes.fraction": "A quarter is one of 4 equal trays.",
    "quarter-the-cubes.third": "A third is one of 3 equal trays.",
    "count-the-halves-hop.same": "Each hop is the same size. Count the hops: half, whole, one and a half.",
    "count-the-halves-hop.quarters": "Each hop is a quarter. Four quarters make one whole.",
    "count-the-halves-hop.order": "The numbers grow the further the frog hops.",
    "odd-even-pairing-trains.zoneSeats": "seats in pairs",
    "odd-even-pairing-trains.zoneStanding": "standing alone",
    "odd-even-pairing-trains.lone": "One is left over, so it is odd.",
    "odd-even-pairing-trains.none": "Nobody is left over, so it is even.",
    "odd-even-pairing-trains.twoSeats": "A carriage seat holds exactly two passengers.",
    "odd-even-pairing-trains.finish": "Put every passenger in a seat or leave one standing.",
    "pair-up-party.zoneFloor": "dance pairs",
    "pair-up-party.zoneOut": "left out",
    "pair-up-party.zoneEven": "even floor",
    "pair-up-party.zoneOdd": "odd floor",
    "pair-up-party.lone": "Someone has no partner, so it is odd.",
    "pair-up-party.none": "Everyone has a partner, so it is even.",
    "pair-up-party.twoEach": "A dance pair is exactly two guests.",
    "pair-up-party.sort": "Pairs with nobody left means even. One left means odd.",
    "hundred-square-patterns.wrongSet": "Look at the last digit: 0, 2, 4, 6 and 8 are even, 1, 3, 5, 7 and 9 are odd.",
    "hundred-square-patterns.extra": "One painted number does not belong. Check its last digit.",
    "hundred-square-patterns.missing": "A number is still unpainted. Look at every last digit.",
    "last-digit-sorter.zoneEven": "even",
    "last-digit-sorter.zoneOdd": "odd",
    "last-digit-sorter.lens": "Look only at the last digit: 0, 2, 4, 6, 8 is even, 1, 3, 5, 7, 9 is odd.",
    "last-digit-sorter.digit0": "A number that ends in 0 is even.",
    "last-digit-sorter.digit1": "A number that ends in 1 is odd.",
    "last-digit-sorter.digit2": "A number that ends in 2 is even.",
    "last-digit-sorter.digit3": "A number that ends in 3 is odd.",
    "last-digit-sorter.digit4": "A number that ends in 4 is even.",
    "last-digit-sorter.digit5": "A number that ends in 5 is odd.",
    "last-digit-sorter.digit6": "A number that ends in 6 is even.",
    "last-digit-sorter.digit7": "A number that ends in 7 is odd.",
    "last-digit-sorter.digit8": "A number that ends in 8 is even.",
    "last-digit-sorter.digit9": "A number that ends in 9 is odd.",
    "double-it-split.zoneA": "first half",
    "double-it-split.zoneB": "second half",
    "double-it-split.zoneNo": "no equal split",
    "double-it-split.unequal": "The two groups must be the same size.",
    "double-it-split.oddNoHalves": "This number is odd. There are no equal halves, so one is left over.",
    "double-it-split.evenSplits": "An even number splits into two equal groups with none left.",
    "double-it-split.all": "Move every counter into a group.",
    "double-it-split.doubleEven": "A double is two equal groups, so it is always even.",
    "oneMoreLess.hint.same": "That is the same number. One more, or one less, makes a different number.",
    "oneMoreLess.hint.wrongWay": "Check the way: more means one extra, less means one gone.",
    "oneMoreLess.hint.tooFar": "That is too far. It is only one step: count again.",
    "jar-guess.zone.jar": "Jar",
    "jar-guess.zone.counted": "Counted",
    "jar-guess.close": "Close! Keep counting them out together and see how near you were.",
    "mirror-doubles.zone.left": "Left wing",
    "mirror-doubles.zone.right": "Right wing",
    "mirror-doubles.match": "The wings must match: the same number of dots on both.",
    "mirror-doubles.count": "Count both wings. Do they have the same?",
    "mirror-halves.zone.wing": "Wing",
    "mirror-halves.zone.whole": "Whole",
    "mirror-halves.whole": "That is the whole. The half is just one wing.",
    "two-plates-halves.moveOne": "One plate has more. Move one over.",
    "quick-twenty.zone.answer": "Answer",
    "quick-twenty.calm": "No rush. Look at the dots and try again.",
    "fact-flash-cards.dots": "Count the dots on the card again.",
    "fact-flash-cards.later": "That is fine. This card will come back later.",
    "draw-the-story.zone.drawing": "Drawing",
    "draw-the-story.zone.marks": "Marks",
    "draw-the-story.leftOut": "You left out part of the story. Read it again.",
    "draw-the-story.distractor": "Only the things in the question count.",
    "sentence-builder.sign": "Check the sign. Do some come, or do some go?",
    "sentence-builder.total": "Check the total. Count the story again.",
    "five-fact-fishing.back": "Those fish do not make the pond number. They swim back.",
    "bridge-to-twenty.zone.frame": "Ten-frame",
    "bridge-to-twenty.zone.hops": "Hops",
    "bridge-to-twenty.zone.more": "Still to add",
    "bridge-to-twenty.keepHopping": "Keep hopping: there are more to add past ten.",
    "teen-train.zone.train": "Train",
    "teen-train.zone.depot": "Depot",
    "teen-train.ten": "The train starts with a full ten. The ten is the first digit.",
    "fair-or-not-plates.zone.left": "Left over",
    "fair-or-not-plates.larger": "That plate has more. Move one over.",
    "equal-groups-bags.mismatch": "One bag has a different number. Make every bag match.",
    "groups-of-snap.odd": "That group does not hold the same number.",
    "groups-of-snap.missed": "You missed a group that matches.",
    "jar-guess.recount": "Not quite. Count again and try once more.",
    "mirror-halves.recount": "Not quite. Count again and try once more.",
    "two-plates-halves.recount": "Not quite. Count again and try once more.",
    "draw-the-story.recount": "Not quite. Count again and try once more.",
    "bridge-to-twenty.recount": "Not quite. Count again and try once more.",
    "teen-train.recount": "Not quite. Count again and try once more.",
    "fair-or-not-plates.recount": "Not quite. Count again and try once more.",
    "sentence-builder.order": "Check the order of the tiles: read the sentence out loud.",
    "slotOrder.houses.alreadyHere": "That house is already here.",
    "slotOrder.houses.countAlong": "Count along the street, one house at a time.",
    "slotOrder.houses.direction": "Before is back, after is ahead.",
    "slotOrder.slot.first": "First",
    "slotOrder.slot.next": "Next",
    "slotOrder.slot.then": "Then",
    "slotOrder.slot.tens": "Tens",
    "slotOrder.slot.units": "Ones",
    "slotOrder.numeral.tensFirst": "We write the tens first, just like we say it. Try again.",
    "slotOrder.numeral.lookAlike": "Look closely at that digit: it looks like another one. Try again.",
    "slotOrder.slot.last": "Last",
    "slotOrder.routine.startFirst": "Start with what happens first.",
    "slotOrder.routine.thinkAgain": "Think again: what is first, next and last?",
    "slotOrder.routine.notThis": "That picture is not part of this story.",
    "slotOrder.routine.endFirst": "The end of the story cannot come first.",
    "slotOrder.step.wake.1": "Wake up",
    "slotOrder.step.wake.2": "Eat breakfast",
    "slotOrder.step.wake.3": "Take the bus",
    "slotOrder.step.wake.4": "Go to school",
    "slotOrder.step.bed.1": "Have a bath",
    "slotOrder.step.bed.2": "Put on pyjamas",
    "slotOrder.step.bed.3": "Sleep",
    "slotOrder.step.plant.1": "Plant a seed",
    "slotOrder.step.plant.2": "Water it",
    "slotOrder.step.plant.3": "Give it sun",
    "slotOrder.step.plant.4": "See the flower",
    "slotOrder.step.cook.1": "Chop",
    "slotOrder.step.cook.2": "Cook",
    "slotOrder.step.cook.3": "Eat",
    "slotOrder.step.cook.4": "Wash up",
    "slotOrder.step.teeth.1": "Wash hands",
    "slotOrder.step.teeth.2": "Eat a snack",
    "slotOrder.step.teeth.3": "Brush teeth",
    "slotOrder.step.park.1": "Put on a coat",
    "slotOrder.step.park.2": "Go outside",
    "slotOrder.step.park.3": "Play at the park",
    "slotOrder.step.dress.1": "Put on a shirt",
    "slotOrder.step.dress.2": "Put on trousers",
    "slotOrder.step.dress.3": "Put on shoes",
    "slotOrder.step.tidy.1": "Play with toys",
    "slotOrder.step.tidy.2": "Tidy up",
    "slotOrder.step.tidy.3": "Clean room",
    "slotOrder.step.sandwich.1": "Take bread",
    "slotOrder.step.sandwich.2": "Add cheese",
    "slotOrder.step.sandwich.3": "Eat the sandwich",
    "slotOrder.step.bus.1": "Wait at the stop",
    "slotOrder.step.bus.2": "Ride the bus",
    "slotOrder.step.bus.3": "Press the bell",
    "slotOrder.step.bus.4": "Arrive",
    "slotOrder.step.paint.1": "Paint",
    "slotOrder.step.paint.2": "Let it dry",
    "slotOrder.step.paint.3": "Hang it up",
    "slotOrder.step.party.1": "Light the candles",
    "slotOrder.step.party.2": "Sing",
    "slotOrder.step.party.3": "Eat the cake",
    "slotOrder.zone.day": "Day",
    "slotOrder.zone.night": "Night",
    "slotOrder.zone.morning": "Morning",
    "slotOrder.zone.afternoon": "Afternoon",
    "slotOrder.zone.evening": "Evening",
    "slotOrder.sky.look": "Look at the sky. Is the sun up?",
    "shapeBoard.cue.sphere": "A sphere is round all over, like a ball.",
    "shapeBoard.cue.cube": "A cube has 6 flat faces, all squares.",
    "shapeBoard.cue.cylinder": "A cylinder has two flat round ends.",
    "shapeBoard.cue.cone": "A cone has one point and a flat round bottom.",
    "shapeBoard.cue.cuboid": "A cuboid is a box: 6 flat faces, some long, some short.",
    "shapeBoard.bin.flat": "Flat",
    "shapeBoard.bin.solid": "Solid",
    "shapeBoard.bin.rolls": "Rolls",
    "shapeBoard.bin.stacks": "Stacks",
    "shapeBoard.bin.both": "Both",
    "shapeBoard.bin.corners": "Has corners",
    "shapeBoard.bin.round": "Round",
    "shapeBoard.bin.circle": "The circle",
    "shapeBoard.bin.square": "The square",
    "shapeBoard.bin.triangle": "The triangle",
    "shapeBoard.cc.oval": "An oval is round too. It has no corners.",
    "shapeBoard.cc.turned": "Turn it around: it still has its corners.",
    "shapeBoard.cue.circle": "A circle is round, with no corners.",
    "shapeBoard.cue.oval": "An oval is stretched out, not round.",
    "shapeBoard.cue.square": "A square has 4 equal sides.",
    "shapeBoard.cue.rect": "A rectangle has 4 corners, 2 long sides and 2 short sides.",
    "shapeBoard.cue.triangle": "A triangle has 3 corners.",
    "shapeBoard.cue.trapezoid": "This one is cut flat on top. It is not a triangle.",
    "shapeBoard.cue.diamond": "A diamond has 4 equal sides and stands on a corner.",
    "shapeBoard.cue.pentagon": "A pentagon has 5 sides.",
    "shapeBoard.cue.hexagon": "A hexagon has 6 sides.",
    "shapeBoard.squareVsRect": "A square has 4 equal sides. A rectangle has 2 long and 2 short.",
    "shapeBoard.rect.missed": "Look again. A rectangle can be tall or turned around.",
    "shapeBoard.parts.more": "There are more. Find them all.",
    "shapeBoard.corners.hint": "Corners are the pointy bits.",
    "shapeBoard.sides.hint": "A side is the straight line between two corners.",
    "shapeBoard.round.noCorners": "A circle has no corners. It is all curved.",
    "shapeBoard.round.curved": "A circle has no straight sides. Trace it: it curves.",
    "shapeBoard.count.each": "Count every side, one by one.",
    "shapeBoard.count.which": "Count the sides of each shape.",
    "shapeBoard.match.colour": "Same colour, different shape. Look at the corners.",
    "shapeBoard.match.size": "Big or small, a shape stays the same shape.",
    "shapeBoard.match.turned": "Turn it around. It is still the same shape.",
    "shapeBoard.match.hole": "That piece does not fit. Try another hole.",
    "shapeBoard.roll.sphere": "The ball rolls off. It has no flat side.",
    "shapeBoard.roll.cube": "A cube has flat sides. It slides but does not roll.",
    "shapeBoard.roll.cuboid": "A box has flat sides, so it stacks.",
    "shapeBoard.roll.cylinder": "Stand it up to stack, lay it down to roll.",
    "shapeBoard.roll.cone": "A cone stacks on its flat bottom and rolls in a circle.",
    "shapeBoard.roll.pyramid": "A pyramid has a flat bottom, so it stacks.",
    "shapeBoard.roll.tower": "A tower needs flat tops and bottoms.",
    "shapeBoard.sf.solidInFlat": "You can pick it up and hold it. It is solid.",
    "shapeBoard.sf.flatInSolid": "It lies flat on paper. It is flat.",
    "shapeBoard.sf.ballCircle": "The ball is round and shaded. You can hold it. A flat circle lies on paper.",
    "shapeBoard.compose.noFit": "It does not fit. Try another piece.",
    "shapeBoard.pos.on": "On means right on top of it.",
    "shapeBoard.pos.under": "Under means right below it.",
    "shapeBoard.pos.next": "Next to means right beside it.",
    "shapeBoard.pos.in": "In means inside it.",
    "shapeBoard.pos.flipped": "Up and down are the other way. Look again!",
    "shapeBoard.pos.thing": "That is not a toy. Find the toy.",
    "scene.replay": "Hear it again",
    "scene.sticker": "Sticker earned!",
    "scene.grid-moves.river": "The river is in the way. Find the bridge.",
    "shapeBoard.odd.sameGroup": "These look the same. Find the one that is different.",
    "shapeBoard.odd.turned": "Turning a shape does not change it. Look for a different shape.",
    "shapeBoard.build.fell": "Oh, it fell! Try a wider block at the bottom.",
    "shapeBoard.puzzle.spare": "That one does not fit here. Try another way.",
    "shapeBoard.puzzle.tryAnother": "Not quite. Try a different spot.",
    "shapeBoard.object.clock": "clock",
    "shapeBoard.object.plate": "plate",
    "shapeBoard.object.wheel": "wheel",
    "shapeBoard.object.coin": "coin",
    "shapeBoard.object.window": "window",
    "shapeBoard.object.tile": "tile",
    "shapeBoard.object.cushion": "cushion",
    "shapeBoard.object.napkin": "napkin",
    "shapeBoard.object.door": "door",
    "shapeBoard.object.book": "book",
    "shapeBoard.object.phone": "phone",
    "shapeBoard.object.bed": "bed",
    "shapeBoard.object.roof": "roof",
    "shapeBoard.object.sign": "road sign",
    "shapeBoard.object.sail": "sail",
    "shapeBoard.object.pizza": "pizza slice",
    "shapeBoard.object.kite": "kite",
    "shapeBoard.object.ball": "ball",
    "shapeBoard.object.dice": "dice",
    "shapeBoard.object.tin": "tin",
    "shapeBoard.object.hat": "party hat",
    "shapeBoard.object.box": "box",
    "scene.shape-board.wrong": "Not quite. Look at the shapes again.",
    "scene.shape-board.none": "None",
    "scene.shape-board.already": "Already counted!",
    "scene.shape-board.tryIt": "Tap a solid to try it.",
    "scene.shape-board.kind.side": "Side",
    "scene.shape-board.kind.corner": "Corner",
    "scene.shape-board.kind.curve": "Curve",
    "scene.shape-board.picked": ({ n }) => `${n} picked`,
    "scene.shape-board.count": ({ n }) => `${n}`,
    "scene.shape-board.partOff": ({ kind, n, total }) => `${kind} ${n} of ${total}`,
    "scene.shape-board.partOn": ({ kind, n, total }) => `${kind} ${n} of ${total}, counted`,
    "scene.shape-board.pieceAria": ({ name }) => `${name}, choice`,
    "scene.shape-board.spot": ({ n }) => `Spot ${n}`,
    "scene.shape-board.binEmpty": ({ name }) => `${name}, empty`,
    "scene.shape-board.binHolds": ({ name, piece }) => `${name}: ${piece}`,
    "scene.shape-board.chipAria": ({ piece, bin }) => `${piece} in ${bin}, tap to take back`,
    "scene.shape-board.placed": ({ piece, bin }) => `Put ${piece} in ${bin}`,
    "scene.shape-board.removed": ({ piece }) => `Took back ${piece}`,
    "scene.shape-board.demo": ({ piece, result }) => `${piece}: ${result}`,
    "scene.grid-moves.cellAria": ({ row, col, what }) => (what ? `Row ${row}, column ${col}: ${what}` : `Row ${row}, column ${col}`),
    "scene.grid-moves.walkerAt": ({ who, row, col }) => `${who} is at row ${row}, column ${col}`,
    "scene.grid-moves.queue": ({ n }) => (n === 1 ? "1 move lined up" : `${n} moves lined up`),
    "scene.measure-compare.optionAria": ({ pos, name }) => `${pos}: ${name}`,
    "scene.measure-compare.optionPlain": ({ pos }) => pos,
    "art.solid.cuboid": "box",
    "slotOrder.sky.firstThen": "Which one happens first in the day?",
    "slotOrder.act.wake": "Wake up",
    "slotOrder.act.dress": "Get dressed",
    "slotOrder.act.breakfast": "Breakfast",
    "slotOrder.act.school": "Go to school",
    "slotOrder.act.lunch": "Lunch",
    "slotOrder.act.play": "Play outside",
    "slotOrder.act.snack": "Snack",
    "slotOrder.act.walk": "Walk home",
    "slotOrder.act.brush": "Brush teeth",
    "slotOrder.act.dinner": "Dinner",
    "slotOrder.act.bath": "Bath",
    "slotOrder.act.pyjamas": "Pyjamas",
    "slotOrder.act.story": "Bedtime story",
    "slotOrder.act.sleep": "Sleep",
    "slotOrder.act.stars": "Look at the stars",
    "slotOrder.act.moon": "See the moon",
    "slotOrder.slot.before": "Before",
    "slotOrder.slot.now": "Now",
    "slotOrder.slot.later": "Later",
    "slotOrder.bnl.putLater": "That one comes after now. What happened before?",
    "slotOrder.bnl.putBefore": "That one already happened. What comes later?",
    "slotOrder.bnl.order": "Put them in the order they happen.",
    "slotOrder.story.skipped": "That comes later. What happens right after?",
    "slotOrder.story.odd": "That picture is from a different story.",
    "slotOrder.bnl.wash.1": "Wash hands",
    "slotOrder.bnl.wash.2": "Eat lunch",
    "slotOrder.bnl.wash.3": "Wipe the table",
    "slotOrder.bnl.wash.4": "Nap",
    "slotOrder.bnl.shoes.1": "Put on socks",
    "slotOrder.bnl.shoes.2": "Put on shoes",
    "slotOrder.bnl.shoes.3": "Go outside",
    "slotOrder.bnl.shoes.4": "Play at the park",
    "slotOrder.bnl.paint.1": "Get the paints",
    "slotOrder.bnl.paint.2": "Paint a picture",
    "slotOrder.bnl.paint.3": "Let it dry",
    "slotOrder.bnl.paint.4": "Hang it up",
    "slotOrder.bnl.plant.1": "Plant the seed",
    "slotOrder.bnl.plant.2": "Water it",
    "slotOrder.bnl.plant.3": "Wait in the sun",
    "slotOrder.bnl.plant.4": "See the flower",
    "slotOrder.bnl.cake.1": "Mix the batter",
    "slotOrder.bnl.cake.2": "Bake the cake",
    "slotOrder.bnl.cake.3": "Eat the cake",
    "slotOrder.bnl.cake.4": "Wash the plates",
    "slotOrder.bnl.bed.1": "Take a bath",
    "slotOrder.bnl.bed.2": "Put on pyjamas",
    "slotOrder.bnl.bed.3": "Read a story",
    "slotOrder.bnl.bed.4": "Go to sleep",
    "slotOrder.size.small": "Small",
    "slotOrder.size.big": "Big",
    "slotOrder.size.middle": "Middle",
    "slotOrder.size.arrow": "Check the end names: where does the small one go?",
    "slotOrder.size.closer": "Two are in the wrong place. Compare them again.",
    "slotOrder.size.tooBig": "That one is bigger than the big one.",
    "slotOrder.size.tooSmall": "That one is smaller than the small one.",
    "slotOrder.dir.shortest": "Shortest",
    "slotOrder.dir.longest": "Longest",
    "slotOrder.dir.lightest": "Lightest",
    "slotOrder.dir.heaviest": "Heaviest",
    "slotOrder.track.alreadyThere": "That number is already on the track.",
    "slotOrder.track.between": "Which number fits between its neighbours?",
    "slotOrder.track.smallFirst": "The smallest number goes first.",
    "slotOrder.track.order": "Numbers get bigger as you go along.",
    "scene.tap.removed": "taken away",
    "scene.tap.askStone": "Which number comes here?",
    "scene.tapFill.add": "Add a counter",
    "scene.tapFill.takeBack": "Take this counter back",
    "scene.tapFill.full": "The frame is full!",
    "howManyLastTag.feedback.lastNumber": "The last number we say tells how many.",
    "howManyLastTag.feedback.skipped": "Touch every object once. Did you skip one or touch one twice?",
    "oneToOne.feedback.offByOne": "Close! One number goes with one object. Did one get skipped or touched twice? Try again.",
    "oneToOne.feedback.lastNumber": "Say one number for each object. The last number you say is how many.",
    "howManyLeft.feedback.forgotRemove": "That is how many we began with. Take some away first, then count the ones left.",
    "howManyLeft.feedback.countedGone": "Those are the ones that went away. Count only the ones still here.",
    "howManyLeft.feedback.offByOne": "Close! Touch each one that is left once, saying a number.",
    "howManyLeft.feedback.reveal": "Count the ones that are left, one by one. You can do it!",
    "anotherWay.hint.same": "That is the same way as before. Move one more to find a new way.",
    "anotherWay.hint.mirror": "Same numbers, just in the other hand. Find a different pair.",
    "whichPicture.hint.removed": "Those are the ones that went away. Count the ones still here.",
    "whichPicture.hint.start": "That is how many we began with. Some left!",
    "whichPicture.hint.recount": "Take them away again in your head, then count the ones still here.",
    "howManyAllTogether.hint.recount": "Touch each one again, one at a time, and say the numbers.",
    "howManyAllTogether.hint.lastWord": "The last number we say tells how many in all.",
    "emptyBasket.hint.zero": "The basket is not a thing to count. Nothing is left: zero.",
    "emptyBasket.hint.removed": "Some went away. Count what stays.",
    "emptyBasket.hint.recount": "Count again, touching each one.",
    "countOn.hintStart": "That number is already under the cloth. Count on from it!",
    "countOn.hintNotFromOne": "You do not have to start at 1. The cloth already has some.",
    "countOn.hintTooFar": "One step at a time. Say the next number for each object.",
    "count.thirty.feedback.repeat": "We already said that number. Take one more step.",
    "count.thirty.feedback.skip": "That jumps over a number. Count the next stone.",
    "count.thirty.feedback.decade": "Listen to the tens. Say the numbers slowly, one by one.",
    "count.thirty.feedback.tensAsOnes": "We count by tens. Jump ten more!",
    "count.back.feedback.up": "Countdown goes down. After the last stone comes a smaller number.",
    "count.back.feedback.repeat": "We said that one already. Take one step down.",
    "count.back.feedback.skip": "That skips a number. One step down only.",
    "count.back.feedback.teenSlip": "Listen to the tens and ones. Count down slowly, one by one.",
    "count.back.feedback.stopAtOne": "One more! Blast off at zero.",
    "makeTen.feedback.same": "The same number again does not always make ten. Count the empty spaces.",
    "makeTen.feedback.offByOne": "Count the frame again, one by one: 1, 2, 3, up to 10.",
    "tenFrame.feedback.fullRow": "A full row is 5, then more.",
    "tenFrame.feedback.countEmpty": "Count the empty spaces.",
    "estimate.feedback.compare": "Look at both piles. Which one looks bigger?",
    "estimate.feedback.anchorHint": "Compare to the group of 5 you know.",
    "estimate.feedback.wasClose": "That was close! Within 2 counts as close.",
    "estimate.feedback.wasFar": "Count again. That was further than 2 away. Now you know what it looks like!",
    "flashDots.feedback.regroup": "Look for small groups, like 2 and 1.",
    "flashDots.feedback.offByOne": "So close! Look again, one more or one less.",
    "tenFrame.feedback.count": "Look again and count the counters one by one: 1, 2, 3.",
    "tenFrame.feedback.n6": "Look again: 5 and 1 more is 6.",
    "tenFrame.feedback.n7": "Look again: 5 and 2 more is 7.",
    "tenFrame.feedback.n8": "Look again: 5 and 3 more is 8.",
    "tenFrame.feedback.n9": "Look again: 5 and 4 more is 9.",
    "tenFrame.feedback.n10": "Look again: 5 and 5 more is 10.",
    "fillTheFrame.feedback.addMissing": "Count how many more animals it takes to reach the number.",
    "tenPairs.feedback.same": "That is how many were already there. Count the empty squares.",
    "tenPairs.feedback.tooFew": "Not quite full yet. Some squares are still empty. Add a few more.",
    "tenPairs.feedback.tooMany": "That is too many. The frame holds 10. Count the empty squares.",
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
    "alg.missing.fb.inverse": "Too big! Go backwards: how many groups does it take to make the total? Use the matching times fact.",
    "alg.missing.fb.copied": "That number is already in the equation. Look for the missing one.",
    "alg.missing.fb.offByOne": "So close! Put your number in the box and check: is the equation true?",
    "alg.missing.fb.wrongOp": "Adding or taking away does not find it. Use the matching times fact to go backwards.",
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
    "ordinalOrCount.start": "Start",
    "ordinalOrCount.hint.front": "Start from the front. The first one is 1st. Count along: 1st, 2nd, 3rd.",
    "ordinalOrCount.hint.howManyVsWhich": "The last one tells how many there are. A place like 3rd tells which one. Count from the front.",
    "ordinalOrCount.hint.neighbour": "So close! Count from the front again, one by one.",
    "ordinalOrCount.hint.fromEnd": "Start from the front, where it says Start. That one is 1st.",
    "ordinalOrCount.hint.ends": "First is at the front. Last is at the far end.",
    "ordinalOrCount.count.offByOne": "Touch each one once. The last number you say is how many.",
    "ordinalOrCount.count.place": "That is a place in line, like 2nd. How many is the last number you say.",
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
    "traceNumeral.feedback.firstStroke": "Look where the pencil starts and which way it goes first. Try again.",
    "traceNumeral.feedback.strokeCount": "Count each time the pencil lifts off the paper. Try again.",
    "traceNumeral.feedback.tensFirst": "Write the tens first, just like you say it.",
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
    "art.thing.feather": "feather",
    "art.thing.mouse": "mouse",
    "art.thing.apple": "apple",
    "art.thing.cat": "cat",
    "art.thing.bike": "bike",
    "art.thing.car": "car",
    "art.thing.elephant": "elephant",
    "art.thing.ship": "ship",
    "art.thing.balloon": "balloon",
    "art.thing.rock": "rock",
    "art.thing.blink": "blink",
    "art.thing.clap": "clapping hands",
    "art.thing.wash": "washing hands",
    "art.thing.brush": "brushing teeth",
    "art.thing.snack": "eating a snack",
    "art.thing.story": "story",
    "art.thing.bath": "bath",
    "art.thing.walk": "walk to the shop",
    "art.thing.film": "film",
    "art.thing.school": "school day",
    "art.thing.sleep": "sleeping",
    "howlong.fb.hint.bar": "Watch the bar: sleeping keeps going and going.",
    "howlong.fb.hint.replay": "Watch again: the bar that ends last takes longer.",
    "howlong.fb.hint.first": "Look at the bar that finished first. That one takes less time.",
    "tools.fb.balanceNotLong": "A balance tells heavy, not long. Line up the ends.",
    "tools.fb.rulerNotHeavy": "Lining up does not tell heavy. Use a balance.",
    "tools.fb.pourShows": "Pour one into the other and see which one spills.",
    "tools.fb.alignStart": "Start at the same line. Then see which one sticks out.",
    "activity.heavy.tip": "Look: the heavy side goes down.",
    "activity.heavy.lighterUp": "The light side goes up. Tap the one that goes up.",
    "activity.heavy.bigTrap": "Big does not mean heavy. Watch the scale.",
    "activity.heavy.words": "Look: heavier goes down, lighter goes up.",
    "art.bar.pencil": "pencil",
    "art.bar.ribbon": "ribbon",
    "art.bar.snake": "snake",
    "art.bar.tower": "tower",
    "activity.longerShorter.hintAlign": "Line up the ends.",
    "activity.longerShorter.feedbackOverhang": "This one sticks out more.",
    "activity.holdsMore.spills": "Look, it spills! This one is too small.",
    "activity.holdsMore.tallTrap": "Taller is not more. The wider one holds more.",
    "activity.holdsMore.lessHint": "Less means a smaller amount. Pick the one that holds the smaller amount.",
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
    "scene.slot-order.cardAria": ({ name }) => `${name}, choice`,
    "scene.slot-order.slotEmpty": ({ n, name }) => (name ? `Place ${n} (${name}), empty` : `Place ${n}, empty`),
    "scene.slot-order.slotFilled": ({ n, name, card }) => (name ? `Place ${n} (${name}): ${card}` : `Place ${n}: ${card}`),
    "scene.slot-order.placed": ({ card, n }) => `Placed ${card} in place ${n}`,
    "scene.slot-order.cleared": ({ n }) => `Took back place ${n}`,
    "scene.clock-face.time": ({ hour, minute }) =>
      minute === 0
        ? `${hour} o'clock`
        : minute === 30
          ? `half past ${hour}`
          : minute === 15
            ? `quarter past ${hour}`
            : minute === 45
              ? `quarter to ${hour === 12 ? 1 : hour + 1}`
              : `${hour}:${String(minute).padStart(2, "0")}`,
    "scene.clock-face.showing": ({ time }) => `Clock showing ${time}`,
    "scene.clock-face.handAt": ({ hand, value }) => `${hand}, at ${value}`,
    "scene.clock-face.targetHour": ({ n }) => `Hour ${n}`,
    "scene.clock-face.targetMinute": ({ n }) => (n === 1 ? "1 minute" : `${n} minutes`),
    "scene.clock-face.set": ({ time }) => `Clock set to ${time}`,
    "scene.number-chart.tileAria": ({ n }) => `Number ${n}`,
    "scene.number-chart.blankEmpty": ({ row, col }) => `Empty square, row ${row}, column ${col}`,
    "scene.number-chart.blankFilled": ({ row, col, n }) => `Square row ${row}, column ${col}: ${n}`,
    "scene.number-chart.tokenAria": ({ n }) => `${n}, the token is here`,
    "scene.number-chart.add": ({ n }) => `Add ${n}`,
    "scene.number-chart.subtract": ({ n }) => `Take away ${n}`,
    "scene.number-chart.moved": ({ n }) => `Token on ${n}`,
    "scene.number-chart.placed": ({ n }) => `Placed ${n}`,
    "scene.pick.groupAria": ({ n }) => (n === 0 ? "empty" : n === 1 ? "1 object" : `${n} objects`),
    "scene.build-set.itemAria": ({ zone }) => `Item, in ${zone}`,
    "scene.build-set.zoneAria": ({ name, count }) => `${name}: ${count}`,
    "scene.build-set.count": ({ n }) => `${n}`,
    "scene.tap.objectAria": ({ n, total }) => `Object ${n} of ${total}`,
    "scene.tap.said": ({ n }) => `${n}`,
    "scene.tap.cloth": ({ n }) => `${n} under the cloth`,
    "scene.tap.stoneAria": ({ n }) => `Stone ${n}`,
    "scene.tapFill.frameAria": ({ filled, empty }) => `${filled} filled, ${empty} empty`,
    "scene.tapFill.count": ({ n }) => `${n} so far`,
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
    "countPath.flaw.skip": "Un nombre a été sauté.",
    "countPath.flaw.repeat": "Celui-ci a été compté deux fois.",
    "countPath.flaw.swap": "Ces nombres sont dans le désordre.",
    "countPath.flaw.untouched": "Celui-ci n'a jamais été touché.",
    "countPath.flaw.extra": "Ce nombre n'a pas d'objet.",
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
    "scene.grid-moves.wrong": "Pas tout à fait. Regarde où il arrive.",
    "scene.grid-moves.bumpWall": "Oups, c’est le bord. Essaie un autre chemin.",
    "scene.grid-moves.bumpBlock": "Oups, quelque chose bloque le chemin. Contourne-le.",
    "scene.grid-moves.passed": "Il est allé trop loin. Arrête-toi plus tôt !",
    "scene.grid-moves.mirror": "Oups, le but est de l’autre côté !",
    "scene.grid-moves.short": "Pas assez loin. Continue !",
    "scene.grid-moves.go": "Vas-y",
    "scene.grid-moves.model": "Le modèle",
    "scene.grid-moves.yours": "Ta grille",
    "scene.grid-moves.palette": "Pièces",
    "scene.grid-moves.pad": "Flèches",
    "scene.grid-moves.queueLabel": "Tes déplacements",
    "scene.grid-moves.painted": "colorié",
    "scene.grid-moves.empty": "vide",
    "scene.grid-moves.goal": "étoile",
    "scene.grid-moves.blocked": "bloqué",
    "scene.grid-moves.dir.U": "Haut",
    "scene.grid-moves.dir.D": "Bas",
    "scene.grid-moves.dir.L": "Gauche",
    "scene.grid-moves.dir.R": "Droite",
    "scene.grid-moves.fwd.L": "Recule",
    "scene.grid-moves.fwd.R": "Avance",
    "scene.measure-compare.first": "Le premier",
    "scene.measure-compare.second": "Le deuxième",
    "scene.measure-compare.same": "Ils sont pareils",
    "scene.measure-compare.pick": "Choisis-en un, puis appuie sur Terminé.",
    "scene.clock-face.label": "Horloge",
    "scene.clock-face.hourHand": "Petite aiguille",
    "scene.clock-face.minuteHand": "Grande aiguille",
    "scene.clock-face.wrong": "Pas tout à fait. Regarde où pointe chaque aiguille.",
    "scene.number-chart.label": "Tableau de nombres",
    "scene.number-chart.wrong": "Pas tout à fait. Regarde les nombres autour.",
    "scene.measure-compare.reveal.align": "Alignés au départ, on voit les bouts.",
    "scene.measure-compare.reveal.pour": "Versé au même niveau.",
    "scene.measure-compare.reveal.tip": "La balance montre quel côté est le plus lourd.",
    "scene.measure-compare.reveal.race": "Ils partent ensemble. Qui arrive le premier ?",
    "scene.measure-compare.reveal.apply": "On compte avec le même outil sur chacun.",
    "scene.measure-compare.win.more": "Celui-ci en a plus.",
    "scene.measure-compare.win.less": "Celui-ci en a moins.",
    "scene.measure-compare.win.longer": "Celui-ci est plus long.",
    "scene.measure-compare.win.shorter": "Celui-ci est plus court.",
    "scene.measure-compare.win.heavier": "Celui-ci est plus lourd.",
    "scene.measure-compare.win.lighter": "Celui-ci est plus léger.",
    "scene.measure-compare.win.longer-time": "Celui-ci prend plus de temps.",
    "scene.measure-compare.win.same": "Les deux sont pareils.",
    "scene.measure-compare.flaw.length": "Pas tout à fait. Aligne-les au départ, puis regarde les bouts.",
    "scene.measure-compare.flaw.capacity": "Pas tout à fait. Haut ne veut pas toujours dire plus. Regarde ce qui y entre.",
    "scene.measure-compare.flaw.weight": "Pas tout à fait. Grand ne veut pas toujours dire lourd. Regarde quel côté descend.",
    "scene.measure-compare.flaw.duration": "Pas tout à fait. Regarde qui finit le premier.",
    "scene.measure-compare.flaw.tool": "Pas tout à fait. Compte avec le même outil sur chacun.",
    "scene.measure-compare.flaw.same": "Pas tout à fait. Sont-ils vraiment pareils ? Regarde encore.",
    "scene.measure-compare.flaw.notSame": "Pas tout à fait. Ils ne sont pas pareils. Regarde la différence.",
    "whereIsBall.hint.flipped": "Le haut et le bas sont à l’envers. Regarde bien !",
    "whereIsBall.hint.touching": "Il doit toucher, sans espace.",
    "whereIsBall.hint.on": "Sur veut dire posé dessus.",
    "whereIsBall.hint.under": "Sous veut dire juste en dessous.",
    "whereIsBall.hint.next": "À côté veut dire tout près, sur le côté.",
    "whereIsBall.hint.in": "Dans veut dire à l’intérieur.",
    "whereIsBall.hint.between": "Entre veut dire au milieu des deux.",
    "whereIsBall.hint.above": "Au-dessus veut dire plus haut, dans la même colonne.",
    "whereIsBall.hint.below": "En dessous veut dire plus bas, dans la même colonne.",
    "whereIsBall.hint.otherThing": "C’est l’autre objet. Cherche celui des mots.",
    "robotSays.hint.mirror": "Oups, l’étoile est de ce côté.",
    "robotSays.hint.tooFar": "Trop loin. Arrête-toi sur l’étoile.",
    "robotSays.hint.tooShort": "Pas encore arrivé. Continue jusqu’à l’étoile.",
    "robotSays.hint.axis": "Avance et recule vont de côté. Monte et descends vont en haut et en bas.",
    "tiltedShapes.bin.rect": "Rectangle",
    "tiltedShapes.bin.hexagon": "Hexagone",
    "tiltedShapes.bin.other": "Autre",
    "tiltedShapes.hint.rectStill": "Il a toujours 4 coins droits. Le tourner n’y change rien.",
    "tiltedShapes.hint.hexStill": "Il a toujours 6 côtés. Le tourner n’y change rien.",
    "tiltedShapes.hint.notRect": "Un rectangle a 4 coins droits. Regarde les coins.",
    "tiltedShapes.hint.notHex": "Un hexagone a 6 côtés. Compte les côtés.",
    "tiltedShapes.hint.turn": "Tourne-le dans ta tête. Les coins et les côtés restent les mêmes.",
    "sideTapper.hint.missed": "Il reste des côtés à toucher. Touche chaque côté une fois.",
    "sideTapper.hint.count": "Compte les côtés un par un, en faisant le tour.",
    "shadowGuess.bin.flat": "Étagère plate",
    "shadowGuess.bin.solid": "Étagère des solides",
    "shadowGuess.obj.coin": "Pièce",
    "shadowGuess.obj.paper": "Papier",
    "shadowGuess.obj.plate": "Assiette",
    "shadowGuess.obj.leaf": "Feuille",
    "shadowGuess.obj.ball": "Balle",
    "shadowGuess.obj.box": "Boîte",
    "shadowGuess.obj.dice": "Dé",
    "shadowGuess.obj.cone": "Cône",
    "shadowGuess.hint.flat": "Penche la lumière : un objet plat fait une ombre fine. Celui-ci est plat.",
    "shadowGuess.hint.solid": "Penche la lumière : un solide garde une ombre épaisse. Celui-ci est solide.",
    "hideTheTeddy.hint.next": "À côté veut dire juste à côté, à gauche ou à droite.",
    "hideTheTeddy.hint.above": "Au-dessus veut dire plus haut, dans la même colonne.",
    "hideTheTeddy.hint.below": "En dessous veut dire plus bas, dans la même colonne.",
    "hideTheTeddy.hint.behind": "Derrière veut dire de l’autre côté, loin de toi.",
    "hideTheTeddy.hint.front": "Devant veut dire de ton côté, plus près de toi.",
    "hideTheTeddy.hint.between": "Entre veut dire au milieu des deux.",
    "hideTheTeddy.hint.try": "Relis l’indice et essaie un autre endroit.",
    "behindOrInFront.slot.behind": "Derrière",
    "behindOrInFront.slot.front": "Devant",
    "behindOrInFront.hint.flipped": "Derrière, c’est le côté loin de la boîte. Devant, c’est le côté près de toi.",
    "behindOrInFront.hint.between": "Entre veut dire au milieu des deux. Regarde qui est à côté de la boîte.",
    "copyMyLayout.hint.differs": "Les tuiles qui bougent sont différentes. Regarde encore le modèle.",
    "tellTheRobot.hint.stuck": "Le robot est bloqué. Contourne le bloc.",
    "tellTheRobot.hint.short": "Le robot s’arrête avant l’étoile. Ajoute un pas.",
    "tellTheRobot.hint.far": "Le robot a dépassé l’étoile. Un pas de trop.",
    "tellTheRobot.hint.way": "Le robot est parti de l’autre côté. Vérifie les flèches.",
    "tellTheRobot.hint.try": "Pas encore à l’étoile. Regarde le robot et réessaie.",
    "treasureMapRoute.hint.gap": "Tu t’arrêtes avant le trésor. Vérifie la dernière carte.",
    "treasureMapRoute.hint.past": "Tu dépasses le trésor. Une carte de trop.",
    "treasureMapRoute.hint.turn": "Vérifie le sens de chaque carte : gauche, droite, haut ou bas.",
    "treasureMapRoute.hint.try": "Redis la route, carte par carte.",
    "guessMyRule.hint.colour": "Regarde les couleurs. La règle parle de couleur.",
    "guessMyRule.hint.shape": "Regarde les formes. La règle parle de forme.",
    "guessMyRule.hint.look": "Regarde ce que les exemples ont en commun, puis réessaie.",
    "realObjectGraph.hint.pile": "Il reste des cubes dans le tas. Empile-les tous.",
    "realObjectGraph.hint.mix": "Chaque colonne a une seule couleur. Un cube est dans la mauvaise colonne.",
    "showMeHow.zone.counted": "J’ai compté",
    "showMeHow.zone.matched": "J’ai associé",
    "showMeHow.zone.saw": "J’ai vu",
    "showMeHow.zone.sawA": "J’ai vu un groupe",
    "showMeHow.zone.sawB": "et un autre groupe",
    "showMeHow.hint.matchNeedsTwo": "Associer demande deux groupes côte à côte. Ici, compte un par un.",
    "showMeHow.hint.sawTooMany": "C’est trop pour voir d’un coup. Compte-les un par un.",
    "showMeHow.hint.missOne": "Il en reste un de côté. Utilise-les tous.",
    "showMeHow.hint.compareCount": "Pour comparer, associe un à un et vois qui en a en plus.",
    "showMeHow.hint.sawOne": "Sépare en deux petits groupes que tu vois d’un coup.",
    "showMeHow.hint.mixed": "Choisis une façon : tout compter, ou deux groupes vus.",
    "partyTable.hint.guestWaits": "Un invité attend encore son verre. Donne-en un à chaque invité.",
    "robotGrid.hint.turn": "L’étoile est après le virage. Ajoute les flèches suivantes.",
    "copyBuild.hint.look": "Pas pareil. Regarde bien le modèle.",
    "copyBuild.hint.missing": "Il manque une case. Regarde le modèle.",
    "copyBuild.hint.extra": "Une case est coloriée mais n’est pas dans le modèle.",
    "copyBuild.hint.firstWrong": "Vérifie la première pièce qui est différente.",
    "routes.hint.offByOne": "Pars d’ici, puis compte 1, 2. Compte les pas, pas le départ.",
    "routes.hint.overshoot": "C’est un pas de trop. Arrête-toi plus tôt.",
    "routes.hint.back": "Reculer, c’est aller dans l’autre sens. Le robot revient.",
    "routes.hint.leftRight": "Vérifie la gauche et la droite. La droite, c’est ta main droite.",
    "routes.hint.short": "Le robot s’arrête avant l’étoile. Ajoute un pas.",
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
    "scene.build-set.zone.eaten": "Miam",
    "scene.build-set.zone.leftHand": "Main gauche",
    "scene.build-set.zone.rightHand": "Main droite",
    "scene.build-set.zone.friend1": "Ami 1",
    "scene.build-set.zone.friend2": "Ami 2",
    "scene.build-set.zone.friend3": "Ami 3",
    "scene.build-set.zone.purse": "Porte-monnaie",
    "scene.build-set.zone.shop": "Magasin",
    "scene.build-set.zone.stacks": "S’empile",
    "scene.build-set.zone.rolls": "Roule",
    "scene.build-set.zone.both": "Les deux",
    "scene.build-set.zone.heavy": "Lourd",
    "scene.build-set.zone.medium": "Entre les deux",
    "scene.build-set.zone.light": "Léger",
    "scene.build-set.zone.before": "Avant",
    "scene.build-set.zone.now": "Maintenant",
    "scene.build-set.zone.after": "Après",
    "scene.build-set.joinHint": "Il en est venu, donc nous en avons plus. Mets-les ensemble !",
    "scene.build-set.takeHint": "Certains sont partis, donc il y en a moins. Enlève-les !",
    "scene.flaw.removed": "Ce sont ceux qui sont partis. Compte ceux qui sont encore là.",
    "scene.flaw.start": "C’est le nombre du début. Certains sont partis !",
    "scene.flaw.recount": "Enlève-les encore, puis compte ceux qui restent.",
    "scene.build-set.payTooFew": "Le magasin veut plus de pièces. Compte les places vides !",
    "scene.build-set.payTooMany": "Juste assez ! Remets les pièces en trop dans le porte-monnaie.",
    "scene.build-set.doubleBoth": "Double, c'est deux groupes pareils. Fais les deux pareils !",
    "scene.build-set.oneMoreWay": "Un de plus, c'est plus. Ajoutes-en un !",
    "scene.build-set.pairLonely": "Celui-ci n'a pas de copain. Laisse-le de côté !",
    "scene.build-set.pairAllPaired": "Chacun a un copain. Range-les tous !",
    "scene.build-set.pairExtra": "Fais des paires, un pour un. Ceux qui restent sont en trop !",
    "scene.build-set.noneYet": "Un ami attend encore. Donne-lui en un !",
    "scene.build-set.sortLeft": "Il en reste dans le tas. Trie-les tous !",
    "scene.build-set.sortMix": "Chaque endroit reçoit une sorte. Regarde l’image en haut !",
    "scene.build-set.zone.pairs": "Paires",
    // 051 F2 slot-order
    "scene.slot-order.reversed": "Regarde l’autre bout. Commence par là !",
    "scene.slot-order.swapped": "Deux sont échangés. Regarde encore !",
    "scene.slot-order.wrong": "Pas tout à fait. Regarde encore l’ordre.",
    "pour-and-see.tallNotMore": "Grand ne veut pas toujours dire plus, verse et regarde !",
    "pour-and-see.pourSee": "Verse et regarde lequel contient le plus.",
    "tool-match.tool.ruler": "Règle",
    "tool-match.tool.scale": "Balance",
    "tool-match.tool.cup": "Verre mesureur",
    "tool-match.rulerOnly": "La règle dit seulement la longueur. Elle ne peut pas faire celui-ci.",
    "tool-match.scaleOnly": "La balance dit seulement le poids. Elle ne peut pas faire celui-ci.",
    "tool-match.cupOnly": "Le verre dit seulement ce qu'il contient. Il ne peut pas faire celui-ci.",
    "tool-match.obj.snake": "Serpent",
    "tool-match.obj.pencil": "Crayon",
    "tool-match.obj.rope": "Corde",
    "tool-match.obj.rock": "Caillou",
    "tool-match.obj.melon": "Pastèque",
    "tool-match.obj.bag": "Sac",
    "tool-match.obj.bottle": "Biberon",
    "tool-match.obj.bucket": "Seau",
    "tool-match.obj.teapot": "Théière",
    "calendar-corner.notYesterday": "Ce n'est pas ce qui s'est passé hier.",
    "calendar-corner.notToday": "Ce n'est pas ce qui se passe aujourd'hui.",
    "calendar-corner.notYet": "Demain n'est pas encore arrivé.",
    "race-the-timer.stillRunning": "Elle court encore, donc elle prend plus de temps.",
    "week-song.after.mon": "Après lundi vient mardi.",
    "week-song.after.tue": "Après mardi vient mercredi.",
    "week-song.after.wed": "Après mercredi vient jeudi.",
    "week-song.after.thu": "Après jeudi vient vendredi.",
    "week-song.after.fri": "Après vendredi vient samedi.",
    "week-song.after.sat": "Après samedi vient dimanche.",
    "week-song.after.sun": "Après dimanche vient lundi.",
    "week-song.startMon": "La chanson de la semaine commence le lundi.",
    "what-can-i-buy.sortAll": "Envoie chaque article à un étal.",
    "what-can-i-buy.notSold": "On ne vend pas ça ici.",
    "what-can-i-buy.stall.fruit": "Étal de fruits",
    "what-can-i-buy.stall.bakery": "Boulangerie",
    "what-can-i-buy.stall.toys": "Magasin de jouets",
    "what-can-i-buy.stall.keep": "Je le garde",
    "coin-match-shop.tillNo": "La caisse dit non. Regarde l'étiquette.",
    "coin-match-shop.notThisOne": "Pas celui-ci. Regarde le nombre sur la pièce.",
    "pair-up-partners.loneDancer": "Un danseur n'a pas de partenaire. Il fait coucou.",
    "pair-up-partners.everyonePaired": "Tout le monde a un partenaire : personne ne fait coucou.",
    "pair-up-partners.twoEach": "Une paire, c'est exactement deux danseurs.",
    "pair-up-partners.zone.pairs": "Partenaires",
    "left-over-sock.pulse": "Cette chaussette n'a pas de partenaire : elle reste seule.",
    "left-over-sock.leaves.2": "2 fait des paires sans reste.",
    "left-over-sock.leaves.3": "3 laisse une chaussette seule.",
    "left-over-sock.leaves.4": "4 fait des paires sans reste.",
    "left-over-sock.leaves.5": "5 laisse une chaussette seule.",
    "left-over-sock.leaves.6": "6 fait des paires sans reste.",
    "left-over-sock.leaves.7": "7 laisse une chaussette seule.",
    "left-over-sock.leaves.8": "8 fait des paires sans reste.",
    "left-over-sock.leaves.9": "9 laisse une chaussette seule.",
    "left-over-sock.leaves.10": "10 fait des paires sans reste.",
    "left-over-sock.zone.pairs": "Paires",
    "left-over-sock.zone.left": "Reste seule",
    "even-odd-sort.zone.pairsUp": "Par deux",
    "even-odd-sort.zone.oneLeft": "Un reste",
    "even-odd-sort.sortAll": "Mets chaque carte dans une boîte.",
    "even-odd-sort.dotsPair": "Regarde les points : s'ils font tous des paires, il n'y a pas de reste.",
    "even-odd-sort.loneDot": "Regarde les points : ce nombre a un point seul.",
    "slotOrder.day.mon": "Lundi",
    "slotOrder.day.tue": "Mardi",
    "slotOrder.day.wed": "Mercredi",
    "slotOrder.day.thu": "Jeudi",
    "slotOrder.day.fri": "Vendredi",
    "slotOrder.day.sat": "Samedi",
    "slotOrder.day.sun": "Dimanche",
    "slotOrder.word.yesterday": "Hier",
    "slotOrder.word.today": "Aujourd’hui",
    "slotOrder.word.tomorrow": "Demain",
    "slotOrder.days.weekend": "Les jours du week-end vont ensemble.",
    "slotOrder.days.wrap": "Après dimanche, une nouvelle semaine commence par lundi.",
    "slotOrder.days.order": "Les jours se suivent dans l’ordre. Lequel vient ensuite ?",
    "slotOrder.days.reversed": "Lundi vient en premier et dimanche en dernier.",
    "slotOrder.days.tomorrowHint": "Demain, c’est le jour d’après.",
    "slotOrder.days.yesterdayHint": "Hier, c’est le jour d’avant.",
    "slotOrder.days.countOne": "Compte un seul pas à partir d’aujourd’hui.",
    "slotOrder.ytt.hintBefore": "Hier vient avant aujourd’hui.",
    "slotOrder.ytt.hintNow": "Aujourd’hui, c’est maintenant.",
    "slotOrder.ytt.hintAfter": "Demain vient après aujourd’hui.",
    "slotOrder.event.birthday": "Anniversaire",
    "slotOrder.event.football": "Foot",
    "slotOrder.event.swimming": "Natation",
    "slotOrder.event.art": "Dessin",
    "slotOrder.event.music": "Musique",
    "slotOrder.event.beach": "Plage",
    "slotOrder.pattern.neighbour": "Regarde toute la suite, pas seulement celui d’à côté.",
    "slotOrder.pattern.notInPattern": "Celui-là n’est pas dans cette suite.",
    "slotOrder.pattern.readIt": "Dis la suite à voix haute. Que vient-il là ?",
    "slotOrder.pattern.unit": "Regarde la rangée du haut. Lesquels sont pareils ?",
    "slotOrder.beat.clap": "Taper des mains",
    "slotOrder.beat.stomp": "Taper du pied",
    "slotOrder.beat.copy": "Regarde les images du haut. Touche mains ou pied, une fois pour chaque image, dans le même ordre.",
    "fair-cut-or-not.fair": "Juste",
    "fair-cut-or-not.uneven": "Inégal",
    "fair-cut-or-not.hint": "Regarde les parties. Une partie dépasse, donc le partage n’est pas juste.",
    "half-or-not.halves": "Moitiés",
    "half-or-not.notHalves": "Pas des moitiés",
    "half-or-not.hint": "Deux parties, mais pas égales. Les moitiés sont exactement 2 parties égales.",
    "fold-the-half.hint": "Les bords ne se rejoignent pas. Plie pour qu’une moitié recouvre exactement l’autre.",
    "fold-the-half.line.vertical": "Pli vertical",
    "fold-the-half.line.horizontal": "Pli horizontal",
    "fold-the-half.line.diagonalUp": "Pli de coin à coin, vers le haut",
    "fold-the-half.line.diagonalDown": "Pli de coin à coin, vers le bas",
    "fold-the-half.line.offCentre": "Pli à côté du milieu",
    "fold-halves-quarters.unequal": "4 parties, mais pas de la même taille. Plie pour qu’elles soient toutes pareilles.",
    "fold-halves-quarters.same": "Deux plis dans le même sens ne font que 2 parties. Plie autrement la deuxième fois.",
    "pizza-quarters.unequal": "Ce n’est pas juste pour tous : des parts sont plus grandes. Coupe pour que les quatre amis aient pareil.",
    "pizza-quarters.same": "Deux coupes dans le même sens font seulement 3 parts, et il en faut 4. Coupe en travers de la première.",
    "half-the-set.more": "Une assiette en a plus. Déplace un goûter jusqu’à ce que les deux assiettes soient pareilles.",
    "half-of-my-toys.more": "Un tapis a plus de jouets. Déplace-en un jusqu’à ce que les deux tapis soient pareils.",
    "fix-the-pattern.hint": "Trouve le groupe qui se répète, puis change la tuile qui le casse.",
    "fix-the-pattern.wrongTile": "Change-moi",
    "abc-parade.hint": "Trois costumes se répètent dans le même ordre. Regarde les trois premiers, puis continue.",
    "abb-clap-stomp.hint": "Le rythme est mains, pied, pied. Redis-le et continue.",
    "pattern-maker.hint": "Il doit se répéter. Fais un petit groupe de tuiles qui revient.",
    "pattern-gallery.hint": "Le robot ne sait pas ce qui vient ensuite. Fais un groupe clair qui peut se répéter.",
    "sound-to-colour.hint": "Associe chaque son à sa couleur, une tuile par son, dans l’ordre.",
    "sound-to-colour.red": "Rouge",
    "sound-to-colour.blue": "Bleu",
    "sound-to-colour.green": "Vert",
    "sound-to-colour.drum": "Tambour",
    "count-on-hop-chart.startCounted": "Commence sur le nombre, puis compte les suivants.",
    "count-on-hop-chart.tooFar": "Un saut de trop. Arrête-toi après le dernier saut.",
    "count-on-hop-chart.hopsOnly": "C'est le nombre de sauts. Dis le nombre où la grenouille atterrit.",
    "count-on-hop-chart.stayed": "La grenouille a bougé. Compte à partir du départ.",
    "count-back-rocket.startCounted": "Compte à rebours : pars du nombre, puis dis les suivants.",
    "count-back-rocket.tooFar": "Un pas de trop. Arrête-toi sur le dernier nombre.",
    "count-back-rocket.goesUp": "Compte à rebours : les nombres deviennent plus petits.",
    "count-back-rocket.stepsOnly": "C'est le nombre de pas. Dis le nombre où la fusée s'arrête.",
    "backwards-stairs.oneLess": "En descendant, chaque marche est plus petite de un.",
    "backwards-stairs.onStairs": "Ce nombre est déjà sur une marche. Regarde la marche du dessus.",
    "backwards-stairs.order": "Ces deux-là sont échangés. Le plus grand va plus haut.",
    "missing-number-chart-patch.across": "En travers, le suivant est plus un. En bas, plus dix.",
    "missing-number-chart-patch.onChart": "Ce nombre est déjà sur le tableau. Regarde les voisins.",
    "missing-number-chart-patch.order": "Ces deux-là sont échangés. Vérifie en travers et en bas.",
    "skip-count-frog-hops.byOnes": "Chaque saut ajoute la même quantité, pas seulement un.",
    "skip-count-frog-hops.oneMore": "Un saut de trop. Arrête-toi après le dernier saut.",
    "skip-count-frog-hops.oneShort": "Il manque un saut. La grenouille a encore un saut à faire.",
    "five-hand-count.handsOnly": "Cela compte les mains. Chaque main vaut cinq de plus.",
    "five-hand-count.missedHand": "Une main a été oubliée. Chaque main vaut cinq de plus.",
    "five-hand-count.extraHand": "Une main de trop. Compte les mains que tu vois.",
    "five-hand-count.fingers": "Ce sont des doigts. Combien de mains en plus ?",
    "five-hand-count.byOnes": "Compte de cinq en cinq : 5, 10, 15.",
    "numeral-match-dash.tensFirst": "Les dizaines d'abord, puis les unités. Les grands bâtons sont des dizaines.",
    "numeral-match-dash.reversed": "Les chiffres sont à l'envers. Les dizaines d'abord, puis les unités.",
    "word-number-snap.teen": "Un mot de onze à seize veut dire dix et encore un peu.",
    "word-number-snap.ty": "Trente, quarante… sont des dizaines : trente, c'est 3 dizaines.",
    "word-number-snap.wrong": "Relis le mot et compte les points.",
    "count-and-ordinal-race.front": "Compte depuis l'avant : 3e veut dire trois depuis l'avant.",
    "count-and-ordinal-race.swap": "Deux coureurs ont échangé leur place. Recompte depuis l'avant.",
    "ordinal-queue-puzzle.recheck": "Relis les indices et vérifie chaque place.",
    "ordinal-queue-puzzle.fromBack": "Depuis l'avant c'est 3e, depuis l'arrière 5e. Vérifie dans quel sens tu comptes.",
    "ten-more-chart-slide.oneNotTen": "C'est un de plus. Dix de plus, c'est une ligne plus bas.",
    "ten-more-chart-slide.wrongWay": "Mauvais sens. En bas c'est dix de plus, en haut dix de moins.",
    "ten-more-chart-slide.diagonal": "Glisse tout droit en bas ou en haut. Dix de plus change seulement le chiffre des dizaines.",
    "ten-more-chart-slide.jumps": "Compte les lignes glissées. Chaque ligne vaut dix.",
    "crocodile-mouth-compare.bigger": "La bouche s'ouvre vers le plus grand nombre.",
    "crocodile-mouth-compare.same": "Le même nombre ? Le crocodile n'a rien à manger : utilise =.",
    "crocodile-mouth-compare.tens": "Mêmes dizaines, alors regarde les unités.",
    "crocodile-mouth-compare.notSame": "Ce ne sont pas les mêmes nombres. Lequel est le plus grand ?",
    "number-line-lander.near": "Presque ! Cherche la dizaine la plus proche, puis compte.",
    "number-line-lander.far": "Cherche la dizaine la plus proche, puis compte.",
    "guess-jar-check.leftover": "Il reste des perles dans le tas. Mets-les toutes dans les rangées.",
    "guess-jar-check.uneven": "Remplis complètement chaque rangée avant de commencer la suivante.",
    "syllabus-g5-rounds-decimals-to-given-places.up": "Regarde le chiffre suivant. Il est 5 ou plus : on monte au repère plus grand.",
    "syllabus-g5-rounds-decimals-to-given-places.stay": "Regarde le chiffre suivant. Il est plus petit que 5 : on reste sur le repère plus petit.",
    "syllabus-g5-rounds-decimals-to-given-places.carry": "Le chiffre suivant est 5 ou plus : on monte. Le 9 passe à la position suivante.",
    "syllabus-g5-rounds-decimals-to-given-places.onlyNext": "Seul le chiffre juste après décide. Ignore ceux qui suivent.",
    "syllabus-g5-rounds-decimals-to-given-places.far": "Choisis un des deux repères tout près du nombre.",
    "count-and-ordinal-race.place.1": "1er",
    "count-and-ordinal-race.word.1": "premier",
    "ordinal-queue-puzzle.place.1": "1er",
    "count-and-ordinal-race.place.2": "2e",
    "count-and-ordinal-race.word.2": "deuxième",
    "ordinal-queue-puzzle.place.2": "2e",
    "count-and-ordinal-race.place.3": "3e",
    "count-and-ordinal-race.word.3": "troisième",
    "ordinal-queue-puzzle.place.3": "3e",
    "count-and-ordinal-race.place.4": "4e",
    "count-and-ordinal-race.word.4": "quatrième",
    "ordinal-queue-puzzle.place.4": "4e",
    "count-and-ordinal-race.place.5": "5e",
    "count-and-ordinal-race.word.5": "cinquième",
    "ordinal-queue-puzzle.place.5": "5e",
    "count-and-ordinal-race.place.6": "6e",
    "count-and-ordinal-race.word.6": "sixième",
    "ordinal-queue-puzzle.place.6": "6e",
    "count-and-ordinal-race.place.7": "7e",
    "count-and-ordinal-race.word.7": "septième",
    "ordinal-queue-puzzle.place.7": "7e",
    "count-and-ordinal-race.place.8": "8e",
    "count-and-ordinal-race.word.8": "huitième",
    "ordinal-queue-puzzle.place.8": "8e",
    "count-and-ordinal-race.place.9": "9e",
    "count-and-ordinal-race.word.9": "neuvième",
    "ordinal-queue-puzzle.place.9": "9e",
    "count-and-ordinal-race.place.10": "10e",
    "count-and-ordinal-race.word.10": "dixième",
    "ordinal-queue-puzzle.place.10": "10e",
    "word-number-snap.word.0": "zéro",
    "word-number-snap.word.1": "un",
    "word-number-snap.word.2": "deux",
    "word-number-snap.word.3": "trois",
    "word-number-snap.word.4": "quatre",
    "word-number-snap.word.5": "cinq",
    "word-number-snap.word.6": "six",
    "word-number-snap.word.7": "sept",
    "word-number-snap.word.8": "huit",
    "word-number-snap.word.9": "neuf",
    "word-number-snap.word.10": "dix",
    "word-number-snap.word.11": "onze",
    "word-number-snap.word.12": "douze",
    "word-number-snap.word.13": "treize",
    "word-number-snap.word.14": "quatorze",
    "word-number-snap.word.15": "quinze",
    "word-number-snap.word.16": "seize",
    "word-number-snap.word.17": "dix-sept",
    "word-number-snap.word.18": "dix-huit",
    "word-number-snap.word.19": "dix-neuf",
    "word-number-snap.word.20": "vingt",
    "word-number-snap.word.30": "trente",
    "word-number-snap.word.40": "quarante",
    "word-number-snap.word.50": "cinquante",
    "word-number-snap.word.60": "soixante",
    "word-number-snap.word.70": "soixante-dix",
    "word-number-snap.word.80": "quatre-vingts",
    "word-number-snap.word.90": "quatre-vingt-dix",
    "bundle-the-sticks.notTen": "9 bâtonnets, ce n'est pas encore une dizaine. Ajoute-en un.",
    "bundle-the-sticks.moreBundles": "Chaque groupe de 10 bâtonnets fait un fagot. Fais les autres fagots.",
    "bundle-the-sticks.none": "Glisse 10 bâtonnets dans le lien pour faire un fagot.",
    "ten-frame-trade-up.countEmpty": "C'est ce qu'il y a déjà. Compte les cases vides.",
    "ten-frame-trade-up.fullFrame": "Tu remplis seulement les cases vides. Compte-les.",
    "ten-frame-trade-up.offByOne": "Presque ! Recompte les cases vides.",
    "ten-frame-trade-up.notFull": "Le cadre n'est pas plein. Mets-en 10, puis échange.",
    "ten-frame-trade-up.nothing": "Remplis le cadre avec 10 jetons pour l'échanger contre une dizaine.",
    "tens-hundred-square-jump.byOnes": "Un saut de dix descend d'une ligne et tombe sur un zéro.",
    "tens-hundred-square-jump.jumpsOnly": "C'est le nombre de sauts. Dis le nombre où tu atterris.",
    "tens-hundred-square-jump.oneMore": "Un saut de trop. Arrête-toi après le dernier saut.",
    "tens-hundred-square-jump.oneShort": "Il manque un saut. Fais le dernier saut.",
    "tens-hundred-square-jump.wrongWay": "En reculant, le nombre perd dix à chaque saut.",
    "ten-rod-shop.short": "Il manque une barre. Compte les barres du panier.",
    "ten-rod-shop.over": "Une barre de trop. Compte les barres du panier.",
    "ten-rod-shop.wholeTens": "Ici, que des dizaines entières. Un cube vaut un, pas dix.",
    "ten-rod-shop.basket": "panier de barres",
    "ten-rod-shop.spare": "cube en plus",
    "build-it-with-blocks.swapped": "Les barres sont les dizaines, les cubes les unités. Vérifie chaque tapis.",
    "build-it-with-blocks.tensOnly": "Ajoute aussi des cubes sur le tapis des unités.",
    "build-it-with-blocks.onesOnly": "Ajoute aussi des barres sur le tapis des dizaines.",
    "build-it-with-blocks.recount": "Presque ! Recompte les barres et les cubes.",
    "build-it-with-blocks.tradeTen": "10 cubes font une barre. Prends une barre pour la dizaine.",
    "build-it-with-blocks.tens": "dizaines",
    "build-it-with-blocks.ones": "unités",
    "read-the-blocks.reversed": "Les dizaines d'abord : 3 barres = 30, 4 cubes = 4, donc 34.",
    "read-the-blocks.tensOnly": "Ce sont seulement les dizaines. Ajoute les cubes.",
    "read-the-blocks.countAll": "Une barre vaut 10, un cube vaut 1. Ne les compte pas tous comme 1.",
    "read-the-blocks.onesOnly": "Ce sont seulement les unités. Ajoute les barres.",
    "place-value-mat-flip.swapped": "Recompte : les barres vont dans les dizaines, les cubes dans les unités.",
    "place-value-mat-flip.wrong": "Compte d'abord les dizaines, puis les unités.",
    "place-value-mat-flip.tens": "dizaines",
    "place-value-mat-flip.ones": "unités",
    "digit-value-detective.tensPlace": "Un chiffre à la place des dizaines vaut ce nombre de dizaines.",
    "digit-value-detective.onesPlace": "Un chiffre à la place des unités vaut seulement lui-même.",
    "digit-value-detective.tens": "place des dizaines",
    "digit-value-detective.ones": "place des unités",
    "swap-the-digits.unchanged": "Les cartes n'ont pas bougé. Échange les dizaines et les unités.",
    "swap-the-digits.mixed": "Utilise les deux chiffres du nombre. Échange-les.",
    "swap-the-digits.tensFirst": "Regarde d'abord la place des dizaines : elle compte le plus.",
    "swap-the-digits.same": "Le même chiffre deux fois : échanger ne change rien.",
    "swap-the-digits.tens": "dizaines",
    "swap-the-digits.ones": "unités",
    "swap-the-digits.bigger": "plus grand",
    "swap-the-digits.smaller": "plus petit",
    "swap-the-digits.sameNumber": "le même",
    "bond-pairs-memory.needTwo": "Une paire, c'est deux cartes. Touche deux cartes qui font le nombre.",
    "bond-pairs-memory.near": "Pas tout à fait. Compte les deux cartes ensemble : combien en faut-il de plus ?",
    "swap-and-check-towers.zoneFirst": "première tour",
    "swap-and-check-towers.zoneSecond": "deuxième tour",
    "swap-and-check-towers.slotFirst": "premier nombre",
    "swap-and-check-towers.slotSecond": "deuxième nombre",
    "swap-and-check-towers.slotTotal": "résultat",
    "swap-and-check-towers.order": "Construis d'abord le premier nombre, puis le second.",
    "swap-and-check-towers.bigFirst": "Commence par le plus grand nombre : construis d'abord la plus grande tour.",
    "swap-and-check-towers.allCubes": "Utilise tous les cubes. Mêmes cubes, même total.",
    "swap-and-check-towers.unchanged": "Les nombres n'ont pas changé de place. Mets le second nombre en premier.",
    "swap-and-check-towers.total": "Échanger ne change pas le total. Vérifie le total.",
    "friendly-pairs-trio.pairOnly": "Cherche d'abord deux nombres qui font 10. Touche la paire.",
    "friendly-pairs-trio.find": "Cherche d'abord deux nombres qui font 10.",
    "friendly-pairs-trio.off": "Presque ! Fais d'abord des dizaines : associe les nombres qui font 10, puis additionne.",
    "three-dice-ten-hunt.pairOnly": "Ce sont seulement deux dés. Ajoute aussi le troisième.",
    "three-dice-ten-hunt.firstOnly": "Trouve les deux dés qui vont ensemble, puis ajoute le dernier.",
    "three-dice-ten-hunt.off": "Presque ! Additionne d'abord la paire, puis le troisième dé.",
    "three-kinds-of-minus.zoneGone": "enlevés",
    "three-kinds-of-minus.notMoved": "Rien n'a été enlevé. Glisse ceux qui partent.",
    "three-kinds-of-minus.oneOff": "Presque ! Enlève exactement le nombre de l'histoire.",
    "three-kinds-of-minus.left": "Retirer : on part du tout, on enlève, on compte ce qui reste.",
    "three-kinds-of-minus.add": "C'est une histoire de moins. N'additionne pas.",
    "three-kinds-of-minus.big": "C'est un des groupes. Cherche combien de plus.",
    "three-kinds-of-minus.line": "Aligne-les et compte ceux en plus.",
    "three-kinds-of-minus.shown": "C'est ce qu'on voit. Compte ceux qui sont cachés.",
    "three-kinds-of-minus.total": "C'est le total. Enlève ceux que tu vois.",
    "difference-towers.zoneTall": "tour la plus haute",
    "difference-towers.zoneShort": "tour la plus basse",
    "difference-towers.zoneGap": "la différence",
    "difference-towers.notMoved": "Aligne-les. Les cubes qui dépassent sont la différence.",
    "difference-towers.oneLeft": "Un cube de plus dépasse. Déplace-le aussi.",
    "difference-towers.tooMany": "Seuls les cubes qui dépassent vont dans la boîte.",
    "fact-family-houses.roomAddSmall": "petit + grand",
    "fact-family-houses.roomAddBig": "grand + petit",
    "fact-family-houses.roomSubBig": "total - grand",
    "fact-family-houses.roomSubSmall": "total - petit",
    "fact-family-houses.wrongRoom": "Les additions vont dans les pièces d'addition, les soustractions dans les autres.",
    "fact-family-houses.order": "Mêmes nombres, mais vérifie lequel vient en premier.",
    "fact-family-houses.stay": "Les trois nombres restent dans la famille. Choisis la phrase qui les utilise.",
    "tens-ones-blocks-add.zoneTens": "tapis des dizaines",
    "tens-ones-blocks-add.zoneOnes": "tapis des unités",
    "tens-ones-blocks-add.moreToAdd": "Il reste des blocs dans la pile. Ajoute tous ceux qu'il faut.",
    "tens-ones-blocks-add.tooMany": "C'est trop. Ajoute seulement ce que dit l'opération.",
    "tens-ones-blocks-add.tensWithTens": "Les dizaines vont avec les dizaines, les unités avec les unités.",
    "tens-ones-blocks-add.regroup": "10 unités font 1 dizaine. Échange-les !",
    "tens-ones-blocks-add.forgot": "N'oublie pas la nouvelle dizaine.",
    "tens-then-ones-jump-line.tensOnly": "Tu as sauté seulement les dizaines. Saute maintenant les unités.",
    "tens-then-ones-jump-line.onesOnly": "Saute d'abord les dizaines, puis les unités.",
    "tens-then-ones-jump-line.tensAsOnes": "Un saut de dizaines vaut 10 à chaque fois.",
    "tens-then-ones-jump-line.wrongWay": "Quand on enlève, le nombre devient plus petit.",
    "trade-ten-for-ones.zoneBox": "boîte d'échange",
    "trade-ten-for-ones.notTen": "Échange exactement dix unités contre une dizaine.",
    "trade-ten-for-ones.noTrade": "10 unités font 1 dizaine. Échange-les !",
    "trade-ten-for-ones.regroup": "10 unités font 1 dizaine. Échange-les !",
    "trade-ten-for-ones.breakTen": "Pas assez d'unités. Casse d'abord une dizaine en 10 unités.",
    "trade-ten-for-ones.flipped": "Enlève le petit nombre du grand, les unités des unités.",
    "trade-ten-for-ones.forgot": "N'oublie pas la dizaine échangée.",
    "sticker-sheet-groups.uneven": "Chaque groupe doit avoir le même nombre.",
    "sticker-sheet-groups.undealt": "Mets chaque autocollant sur une feuille.",
    "sticker-sheet-groups.sheet": "feuille",
    "array-turner.same": "Mêmes points, même total. Remplis chaque place.",
    "array-turner.turn": "Tourne-le : les lignes deviennent des colonnes.",
    "array-turner.slotFirst": "premier nombre",
    "array-turner.slotSecond": "deuxième nombre",
    "array-turner.slotTotal": "résultat",
    "share-or-group-sort.sharing": "partager entre",
    "share-or-group-sort.grouping": "groupes de",
    "share-or-group-sort.hint": "Partager : combien dans chacun ? Regrouper : combien de groupes ?",
    "table-track-runner.step": "Chaque saut a la même taille. Compte les sauts : 5, 10, 15.",
    "table-track-runner.oneMore": "Un saut de trop. Arrête-toi au dernier atterrissage.",
    "table-track-runner.oneShort": "Il manque un saut. Fais le dernier saut.",
    "table-track-runner.hopsOnly": "C'est le nombre de sauts. Dis où le coureur atterrit.",
    "within-ten-flash-race.first": "C'est seulement le premier nombre. Mets les deux nombres ensemble.",
    "within-ten-flash-race.take": "Enlever : pars du premier nombre et enlève le second.",
    "within-ten-flash-race.missing": "Compte combien il en faut de plus pour arriver au total.",
    "within-ten-flash-race.off": "Presque ! Recompte les points du cadre de dix.",
    "count-on-dice-jump.startBig": "Pars du grand nombre, puis compte en avant.",
    "count-on-dice-jump.countStart": "Ne compte pas le nombre de départ. Compte les sauts après lui.",
    "count-on-dice-jump.diceOnly": "C'est le dé. Pars du grand nombre et saute autant de fois.",
    "count-on-dice-jump.off": "Presque ! Saute un par un depuis le départ.",
    "make-ten-frames.zoneFrame": "cadre de dix",
    "make-ten-frames.fillFirst": "Remplis d'abord le cadre jusqu'à dix.",
    "make-ten-frames.notFull": "Le cadre n'est pas encore plein. Ajoute des jetons.",
    "make-ten-frames.onlyTen": "C'est la dizaine. Ajoute aussi les jetons en plus.",
    "make-ten-frames.off": "Presque ! Fais d'abord dix, puis ajoute le reste.",
    "double-mirror-dominoes.bothSides": "Un double a la même chose des deux côtés.",
    "double-mirror-dominoes.halfShown": "C'est un seul côté. Un double a la même chose des deux côtés.",
    "double-mirror-dominoes.off": "Presque ! Les deux côtés doivent être pareils.",
    "double-mirror-dominoes.wholeShown": "C'est le tout. Une moitié est l'une de deux parts égales.",
    "near-double-detective.zoneDouble": "le double",
    "near-double-detective.zoneExtra": "un de plus",
    "near-double-detective.doubleFirst": "Construis d'abord le double : le même nombre deux fois.",
    "near-double-detective.extraOne": "Mets un seul jeton dans le plateau un de plus.",
    "near-double-detective.onlyDouble": "Ce n'est que le double. Ajoute un de plus.",
    "near-double-detective.biggerDouble": "C'est le plus grand double. Enlève un.",
    "near-double-detective.off": "Presque ! Utilise un double et un de plus.",
    "think-add-to-subtract.zoneKnown": "le petit nombre",
    "think-add-to-subtract.zoneGap": "l'écart",
    "think-add-to-subtract.notMoved": "Que dois-je ajouter au petit nombre pour atteindre le grand ?",
    "think-add-to-subtract.oneLeft": "Pas encore. Continue d'ajouter jusqu'au grand nombre.",
    "think-add-to-subtract.stays": "Le petit nombre reste. Ajoute par-dessus.",
    "think-add-to-subtract.sentence": "Pense : que dois-je ajouter au petit nombre pour atteindre le grand ?",
    "think-add-to-subtract.off": "Presque ! Compte en avant du petit nombre jusqu'au grand.",
    "subtract-through-ten.onesFirst": "Enlève d'abord les unités pour arriver à dix.",
    "subtract-through-ten.extrasOnly": "Ce n'est que la première étape. Enlève aussi le reste.",
    "subtract-through-ten.allAtOnce": "C'est tout ce qu'on enlève. Dis combien il en reste.",
    "subtract-through-ten.off": "Presque ! Va d'abord à dix, puis enlève le reste.",
    "ten-lift-tower.onesStay": "Seul le chiffre des dizaines change.",
    "ten-lift-tower.noChange": "Monte ou enlève une dizaine. Le nombre change de 10.",
    "ten-lift-tower.wrongWay": "Vérifie le sens : monter une dizaine, c'est plus ; en enlever, c'est moins.",
    "ten-lift-tower.off": "Presque ! Change les dizaines de un.",
    "bridge-the-ten-hopscotch.hopTen": "Saute d'abord à la dizaine suivante.",
    "bridge-the-ten-hopscotch.onlyTen": "Ce n'est que le premier saut. Fais aussi le reste.",
    "bridge-the-ten-hopscotch.forgotTen": "Tu as passé une dizaine. Le chiffre des dizaines augmente.",
    "bridge-the-ten-hopscotch.off": "Presque ! Compte les sauts après la dizaine.",
    "back-over-ten-hop.hopBack": "Recule d'abord jusqu'à la dizaine.",
    "back-over-ten-hop.onlyTen": "Ce n'est que le premier saut. Recule aussi du reste.",
    "back-over-ten-hop.swapped": "Enlève les unités à partir de la dizaine, pas l'inverse.",
    "back-over-ten-hop.off": "Presque ! Compte les sauts après la dizaine.",
    "bridge-down-number-line.land": "Pose-toi sur la dizaine, puis saute encore.",
    "bridge-down-number-line.order": "Pose-toi d'abord sur la dizaine, puis saute encore.",
    "bridge-down-number-line.wholeJump": "Coupe le saut en deux. Le premier tombe sur la dizaine.",
    "bridge-down-number-line.landing": "Chaque saut finit sur un nombre d'arrivée. Vérifie-les.",
    "bridge-down-number-line.slotStart": "départ",
    "bridge-down-number-line.slotJump1": "premier saut",
    "bridge-down-number-line.slotLand1": "arrive sur",
    "bridge-down-number-line.slotJump2": "second saut",
    "bridge-down-number-line.slotLand2": "arrive sur",
    "tens-twin-facts.twin": "3 unités + 4 unités, donc 3 dizaines + 4 dizaines.",
    "tens-twin-facts.onesOnly": "C'est le fait des unités. Le jumeau des dizaines est dix fois plus grand.",
    "tens-twin-facts.stuck": "Ne colle pas les nombres. Compte des dizaines : le fait donne combien.",
    "tens-twin-facts.off": "Presque ! Utilise le fait, puis dis-le en dizaines.",
    "partition-and-jump.tensFirst": "Saute d'abord les dizaines, puis les unités.",
    "partition-and-jump.tensOnly": "Tu as sauté seulement les dizaines. Saute maintenant les unités.",
    "partition-and-jump.onesOnly": "Tu as sauté seulement les unités. Saute aussi les dizaines.",
    "partition-and-jump.tensAsOnes": "Un saut de dizaines vaut 10 à chaque fois.",
    "partition-and-jump.wrongWay": "Quand on enlève, le nombre devient plus petit.",
    "plus-or-minus-story-sort.zoneJoin": "+ ajouter (plus)",
    "plus-or-minus-story-sort.zoneTake": "- enlever (moins)",
    "plus-or-minus-story-sort.hint": "Ajouter fait plus. Enlever fait moins.",
    "plus-or-minus-story-sort.join0": "5 oiseaux. 3 de plus arrivent.",
    "plus-or-minus-story-sort.join1": "Mia a 4 étoiles. Elle en reçoit 2.",
    "plus-or-minus-story-sort.join2": "6 canards. 4 de plus arrivent.",
    "plus-or-minus-story-sort.join3": "Léo a 7 billes. Il en trouve 3.",
    "plus-or-minus-story-sort.join4": "8 enfants jouent. 6 de plus se joignent à eux.",
    "plus-or-minus-story-sort.join5": "9 livres. On en ajoute 4.",
    "plus-or-minus-story-sort.join6": "Sam cueille 10 fleurs, puis 7 de plus.",
    "plus-or-minus-story-sort.join7": "11 voitures. 3 de plus arrivent.",
    "plus-or-minus-story-sort.take0": "7 biscuits. On en mange 3.",
    "plus-or-minus-story-sort.take1": "9 ballons. 4 s'envolent.",
    "plus-or-minus-story-sort.take2": "Tom a 8 bonbons. Il en donne 2.",
    "plus-or-minus-story-sort.take3": "10 canards. 6 s'en vont.",
    "plus-or-minus-story-sort.take4": "12 crayons. On en sort 5.",
    "plus-or-minus-story-sort.take5": "Zoé a 14 autocollants. Elle en utilise 6.",
    "plus-or-minus-story-sort.take6": "15 enfants dans un bus. 8 descendent.",
    "plus-or-minus-story-sort.take7": "11 poissons. 4 vont dans un autre aquarium.",
    "plus-or-minus-story-sort.part0": "3 voitures rouges et 4 bleues.",
    "plus-or-minus-story-sort.part1": "8 filles et 7 garçons.",
    "plus-or-minus-story-sort.part2": "5 pommes vertes et 6 rouges.",
    "plus-or-minus-story-sort.part3": "9 vaches et 5 moutons.",
    "plus-or-minus-story-sort.part4": "4 chats et 6 chiens.",
    "plus-or-minus-story-sort.part5": "7 perles rouges et 8 bleues.",
    "plus-or-minus-story-sort.compare0": "Ben a 9 cartes. Ella en a 5.",
    "plus-or-minus-story-sort.compare1": "Une tour rouge a 8 cubes. Une bleue en a 12.",
    "plus-or-minus-story-sort.compare2": "Kim a 10 coquillages. Raj en a 7.",
    "plus-or-minus-story-sort.compare3": "14 garçons et 9 filles.",
    "plus-or-minus-story-sort.compare4": "Nina a 13 autocollants. Omar en a 8.",
    "plus-or-minus-story-sort.compare5": "Un chien a 4 jouets. Un chat en a 11.",
    "story-type-detective.zoneJoin": "ajouter",
    "story-type-detective.zoneTake": "enlever",
    "story-type-detective.zonePart": "deux parties font le tout",
    "story-type-detective.zoneCompare": "comparer",
    "story-type-detective.hint": "Deux groupes qui restent ensemble font un tout. Ce qui change arrive ou part. Comparer demande combien de plus.",
    "story-type-detective.join0": "5 oiseaux. 3 de plus arrivent.",
    "story-type-detective.join1": "Mia a 4 étoiles. Elle en reçoit 2.",
    "story-type-detective.join2": "6 canards. 4 de plus arrivent.",
    "story-type-detective.join3": "Léo a 7 billes. Il en trouve 3.",
    "story-type-detective.join4": "8 enfants jouent. 6 de plus se joignent à eux.",
    "story-type-detective.join5": "9 livres. On en ajoute 4.",
    "story-type-detective.join6": "Sam cueille 10 fleurs, puis 7 de plus.",
    "story-type-detective.join7": "11 voitures. 3 de plus arrivent.",
    "story-type-detective.take0": "7 biscuits. On en mange 3.",
    "story-type-detective.take1": "9 ballons. 4 s'envolent.",
    "story-type-detective.take2": "Tom a 8 bonbons. Il en donne 2.",
    "story-type-detective.take3": "10 canards. 6 s'en vont.",
    "story-type-detective.take4": "12 crayons. On en sort 5.",
    "story-type-detective.take5": "Zoé a 14 autocollants. Elle en utilise 6.",
    "story-type-detective.take6": "15 enfants dans un bus. 8 descendent.",
    "story-type-detective.take7": "11 poissons. 4 vont dans un autre aquarium.",
    "story-type-detective.part0": "3 voitures rouges et 4 bleues.",
    "story-type-detective.part1": "8 filles et 7 garçons.",
    "story-type-detective.part2": "5 pommes vertes et 6 rouges.",
    "story-type-detective.part3": "9 vaches et 5 moutons.",
    "story-type-detective.part4": "4 chats et 6 chiens.",
    "story-type-detective.part5": "7 perles rouges et 8 bleues.",
    "story-type-detective.compare0": "Ben a 9 cartes. Ella en a 5.",
    "story-type-detective.compare1": "Une tour rouge a 8 cubes. Une bleue en a 12.",
    "story-type-detective.compare2": "Kim a 10 coquillages. Raj en a 7.",
    "story-type-detective.compare3": "14 garçons et 9 filles.",
    "story-type-detective.compare4": "Nina a 13 autocollants. Omar en a 8.",
    "story-type-detective.compare5": "Un chien a 4 jouets. Un chat en a 11.",
    "hidden-number-stories.zoneCup": "sous le gobelet",
    "hidden-number-stories.zoneKnown": "à côté du gobelet",
    "hidden-number-stories.zonePile": "jetons de réserve",
    "hidden-number-stories.tooFew": "L'histoire n'est pas encore équilibrée. Mets-en plus sous le gobelet.",
    "hidden-number-stories.tooMany": "C'est trop. Essaie d'en mettre moins sous le gobelet.",
    "cube-bar-story.zoneOne": "première partie",
    "cube-bar-story.zoneTwo": "seconde partie",
    "cube-bar-story.zonePile": "cubes",
    "cube-bar-story.tooFew": "La barre doit montrer le total. Ajoute des cubes à cette partie.",
    "cube-bar-story.tooMany": "La barre est trop longue. Enlève des cubes de cette partie.",
    "story-to-sentence-match.sign": "Ajouter veut dire plus. Enlever veut dire moins.",
    "story-to-sentence-match.order": "Relis l'histoire. Quel nombre vient en premier ?",
    "story-to-sentence-match.total": "Le total va après le signe égal.",
    "story-to-sentence-match.hidden": "Le nombre que tu ne connais pas va dans la place vide.",
    "tell-how-you-know.start": "D'abord, on part du nombre qu'on a.",
    "tell-how-you-know.order": "Raconte dans l'ordre : le départ, puis ajouter ou enlever, puis la réponse.",
    "tell-how-you-know.spare": "Une carte n'appartient pas à cette histoire. Laisse-la de côté.",
    "explain-it-to-the-puppet.count": "Recompte les jetons, un par un.",
    "explain-it-to-the-puppet.puppet": "La marionnette s'est trompée. Compte chaque jeton une seule fois.",
    "explain-it-to-the-puppet.sign": "Regarde le signe : ajouter, c'est plus, enlever, c'est moins.",
    "spot-the-wrong-answer.countBack": "Recompte à rebours pour vérifier la réponse.",
    "spot-the-wrong-answer.swap": "Échange les nombres : le total doit être le même.",
    "spot-the-wrong-answer.draw": "Dessine-le et recompte pour vérifier.",
    "spot-the-wrong-answer.puppet": "C'est la réponse de la marionnette. Elle n'est pas juste. Revérifie.",
    "mystery-rule-sort.groupA": "comme le premier exemple",
    "mystery-rule-sort.groupB": "comme le second exemple",
    "mystery-rule-sort.other": "autre",
    "mystery-rule-sort.common": "Qu'ont en commun les deux exemples ? Cherche la même couleur, la même forme ou le même genre.",
    "carroll-table-fill.redCircle": "rond et rouge",
    "carroll-table-fill.blueCircle": "rond et bleu",
    "carroll-table-fill.redSquare": "carré et rouge",
    "carroll-table-fill.blueSquare": "carré et bleu",
    "carroll-table-fill.none": "aucune case",
    "carroll-table-fill.animalFly": "animal qui vole",
    "carroll-table-fill.animalWalk": "animal qui ne vole pas",
    "carroll-table-fill.thingFly": "pas un animal, vole",
    "carroll-table-fill.thingGround": "pas un animal, ne vole pas",
    "carroll-table-fill.row": "Regarde la ligne et la colonne. Les deux mots doivent être vrais pour l'objet.",
    "venn-hoops-sort.both": "dans les deux cerceaux",
    "venn-hoops-sort.outside": "dans aucun cerceau",
    "venn-hoops-sort.hoopA": "premier cerceau",
    "venn-hoops-sort.hoopB": "second cerceau",
    "venn-hoops-sort.s1a": "a des ailes seulement",
    "venn-hoops-sort.s1b": "est un animal de maison seulement",
    "venn-hoops-sort.s2a": "jaune seulement",
    "venn-hoops-sort.s2b": "est un fruit seulement",
    "venn-hoops-sort.s3a": "vit dans l'eau seulement",
    "venn-hoops-sort.s3b": "peut voler seulement",
    "venn-hoops-sort.s4a": "rond seulement",
    "venn-hoops-sort.s4b": "rouge seulement",
    "venn-hoops-sort.animals": "animaux",
    "venn-hoops-sort.food": "nourriture",
    "venn-hoops-sort.vehicles": "véhicules",
    "venn-hoops-sort.hint": "Pas ici. Va-t-il dans un cerceau, dans les deux ou dans aucun ?",
    "pictogram-build.apples": "pommes",
    "pictogram-build.bananas": "bananes",
    "pictogram-build.pears": "poires",
    "pictogram-build.grapes": "raisins",
    "pictogram-build.hint": "Une image pour chacun, dans la colonne de son genre.",
    "block-graph-stack.zonePile": "boîte de blocs",
    "block-graph-stack.red": "votes rouges",
    "block-graph-stack.blue": "votes bleus",
    "block-graph-stack.green": "votes verts",
    "block-graph-stack.yellow": "votes jaunes",
    "block-graph-stack.same": "Autant de blocs que de votes. Recompte chaque colonne.",
    "block-graph-stack.fewest": "Le moins, c'est la colonne la plus courte.",
    "more-or-fewer-detective.pair": "Associe-les un pour un. Les restes disent combien de plus.",
    "more-or-fewer-detective.leftover": "Compte ceux qui restent après les avoir associés.",
    "more-or-fewer-detective.fewer": "Moins, c'est le plus petit groupe. Associe-les pour voir combien de moins.",
    "bag-of-colours-guess.most": "Le plus probable ne veut pas dire toujours. La couleur qui est la plus nombreuse dans le sac sort le plus souvent.",
    "bag-of-colours-guess.close": "Presque ! Compte chaque couleur dans le sac et choisis le plus gros groupe.",
    "left-right-simon.left": "gauche",
    "left-right-simon.right": "droite",
    "left-right-simon.leftHand": "Ta main gauche est celle qui fait un L avec le pouce et l'index.",
    "left-right-simon.swap": "Revérifie l'appel de Simon : celui-ci est l'autre main.",
    "left-right-simon.order": "Les appels de Simon vont dans l'ordre. Écoute le premier, puis le suivant.",
    "follow-my-steps.back": "Reculer, c'est aller dans l'autre sens. Compte les pas en arrière.",
    "follow-my-steps.short": "Pas assez loin. Recompte les pas.",
    "follow-my-steps.far": "Un pas de trop. Arrête-toi plus tôt.",
    "turn-the-puppet.quarterRight": "quart de tour à droite",
    "turn-the-puppet.quarterLeft": "quart de tour à gauche",
    "turn-the-puppet.half": "demi-tour",
    "turn-the-puppet.quarter": "Un quart de tour, c'est un coin. Un demi-tour, c'est deux coins.",
    "turn-the-puppet.direction": "Regarde de quel côté la marionnette tourne : droite ou gauche.",
    "g1-route-robot-grid.short": "Le robot s'arrête avant le jeton. Ajoute une carte.",
    "g1-route-robot-grid.far": "Le robot dépasse le jeton. Enlève une carte.",
    "g1-route-robot-grid.turn": "Vérifie chaque flèche : va-t-elle dans le bon sens ?",
    "floor-robot-obstacle-course.rock": "Boing ! Un rocher bloque le chemin. Contourne-le.",
    "floor-robot-obstacle-course.short": "Le robot n'a pas encore atteint le jeton. Ajoute une carte.",
    "floor-robot-obstacle-course.far": "Le robot a dépassé le jeton. Enlève une carte.",
    "classroom-plan-hunt.two": "Lis les deux indices. L'endroit doit répondre aux deux.",
    "classroom-plan-hunt.three": "Lis les trois indices. L'endroit doit répondre à tous.",
    "classroom-plan-hunt.next": "À côté veut dire tout près, qui touche son côté.",
    "classroom-plan-hunt.above": "Au-dessus veut dire juste en haut, dans la même colonne.",
    "classroom-plan-hunt.below": "En dessous veut dire juste en bas, dans la même colonne.",
    "shape-name-hunt.ovalDecoy": "Celui-là est un ovale, étiré. Un cercle est rond partout.",
    "shape-name-hunt.sides": "Celui-là a 4 côtés. Compte encore !",
    "tilted-shape-sort.circle": "cercle",
    "tilted-shape-sort.square": "carré",
    "tilted-shape-sort.triangle": "triangle",
    "tilted-shape-sort.rect": "rectangle",
    "tilted-shape-sort.turn": "Tourner une forme ne la change pas. Compte ses côtés et ses coins.",
    "tilted-shape-sort.stretch": "Étirée ou aplatie, une forme garde son nom. Compte ses côtés.",
    "what-makes-a-triangle.exactly": "Un triangle a exactement 3 côtés et 3 coins.",
    "what-makes-a-triangle.gap": "Cette forme a un trou ou un dessus plat. Un triangle a 3 côtés.",
    "sides-and-corners-count.match": "Compte les côtés. Il y a toujours autant de côtés que de coins.",
    "mystery-solid-bag.sphere": "sphère",
    "mystery-solid-bag.cube": "cube",
    "mystery-solid-bag.cuboid": "boîte (pavé)",
    "mystery-solid-bag.cylinder": "cylindre",
    "mystery-solid-bag.cone": "cône",
    "mystery-solid-bag.pyramid": "pyramide",
    "shape-scavenger-hunt.flat": "Celui-là est plat, comme un dessin. Une forme solide peut se tenir dans la main.",
    "tangram-house.noFit": "Ça ne rentre pas ici. Tourne-le et essaie encore.",
    "dot-paper-twin.count": "Compte vers la droite, puis vers le haut, du coin jusqu'à chaque point.",
    "dot-paper-twin.extra": "Un point n'est pas au même endroit que dans le modèle.",
    "dot-paper-twin.missing": "Il manque un point. Regarde le modèle.",
    "dot-paper-twin.flipped": "Ta figure est retournée. Regarde dans quel sens va le modèle.",
    "curved-or-straight-sort.zoneStraight": "droit",
    "curved-or-straight-sort.zoneCurved": "courbe",
    "curved-or-straight-sort.bends": "S'il s'incurve, il est courbe. Si une règle se pose dessus, il est droit.",
    "coin-snap.look": "Regarde le nombre sur chaque pièce. Le même nombre veut dire la même valeur.",
    "coin-snap.shape": "Même forme, mais les nombres sont différents, donc les pièces ne sont pas pareilles.",
    "coin-snap.same": "Ces deux-là disent le même nombre, donc SNAP !",
    "coin-value-sort.value": "Une pièce vaut le nombre qui est écrit dessus.",
    "coin-value-sort.shelf1": "vaut 1",
    "coin-value-sort.shelf2": "vaut 2",
    "coin-value-sort.shelf5": "vaut 5",
    "coin-value-sort.shelf10": "vaut 10",
    "coin-value-sort.shelf20": "vaut 20",
    "coin-value-sort.shelf50": "vaut 50",
    "coin-swap-shop.notEqual": "Ça ne fait pas la même valeur.",
    "coin-swap-shop.count": "Additionne les pièces que tu donnes. Font-elles autant que celle que tu échanges ?",
    "count-the-fives-purse.skip": "Compte de la valeur de la pièce en la valeur de la pièce. Pour les 5 : 5, 10, 15.",
    "count-the-fives-purse.missed": "Une pièce a été oubliée. Touche chaque pièce une fois.",
    "coin-row-race.gap": "Pas encore : il manque une pièce à la rangée.",
    "coin-row-race.over": "Une pièce de trop. Reprends une pièce.",
    "coin-row-race.zonePile": "boîte de pièces",
    "coin-row-race.zoneRow": "la rangée",
    "coin-row-race.coin": "Une plus grosse pièce demande moins de pièces pour arriver au but.",
    "purse-total-puzzle.big": "Commence par la plus grosse pièce, puis compte en avançant.",
    "purse-total-puzzle.total": "Additionne de nouveau les pièces, la plus grosse d'abord, pour trouver le total.",
    "purse-total-puzzle.spare": "Une pièce n'est pas dans cette bourse. Laisse-la de côté.",
    "purse-total-puzzle.slotTotal": "total",
    "corner-shop-pay.short": "Tu n'as pas encore assez payé. Ajoute une autre pièce.",
    "corner-shop-pay.over": "C'est trop. Paie exactement le prix.",
    "corner-shop-pay.slotCounter": "comptoir",
    "purse-or-price.zoneBuy": "Je peux l'acheter",
    "purse-or-price.zoneNo": "pas assez",
    "purse-or-price.compare": "Compare ta bourse avec le prix. En as-tu autant ou plus ?",
    "enough-or-short.zoneEnough": "assez",
    "enough-or-short.zoneShort": "pas assez",
    "enough-or-short.short": "Le client a moins que le prix. Compte combien il en faut de plus.",
    "enough-or-short.equal": "Avoir exactement le prix, c'est assez.",
    "enough-or-short.more": "Enlève le plus petit montant du prix pour trouver combien il en faut de plus.",
    "set-the-clock-hour.shortHand": "La petite aiguille indique l'heure.",
    "set-the-clock-hour.longHand": "À l'heure pile, la grande aiguille pointe tout droit vers le 12.",
    "set-the-clock-hour.swapped": "Les aiguilles sont à l'envers. La petite aiguille est pour l'heure.",
    "half-past-clock-set.halfway": "À la demie, la petite aiguille est entre deux nombres.",
    "half-past-clock-set.six": "À la demie, la grande aiguille pointe vers le 6.",
    "half-past-clock-set.swapped": "Les aiguilles sont à l'envers. La grande aiguille est pour les minutes.",
    "half-past-clock-set.nextHour": "À 3 heures et demie, la petite aiguille a dépassé le 3 mais n'a pas atteint le 4.",
    "hour-or-half-sort.zoneOclock": "heure pile",
    "hour-or-half-sort.zoneHalf": "et demie",
    "hour-or-half-sort.minute": "Grande aiguille sur le 12 : heure pile. Grande aiguille sur le 6 : et demie.",
    "clock-match-snap.noMatch": "Ça ne va pas ensemble. Regarde la grande aiguille, puis la petite.",
    "digital-twin-writer.halfPast": "La demie, c'est :30, avec la grande aiguille sur le 6.",
    "digital-twin-writer.onHour": "À l'heure pile, les chiffres finissent par :00.",
    "digital-twin-writer.hourHand": "La petite aiguille donne l'heure, avant les deux-points.",
    "digital-twin-writer.swapped": "Tu as inversé les aiguilles. La grande aiguille donne les minutes.",
    "race-the-sand-timer.stillGoing": "Celui-là continuait encore, donc il dure plus longtemps.",
    "race-the-sand-timer.shorter": "Regarde celui qui a fini en premier : il dure moins longtemps.",
    "race-the-sand-timer.order": "Lance chacun. Celui qui s'arrête en premier dure le moins longtemps.",
    "race-the-sand-timer.shortest": "dure le moins",
    "race-the-sand-timer.longest": "dure le plus",
    "seconds-minutes-hours-sort.zoneSeconds": "secondes",
    "seconds-minutes-hours-sort.zoneMinutes": "minutes",
    "seconds-minutes-hours-sort.zoneHours": "heures",
    "seconds-minutes-hours-sort.hint": "Un claquement de mains prend des secondes, se brosser les dents des minutes, un film des heures.",
    "how-long-does-it-take.unitSeconds": "secondes",
    "how-long-does-it-take.unitMinutes": "minutes",
    "how-long-does-it-take.unitHours": "heures",
    "how-long-does-it-take.hint": "Appuie sur Lecture et regarde : les choses courtes prennent des secondes, les plus longues des minutes, les plus longues encore des heures.",
    "days-of-week-order.start": "La semaine commence le lundi.",
    "days-of-week-order.after0": "Après lundi vient mardi.",
    "days-of-week-order.after1": "Après mardi vient mercredi.",
    "days-of-week-order.after2": "Après mercredi vient jeudi.",
    "days-of-week-order.after3": "Après jeudi vient vendredi.",
    "days-of-week-order.after4": "Après vendredi vient samedi.",
    "days-of-week-order.after5": "Après samedi vient dimanche.",
    "days-of-week-order.after6": "Après dimanche vient lundi.",
    "yesterday-today-tomorrow.today": "Aujourd'hui, c'est le jour avec le soleil.",
    "yesterday-today-tomorrow.yesterday": "Hier, c'est le jour d'avant aujourd'hui.",
    "yesterday-today-tomorrow.tomorrow": "Demain, c'est le jour d'après aujourd'hui.",
    "yesterday-today-tomorrow.wrap": "Après le dimanche, une nouvelle semaine commence par le lundi.",
    "year-wheel-builder.month0": "janvier",
    "year-wheel-builder.month1": "février",
    "year-wheel-builder.month2": "mars",
    "year-wheel-builder.month3": "avril",
    "year-wheel-builder.month4": "mai",
    "year-wheel-builder.month5": "juin",
    "year-wheel-builder.month6": "juillet",
    "year-wheel-builder.month7": "août",
    "year-wheel-builder.month8": "septembre",
    "year-wheel-builder.month9": "octobre",
    "year-wheel-builder.month10": "novembre",
    "year-wheel-builder.month11": "décembre",
    "year-wheel-builder.winter": "Hiver",
    "year-wheel-builder.spring": "Printemps",
    "year-wheel-builder.summer": "Été",
    "year-wheel-builder.autumn": "Automne",
    "year-wheel-builder.after0": "Après janvier vient février.",
    "year-wheel-builder.after1": "Après février vient mars.",
    "year-wheel-builder.after2": "Après mars vient avril.",
    "year-wheel-builder.after3": "Après avril vient mai.",
    "year-wheel-builder.after4": "Après mai vient juin.",
    "year-wheel-builder.after5": "Après juin vient juillet.",
    "year-wheel-builder.after6": "Après juillet vient août.",
    "year-wheel-builder.after7": "Après août vient septembre.",
    "year-wheel-builder.after8": "Après septembre vient octobre.",
    "year-wheel-builder.after9": "Après octobre vient novembre.",
    "year-wheel-builder.after10": "Après novembre vient décembre.",
    "year-wheel-builder.after11": "Après décembre vient janvier.",
    "year-wheel-builder.seasons": "Les saisons tournent : hiver, printemps, été, automne.",
    "g1-compare-order-length.shortest": "le plus court",
    "g1-compare-order-length.longest": "le plus long",
    "g1-compare-order-length.baseline": "Pars de la même ligne, puis compare où chacun se termine.",
    "g1-compare-order-length.swapped": "Deux sont à l'envers. Compare de nouveau les voisins.",
    "g1-compare-order-length.arrow": "Regarde les étiquettes : le plus court à un bout, le plus long à l'autre.",
    "string-stick-compare.carry": "Utilise la ficelle pour reporter la longueur de l'un à l'autre.",
    "string-stick-compare.start": "Regarde où chacun commence. Aligne d'abord les débuts.",
    "fit-through-the-door.sticksOut": "Trop long : ça dépasse de la porte.",
    "fit-through-the-door.gap": "Il reste un espace, donc c'est plus court que la porte.",
    "lay-it-end-to-end.zoneTray": "le long de l'objet",
    "lay-it-end-to-end.zonePile": "boîte de trombones",
    "lay-it-end-to-end.gap": "Il reste un espace. Pose un trombone de plus, sans trou ni chevauchement.",
    "lay-it-end-to-end.overlap": "Trop : les trombones dépassent le bout. Pas de trou, pas de chevauchement.",
    "lay-it-end-to-end.bigger": "Un grand trombone est plus long, il en faut donc moins.",
    "g1-nonstandard-units.count": "Compte les unités, pas les marques entre elles.",
    "g1-nonstandard-units.biggerUnit": "Plus l'unité est longue, moins il en faut.",
    "gaps-and-overlaps-error-hunt.look": "Y a-t-il un trou ou un chevauchement ? Regarde où commence chaque trombone.",
    "gaps-and-overlaps-error-hunt.fine": "Celui-là est bien placé. Cherche un trou ou un chevauchement.",
    "gaps-and-overlaps-error-hunt.missed": "Il y a une autre erreur. Regarde encore.",
    "g1-mass-balance.down": "Le côté qui descend est le plus lourd. Grand ne veut pas toujours dire lourd.",
    "g1-mass-balance.order": "Compare-les deux par deux sur la balance, puis range-les.",
    "cubes-to-balance.zoneObject": "l'objet",
    "cubes-to-balance.zonePan": "plateau des cubes",
    "cubes-to-balance.zonePile": "boîte de cubes",
    "cubes-to-balance.tooFew": "Le plateau des cubes est encore trop haut. Ajoute-en jusqu'à l'équilibre.",
    "cubes-to-balance.tooMany": "Maintenant le plateau des cubes est plus bas. Enlève un cube.",
    "cubes-to-balance.difference": "Retire le plus petit nombre de cubes du plus grand.",
    "how-many-cubes-weigh.count": "Équilibre veut dire pareil. Compte les cubes sur le plateau.",
    "how-many-cubes-weigh.heavier": "Celui qui a besoin de plus de cubes pour s'équilibrer est plus lourd.",
    "g1-capacity-pouring.tall": "Grand ne veut pas toujours dire plus. Verse et regarde !",
    "g1-capacity-pouring.pour": "Verse l'un dans l'autre pour voir lequel contient le plus.",
    "g1-capacity-pouring.cups": "Compte combien de verres le remplissent. Plus de verres, plus de contenance.",
    "full-half-empty-fill.empty": "vide",
    "full-half-empty-fill.full": "plein",
    "full-half-empty-fill.half": "à moitié plein",
    "full-half-empty-fill.less": "moins qu'à moitié",
    "full-half-empty-fill.more": "plus qu'à moitié",
    "full-half-empty-fill.middle": "La moitié, c'est quand l'eau arrive au milieu.",
    "full-half-empty-fill.top": "Plein, c'est quand l'eau arrive en haut. Vide, c'est sans eau.",
    "balance-the-scale.zoneRight": "plateau de droite",
    "balance-the-scale.zoneLeft": "plateau de gauche",
    "balance-the-scale.zonePile": "jetons de réserve",
    "balance-the-scale.addMore": "Les deux côtés doivent être pareils. Ajoute-en ici.",
    "balance-the-scale.tooMany": "Maintenant ce côté en a trop. Reprends-en.",
    "balance-the-scale.untouched": "Les plateaux ne sont pas encore pareils. Déplace des jetons jusqu'à l'équilibre.",
    "true-or-false-sentences.zoneTrue": "vrai",
    "true-or-false-sentences.zoneFalse": "faux",
    "true-or-false-sentences.sides": "Calcule les deux côtés. S'ils sont pareils, c'est vrai.",
    "equation-sorter.zoneRight": "côté droit",
    "equation-sorter.zoneLeft": "côté gauche",
    "equation-sorter.zonePile": "jetons de réserve",
    "equation-sorter.more": "Un côté en a plus. Ajoute ou enlève des jetons pour égaliser.",
    "equation-sorter.fewer": "Maintenant l'autre côté en a plus. Revérifie les deux côtés.",
    "equation-sorter.same": "La phrase est encore fausse. Les deux côtés doivent être égaux.",
    "mystery-box-sums.zoneBox": "boîte mystère",
    "mystery-box-sums.zoneKnown": "le nombre connu",
    "mystery-box-sums.zoneKnownB": "l'autre nombre connu",
    "mystery-box-sums.zonePile": "jetons de réserve",
    "mystery-box-sums.tooFew": "Les parties ne font pas encore le total. Mets-en plus dans la boîte.",
    "mystery-box-sums.tooMany": "Ça fait plus que le total. Retire-en de la boîte.",
    "hidden-start-puzzles.zoneStart": "tas de départ caché",
    "hidden-start-puzzles.zoneTaken": "enlevés",
    "hidden-start-puzzles.zoneLeft": "qui restent",
    "hidden-start-puzzles.zonePile": "jetons de réserve",
    "hidden-start-puzzles.check": "Vérifie : enlève les jetons de ton tas. Reste-t-il le même nombre ?",
    "hidden-start-puzzles.takeAway": "Le tas de départ, c'est les jetons enlevés plus ceux qui restent.",
    "pattern-train-builder.repeat": "Regarde ce qui se répète. Dis le motif depuis le début.",
    "pattern-train-builder.swapped": "Ces deux wagons ne sont pas à la bonne place. Redis le motif.",
    "pattern-detective.jump": "Vérifie le saut d'un nombre au suivant. C'est le même à chaque fois.",
    "pattern-detective.back": "Les nombres descendent de la même quantité à chaque fois.",
    "rule-machine-peek.rule": "Regarde une paire qui est passée dans la machine : que s'est-il passé pour le nombre ?",
    "rule-machine-peek.sameRule": "La machine fait la même chose à chaque nombre.",
    "growing-tile-staircase.zoneNext": "marche suivante",
    "growing-tile-staircase.zonePile": "carreaux de réserve",
    "growing-tile-staircase.grow": "Regarde combien de carreaux chaque marche ajoute. Ajoute-en autant.",
    "growing-tile-staircase.tooFew": "La marche a besoin de plus de carreaux pour suivre le motif.",
    "growing-tile-staircase.tooMany": "Il y a trop de carreaux pour cette marche.",
    "next-shape-builder.grow": "Chaque forme grandit de la même quantité. Compte les carrés de la forme d'avant.",
    "next-shape-builder.extra": "Un carré colorié n'a pas sa place. Revérifie la forme.",
    "next-shape-builder.missing": "Il manque un carré à la nouvelle forme.",
    "next-shape-builder.same": "C'est la forme d'avant. La nouvelle est plus grande.",
    "shape-splitter.line.vertical": "tout droit au milieu, de haut en bas",
    "shape-splitter.line.horizontal": "tout droit au milieu, de gauche à droite",
    "shape-splitter.line.diagonalUp": "d'un coin à l'autre, vers le haut",
    "shape-splitter.line.diagonalDown": "d'un coin à l'autre, vers le bas",
    "shape-splitter.line.offLeft": "près du bord gauche",
    "shape-splitter.line.offTop": "près du bord du haut",
    "shape-splitter.unequal": "Ce trait fait des parts de tailles différentes. Des parts égales ont la même taille.",
    "shape-splitter.zoneEqual": "parts égales",
    "shape-splitter.zoneNot": "parts inégales",
    "shape-splitter.look": "Regarde les parts : ont-elles toutes la même taille ?",
    "same-share-different-shape.zoneHalves": "moitiés",
    "same-share-different-shape.zoneQuarters": "quarts",
    "same-share-different-shape.zoneThirds": "tiers",
    "same-share-different-shape.count": "Compte les parts : 2 parts, ce sont des moitiés, 3 des tiers, 4 des quarts.",
    "fraction-card-match.noMatch": "Ces deux-là ne vont pas ensemble. Compte les parts coloriées et toutes les parts.",
    "shade-three-quarters.zoneLeft": "pas coloriées",
    "shade-three-quarters.zoneShaded": "coloriées",
    "shade-three-quarters.tooFew": "Colorie plus de parts. La forme a 4 parts en tout.",
    "shade-three-quarters.tooMany": "C'est trop. Recompte les parts coloriées.",
    "shade-three-quarters.left": "3 parts coloriées sur 4, il reste 1 part non coloriée.",
    "fraction-pizza-orders.zonePlate": "la commande",
    "fraction-pizza-orders.zoneOne": "veut un quart",
    "fraction-pizza-orders.zoneHalf": "veut une moitié",
    "fraction-pizza-orders.zoneThree": "veut trois quarts",
    "fraction-pizza-orders.tooFew": "Ajoute des parts de quart. La commande n'est pas complète.",
    "fraction-pizza-orders.tooMany": "C'est plus que la commande. Reprends une part.",
    "fraction-pizza-orders.left": "Sers chaque client exactement ce qu'il a demandé.",
    "two-quarters-make-a-half.zoneHalf": "recouvre une moitié",
    "two-quarters-make-a-half.zoneIn": "dans la moitié",
    "two-quarters-make-a-half.zoneOut": "à laisser de côté",
    "two-quarters-make-a-half.tooFew": "Il reste un trou. Ajoute un autre quart.",
    "two-quarters-make-a-half.tooMany": "Ils se chevauchent. 2 quarts font 1 moitié.",
    "two-quarters-make-a-half.onlyQuarters": "Seuls les quarts conviennent : deux suffisent pour recouvrir la moitié.",
    "fold-and-compare.line.vertical": "tout droit au milieu, de haut en bas",
    "fold-and-compare.line.horizontal": "tout droit au milieu, de gauche à droite",
    "fold-and-compare.line.diagonalUp": "d'un coin à l'autre, vers le haut",
    "fold-and-compare.line.diagonalDown": "d'un coin à l'autre, vers le bas",
    "fold-and-compare.line.offLeft": "près du bord gauche",
    "fold-and-compare.line.offTop": "près du bord du haut",
    "fold-and-compare.halfEdges": "Les bords ne se rejoignent pas. Plie pour que les deux parts soient pareilles.",
    "fold-and-compare.quarterLines": "Deux plis font des quarts seulement s'ils passent tous les deux par le milieu.",
    "fold-and-compare.same": "2 quarts recouvrent la même place qu'1 moitié.",
    "fair-halves-sort.zoneA": "assiette un",
    "fair-halves-sort.zoneB": "assiette deux",
    "fair-halves-sort.zoneNo": "partage impossible",
    "fair-halves-sort.moveOne": "Une assiette en a plus. Passe-en un de l'autre côté.",
    "fair-halves-sort.odd": "Il en reste un, donc le partage juste est impossible.",
    "fair-halves-sort.even": "Ça se partage juste. Mets autant sur les deux assiettes.",
    "fair-halves-sort.all": "Mets chaque objet sur une assiette.",
    "quarter-the-cubes.zoneTray": "plateau",
    "quarter-the-cubes.unequal": "Les plateaux doivent avoir le même nombre de cubes.",
    "quarter-the-cubes.all": "Mets chaque cube dans un plateau.",
    "quarter-the-cubes.fraction": "Un quart, c'est un des 4 plateaux égaux.",
    "quarter-the-cubes.third": "Un tiers, c'est un des 3 plateaux égaux.",
    "count-the-halves-hop.same": "Chaque saut a la même taille. Compte les sauts : demi, entier, un et demi.",
    "count-the-halves-hop.quarters": "Chaque saut est un quart. Quatre quarts font un entier.",
    "count-the-halves-hop.order": "Les nombres grandissent à mesure que la grenouille saute.",
    "odd-even-pairing-trains.zoneSeats": "places par deux",
    "odd-even-pairing-trains.zoneStanding": "debout tout seul",
    "odd-even-pairing-trains.lone": "Il en reste un, donc c'est impair.",
    "odd-even-pairing-trains.none": "Il n'en reste aucun, donc c'est pair.",
    "odd-even-pairing-trains.twoSeats": "Une place double accueille exactement deux passagers.",
    "odd-even-pairing-trains.finish": "Assieds chaque passager ou laisse-en un debout.",
    "pair-up-party.zoneFloor": "paires de danse",
    "pair-up-party.zoneOut": "reste seul",
    "pair-up-party.zoneEven": "piste des pairs",
    "pair-up-party.zoneOdd": "piste des impairs",
    "pair-up-party.lone": "Quelqu'un n'a pas de partenaire, donc c'est impair.",
    "pair-up-party.none": "Tout le monde a un partenaire, donc c'est pair.",
    "pair-up-party.twoEach": "Une paire de danse, ce sont exactement deux invités.",
    "pair-up-party.sort": "Des paires sans reste, c'est pair. Un qui reste, c'est impair.",
    "hundred-square-patterns.wrongSet": "Regarde le dernier chiffre : 0, 2, 4, 6 et 8 sont pairs, 1, 3, 5, 7 et 9 sont impairs.",
    "hundred-square-patterns.extra": "Un nombre colorié n'a rien à faire là. Vérifie son dernier chiffre.",
    "hundred-square-patterns.missing": "Il reste un nombre à colorier. Regarde tous les derniers chiffres.",
    "last-digit-sorter.zoneEven": "pair",
    "last-digit-sorter.zoneOdd": "impair",
    "last-digit-sorter.lens": "Regarde seulement le dernier chiffre : 0, 2, 4, 6, 8 est pair, 1, 3, 5, 7, 9 est impair.",
    "last-digit-sorter.digit0": "Un nombre qui finit par 0 est pair.",
    "last-digit-sorter.digit1": "Un nombre qui finit par 1 est impair.",
    "last-digit-sorter.digit2": "Un nombre qui finit par 2 est pair.",
    "last-digit-sorter.digit3": "Un nombre qui finit par 3 est impair.",
    "last-digit-sorter.digit4": "Un nombre qui finit par 4 est pair.",
    "last-digit-sorter.digit5": "Un nombre qui finit par 5 est impair.",
    "last-digit-sorter.digit6": "Un nombre qui finit par 6 est pair.",
    "last-digit-sorter.digit7": "Un nombre qui finit par 7 est impair.",
    "last-digit-sorter.digit8": "Un nombre qui finit par 8 est pair.",
    "last-digit-sorter.digit9": "Un nombre qui finit par 9 est impair.",
    "double-it-split.zoneA": "première moitié",
    "double-it-split.zoneB": "seconde moitié",
    "double-it-split.zoneNo": "pas de partage égal",
    "double-it-split.unequal": "Les deux groupes doivent avoir la même taille.",
    "double-it-split.oddNoHalves": "Ce nombre est impair. Il n'y a pas deux moitiés égales, donc il en reste un.",
    "double-it-split.evenSplits": "Un nombre pair se partage en deux groupes égaux sans reste.",
    "double-it-split.all": "Mets chaque jeton dans un groupe.",
    "double-it-split.doubleEven": "Un double, ce sont deux groupes égaux, donc c'est toujours pair.",
    "oneMoreLess.hint.same": "C’est le même nombre. Un de plus, ou un de moins, change le nombre.",
    "oneMoreLess.hint.wrongWay": "Vérifie le sens : plus, c’est un en plus ; moins, c’est un en moins.",
    "oneMoreLess.hint.tooFar": "C’est trop loin. Il n’y a qu’un pas : recompte.",
    "jar-guess.zone.jar": "Bocal",
    "jar-guess.zone.counted": "Comptés",
    "jar-guess.close": "Presque ! Continue à les compter ensemble pour voir si tu étais proche.",
    "mirror-doubles.zone.left": "Aile gauche",
    "mirror-doubles.zone.right": "Aile droite",
    "mirror-doubles.match": "Les ailes doivent être pareilles : le même nombre de points des deux côtés.",
    "mirror-doubles.count": "Compte les deux ailes. En ont-elles autant ?",
    "mirror-halves.zone.wing": "Aile",
    "mirror-halves.zone.whole": "Le tout",
    "mirror-halves.whole": "C’est le tout. La moitié, c’est une seule aile.",
    "two-plates-halves.moveOne": "Une assiette en a plus. Déplace-en un.",
    "quick-twenty.zone.answer": "Réponse",
    "quick-twenty.calm": "Pas de souci. Regarde les points et réessaie.",
    "fact-flash-cards.dots": "Recompte les points de la carte.",
    "fact-flash-cards.later": "Ce n’est pas grave. Cette carte reviendra plus tard.",
    "draw-the-story.zone.drawing": "Dessin",
    "draw-the-story.zone.marks": "Marques",
    "draw-the-story.leftOut": "Tu as oublié une partie de l’histoire. Relis-la.",
    "draw-the-story.distractor": "Seules les choses de la question comptent.",
    "sentence-builder.sign": "Vérifie le signe. Est-ce que des objets arrivent ou partent ?",
    "sentence-builder.total": "Vérifie le total. Recompte l’histoire.",
    "five-fact-fishing.back": "Ces poissons ne font pas le nombre de l’étang. Ils retournent nager.",
    "bridge-to-twenty.zone.frame": "Cadre de dix",
    "bridge-to-twenty.zone.hops": "Sauts",
    "bridge-to-twenty.zone.more": "Reste à ajouter",
    "bridge-to-twenty.keepHopping": "Continue de sauter : il en reste à ajouter après dix.",
    "teen-train.zone.train": "Train",
    "teen-train.zone.depot": "Dépôt",
    "teen-train.ten": "Le train commence par une dizaine pleine. La dizaine est le premier chiffre.",
    "fair-or-not-plates.zone.left": "Reste",
    "fair-or-not-plates.larger": "Cette assiette en a plus. Déplace-en un.",
    "equal-groups-bags.mismatch": "Un sac n’a pas le même nombre. Mets le même nombre dans chaque sac.",
    "groups-of-snap.odd": "Ce groupe n’a pas le même nombre.",
    "groups-of-snap.missed": "Tu as oublié un groupe qui correspond.",
    "jar-guess.recount": "Pas tout à fait. Recompte et essaie encore.",
    "mirror-halves.recount": "Pas tout à fait. Recompte et essaie encore.",
    "two-plates-halves.recount": "Pas tout à fait. Recompte et essaie encore.",
    "draw-the-story.recount": "Pas tout à fait. Recompte et essaie encore.",
    "bridge-to-twenty.recount": "Pas tout à fait. Recompte et essaie encore.",
    "teen-train.recount": "Pas tout à fait. Recompte et essaie encore.",
    "fair-or-not-plates.recount": "Pas tout à fait. Recompte et essaie encore.",
    "sentence-builder.order": "Vérifie l’ordre des tuiles : lis la phrase à voix haute.",
    "slotOrder.houses.alreadyHere": "Cette maison est déjà là.",
    "slotOrder.houses.countAlong": "Compte le long de la rue, une maison à la fois.",
    "slotOrder.houses.direction": "Avant, c’est derrière. Après, c’est devant.",
    "slotOrder.slot.first": "D’abord",
    "slotOrder.slot.next": "Ensuite",
    "slotOrder.slot.then": "Puis",
    "slotOrder.slot.tens": "Dizaines",
    "slotOrder.slot.units": "Unités",
    "slotOrder.numeral.tensFirst": "On écrit d’abord les dizaines, comme on le dit. Essaie encore.",
    "slotOrder.numeral.lookAlike": "Regarde bien ce chiffre : il ressemble à un autre. Essaie encore.",
    "slotOrder.slot.last": "Enfin",
    "slotOrder.routine.startFirst": "Commence par ce qui arrive en premier.",
    "slotOrder.routine.thinkAgain": "Réfléchis : qu’est-ce qui vient d’abord, ensuite, enfin ?",
    "slotOrder.routine.notThis": "Cette image ne fait pas partie de l’histoire.",
    "slotOrder.routine.endFirst": "La fin de l’histoire ne peut pas venir en premier.",
    "slotOrder.step.wake.1": "Se réveiller",
    "slotOrder.step.wake.2": "Prendre le petit-déjeuner",
    "slotOrder.step.wake.3": "Prendre le bus",
    "slotOrder.step.wake.4": "Aller à l’école",
    "slotOrder.step.bed.1": "Prendre un bain",
    "slotOrder.step.bed.2": "Mettre le pyjama",
    "slotOrder.step.bed.3": "Dormir",
    "slotOrder.step.plant.1": "Planter une graine",
    "slotOrder.step.plant.2": "L’arroser",
    "slotOrder.step.plant.3": "Lui donner du soleil",
    "slotOrder.step.plant.4": "Voir la fleur",
    "slotOrder.step.cook.1": "Couper",
    "slotOrder.step.cook.2": "Cuisiner",
    "slotOrder.step.cook.3": "Manger",
    "slotOrder.step.cook.4": "Faire la vaisselle",
    "slotOrder.step.teeth.1": "Se laver les mains",
    "slotOrder.step.teeth.2": "Manger un goûter",
    "slotOrder.step.teeth.3": "Se brosser les dents",
    "slotOrder.step.park.1": "Mettre un manteau",
    "slotOrder.step.park.2": "Sortir",
    "slotOrder.step.park.3": "Jouer au parc",
    "slotOrder.step.dress.1": "Mettre un t-shirt",
    "slotOrder.step.dress.2": "Mettre un pantalon",
    "slotOrder.step.dress.3": "Mettre des chaussures",
    "slotOrder.step.tidy.1": "Jouer avec les jouets",
    "slotOrder.step.tidy.2": "Ranger",
    "slotOrder.step.tidy.3": "Chambre propre",
    "slotOrder.step.sandwich.1": "Prendre du pain",
    "slotOrder.step.sandwich.2": "Ajouter du fromage",
    "slotOrder.step.sandwich.3": "Manger le sandwich",
    "slotOrder.step.bus.1": "Attendre à l’arrêt",
    "slotOrder.step.bus.2": "Monter dans le bus",
    "slotOrder.step.bus.3": "Appuyer sur la sonnette",
    "slotOrder.step.bus.4": "Arriver",
    "slotOrder.step.paint.1": "Peindre",
    "slotOrder.step.paint.2": "Laisser sécher",
    "slotOrder.step.paint.3": "L’accrocher",
    "slotOrder.step.party.1": "Allumer les bougies",
    "slotOrder.step.party.2": "Chanter",
    "slotOrder.step.party.3": "Manger le gâteau",
    "slotOrder.zone.day": "Jour",
    "slotOrder.zone.night": "Nuit",
    "slotOrder.zone.morning": "Matin",
    "slotOrder.zone.afternoon": "Après-midi",
    "slotOrder.zone.evening": "Soir",
    "slotOrder.sky.look": "Regarde le ciel. Le soleil est-il levé ?",
    "shapeBoard.cue.sphere": "Une sphère est ronde partout, comme un ballon.",
    "shapeBoard.cue.cube": "Un cube a 6 faces plates, toutes des carrés.",
    "shapeBoard.cue.cylinder": "Un cylindre a deux bouts ronds et plats.",
    "shapeBoard.cue.cone": "Un cône a une pointe et un fond rond et plat.",
    "shapeBoard.cue.cuboid": "Un pavé est une boîte : 6 faces plates, longues ou courtes.",
    "shapeBoard.bin.flat": "Plat",
    "shapeBoard.bin.solid": "Solide",
    "shapeBoard.bin.rolls": "Roule",
    "shapeBoard.bin.stacks": "S’empile",
    "shapeBoard.bin.both": "Les deux",
    "shapeBoard.bin.corners": "A des coins",
    "shapeBoard.bin.round": "Rond",
    "shapeBoard.bin.circle": "Le cercle",
    "shapeBoard.bin.square": "Le carré",
    "shapeBoard.bin.triangle": "Le triangle",
    "shapeBoard.cc.oval": "Un ovale est rond aussi. Il n’a pas de coin.",
    "shapeBoard.cc.turned": "Tourne-la : elle a toujours ses coins.",
    "shapeBoard.cue.circle": "Un cercle est rond, sans coin.",
    "shapeBoard.cue.oval": "Un ovale est étiré, pas rond.",
    "shapeBoard.cue.square": "Un carré a 4 côtés égaux.",
    "shapeBoard.cue.rect": "Un rectangle a 4 coins, 2 côtés longs et 2 côtés courts.",
    "shapeBoard.cue.triangle": "Un triangle a 3 coins.",
    "shapeBoard.cue.trapezoid": "Celui-ci est coupé en haut. Ce n’est pas un triangle.",
    "shapeBoard.cue.diamond": "Un losange a 4 côtés égaux et se tient sur un coin.",
    "shapeBoard.cue.pentagon": "Un pentagone a 5 côtés.",
    "shapeBoard.cue.hexagon": "Un hexagone a 6 côtés.",
    "shapeBoard.squareVsRect": "Un carré a 4 côtés égaux. Un rectangle a 2 côtés longs et 2 courts.",
    "shapeBoard.rect.missed": "Regarde encore. Un rectangle peut être debout ou tourné.",
    "shapeBoard.parts.more": "Il y en a d’autres. Trouve-les tous.",
    "shapeBoard.corners.hint": "Les coins sont les pointes.",
    "shapeBoard.sides.hint": "Un côté est la ligne droite entre deux coins.",
    "shapeBoard.round.noCorners": "Un cercle n’a pas de coin. Il est tout rond.",
    "shapeBoard.round.curved": "Un cercle n’a pas de côté droit. Suis-le : il est courbe.",
    "shapeBoard.count.each": "Compte chaque côté, un par un.",
    "shapeBoard.count.which": "Compte les côtés de chaque forme.",
    "shapeBoard.match.colour": "Même couleur, autre forme. Regarde les coins.",
    "shapeBoard.match.size": "Grande ou petite, une forme reste la même forme.",
    "shapeBoard.match.turned": "Tourne-la. C’est toujours la même forme.",
    "shapeBoard.match.hole": "Cette pièce ne rentre pas. Essaie un autre trou.",
    "shapeBoard.roll.sphere": "La balle roule. Elle n’a pas de face plate.",
    "shapeBoard.roll.cube": "Un cube a des faces plates. Il glisse mais ne roule pas.",
    "shapeBoard.roll.cuboid": "Une boîte a des faces plates, elle s’empile.",
    "shapeBoard.roll.cylinder": "Debout, il s’empile. Couché, il roule.",
    "shapeBoard.roll.cone": "Un cône s’empile sur son fond plat et roule en rond.",
    "shapeBoard.roll.pyramid": "Une pyramide a un fond plat, elle s’empile.",
    "shapeBoard.roll.tower": "Une tour a besoin de dessus et de dessous plats.",
    "shapeBoard.sf.solidInFlat": "On peut le prendre dans la main. Il est solide.",
    "shapeBoard.sf.flatInSolid": "Il se pose à plat sur le papier. Il est plat.",
    "shapeBoard.sf.ballCircle": "La balle est ronde et ombrée. On peut la tenir. Un cercle plat reste sur le papier.",
    "shapeBoard.compose.noFit": "Ça ne rentre pas. Essaie une autre pièce.",
    "shapeBoard.pos.on": "Sur veut dire posé dessus.",
    "shapeBoard.pos.under": "Sous veut dire juste en dessous.",
    "shapeBoard.pos.next": "À côté veut dire tout près, sur le côté.",
    "shapeBoard.pos.in": "Dans veut dire à l’intérieur.",
    "shapeBoard.pos.flipped": "Le haut et le bas sont à l’envers. Regarde bien !",
    "shapeBoard.pos.thing": "Ce n’est pas un jouet. Cherche le jouet.",
    "scene.replay": "Réécouter",
    "scene.sticker": "Autocollant gagné !",
    "scene.grid-moves.river": "La rivière bloque le chemin. Cherche le pont.",
    "shapeBoard.odd.sameGroup": "Ceux-là sont pareils. Cherche celui qui est différent.",
    "shapeBoard.odd.turned": "Tourner une forme ne la change pas. Cherche une autre forme.",
    "shapeBoard.build.fell": "Oh, ça tombe ! Essaie un bloc plus large en bas.",
    "shapeBoard.puzzle.spare": "Celle-ci ne va pas ici. Essaie autrement.",
    "shapeBoard.puzzle.tryAnother": "Pas tout à fait. Essaie un autre endroit.",
    "shapeBoard.object.clock": "horloge",
    "shapeBoard.object.plate": "assiette",
    "shapeBoard.object.wheel": "roue",
    "shapeBoard.object.coin": "pièce",
    "shapeBoard.object.window": "fenêtre",
    "shapeBoard.object.tile": "carreau",
    "shapeBoard.object.cushion": "coussin",
    "shapeBoard.object.napkin": "serviette",
    "shapeBoard.object.door": "porte",
    "shapeBoard.object.book": "livre",
    "shapeBoard.object.phone": "téléphone",
    "shapeBoard.object.bed": "lit",
    "shapeBoard.object.roof": "toit",
    "shapeBoard.object.sign": "panneau",
    "shapeBoard.object.sail": "voile",
    "shapeBoard.object.pizza": "part de pizza",
    "shapeBoard.object.kite": "cerf-volant",
    "shapeBoard.object.ball": "ballon",
    "shapeBoard.object.dice": "dé",
    "shapeBoard.object.tin": "boîte de conserve",
    "shapeBoard.object.hat": "chapeau de fête",
    "shapeBoard.object.box": "boîte",
    "scene.shape-board.wrong": "Pas tout à fait. Regarde encore les formes.",
    "scene.shape-board.none": "Aucun",
    "scene.shape-board.already": "Déjà compté !",
    "scene.shape-board.tryIt": "Touche un solide pour l’essayer.",
    "scene.shape-board.kind.side": "Côté",
    "scene.shape-board.kind.corner": "Coin",
    "scene.shape-board.kind.curve": "Courbe",
    "scene.shape-board.picked": ({ n }) => `${n} choisi(s)`,
    "scene.shape-board.count": ({ n }) => `${n}`,
    "scene.shape-board.partOff": ({ kind, n, total }) => `${kind} ${n} sur ${total}`,
    "scene.shape-board.partOn": ({ kind, n, total }) => `${kind} ${n} sur ${total}, compté`,
    "scene.shape-board.pieceAria": ({ name }) => `${name}, choix`,
    "scene.shape-board.spot": ({ n }) => `Place ${n}`,
    "scene.shape-board.binEmpty": ({ name }) => `${name}, vide`,
    "scene.shape-board.binHolds": ({ name, piece }) => `${name} : ${piece}`,
    "scene.shape-board.chipAria": ({ piece, bin }) => `${piece} dans ${bin}, touche pour reprendre`,
    "scene.shape-board.placed": ({ piece, bin }) => `${piece} mis dans ${bin}`,
    "scene.shape-board.removed": ({ piece }) => `${piece} repris`,
    "scene.shape-board.demo": ({ piece, result }) => `${piece} : ${result}`,
    "scene.grid-moves.cellAria": ({ row, col, what }) => (what ? `Rangée ${row}, colonne ${col} : ${what}` : `Rangée ${row}, colonne ${col}`),
    "scene.grid-moves.walkerAt": ({ who, row, col }) => `${who} est rangée ${row}, colonne ${col}`,
    "scene.grid-moves.queue": ({ n }) => (n === 1 ? "1 déplacement prêt" : `${n} déplacements prêts`),
    "scene.measure-compare.optionAria": ({ pos, name }) => `${pos} : ${name}`,
    "scene.measure-compare.optionPlain": ({ pos }) => pos,
    "art.solid.cuboid": "boîte",
    "slotOrder.sky.firstThen": "Lequel arrive en premier dans la journée ?",
    "slotOrder.act.wake": "Se réveiller",
    "slotOrder.act.dress": "S’habiller",
    "slotOrder.act.breakfast": "Petit-déjeuner",
    "slotOrder.act.school": "Aller à l’école",
    "slotOrder.act.lunch": "Déjeuner",
    "slotOrder.act.play": "Jouer dehors",
    "slotOrder.act.snack": "Goûter",
    "slotOrder.act.walk": "Rentrer à pied",
    "slotOrder.act.brush": "Se brosser les dents",
    "slotOrder.act.dinner": "Dîner",
    "slotOrder.act.bath": "Bain",
    "slotOrder.act.pyjamas": "Pyjama",
    "slotOrder.act.story": "Histoire du soir",
    "slotOrder.act.sleep": "Dormir",
    "slotOrder.act.stars": "Regarder les étoiles",
    "slotOrder.act.moon": "Voir la lune",
    "slotOrder.slot.before": "Avant",
    "slotOrder.slot.now": "Maintenant",
    "slotOrder.slot.later": "Après",
    "slotOrder.bnl.putLater": "Celui-là vient après maintenant. Qu’est-ce qui s’est passé avant ?",
    "slotOrder.bnl.putBefore": "Celui-là est déjà arrivé. Qu’est-ce qui vient après ?",
    "slotOrder.bnl.order": "Mets-les dans l’ordre où ça arrive.",
    "slotOrder.story.skipped": "Ça vient plus tard. Qu’est-ce qui se passe juste après ?",
    "slotOrder.story.odd": "Cette image vient d’une autre histoire.",
    "slotOrder.bnl.wash.1": "Se laver les mains",
    "slotOrder.bnl.wash.2": "Déjeuner",
    "slotOrder.bnl.wash.3": "Essuyer la table",
    "slotOrder.bnl.wash.4": "Faire la sieste",
    "slotOrder.bnl.shoes.1": "Mettre les chaussettes",
    "slotOrder.bnl.shoes.2": "Mettre les chaussures",
    "slotOrder.bnl.shoes.3": "Sortir",
    "slotOrder.bnl.shoes.4": "Jouer au parc",
    "slotOrder.bnl.paint.1": "Prendre la peinture",
    "slotOrder.bnl.paint.2": "Peindre un tableau",
    "slotOrder.bnl.paint.3": "Laisser sécher",
    "slotOrder.bnl.paint.4": "L’accrocher",
    "slotOrder.bnl.plant.1": "Planter la graine",
    "slotOrder.bnl.plant.2": "L’arroser",
    "slotOrder.bnl.plant.3": "Attendre au soleil",
    "slotOrder.bnl.plant.4": "Voir la fleur",
    "slotOrder.bnl.cake.1": "Mélanger la pâte",
    "slotOrder.bnl.cake.2": "Cuire le gâteau",
    "slotOrder.bnl.cake.3": "Manger le gâteau",
    "slotOrder.bnl.cake.4": "Laver les assiettes",
    "slotOrder.bnl.bed.1": "Prendre un bain",
    "slotOrder.bnl.bed.2": "Mettre le pyjama",
    "slotOrder.bnl.bed.3": "Lire une histoire",
    "slotOrder.bnl.bed.4": "S’endormir",
    "slotOrder.size.small": "Petit",
    "slotOrder.size.big": "Grand",
    "slotOrder.size.middle": "Milieu",
    "slotOrder.size.arrow": "Regarde les noms aux bouts : où va le petit ?",
    "slotOrder.size.closer": "Deux sont mal placés. Compare-les encore.",
    "slotOrder.size.tooBig": "Celui-là est plus grand que le grand.",
    "slotOrder.size.tooSmall": "Celui-là est plus petit que le petit.",
    "slotOrder.dir.shortest": "Le plus court",
    "slotOrder.dir.longest": "Le plus long",
    "slotOrder.dir.lightest": "Le plus léger",
    "slotOrder.dir.heaviest": "Le plus lourd",
    "slotOrder.track.alreadyThere": "Ce nombre est déjà sur la piste.",
    "slotOrder.track.between": "Quel nombre va entre ses voisins ?",
    "slotOrder.track.smallFirst": "Le plus petit nombre va en premier.",
    "slotOrder.track.order": "Les nombres grandissent en avançant.",
    "scene.tap.removed": "enlevé",
    "scene.tap.askStone": "Quel nombre vient ici ?",
    "scene.tapFill.add": "Ajouter un jeton",
    "scene.tapFill.takeBack": "Reprendre ce jeton",
    "scene.tapFill.full": "Le cadre est plein !",
    "howManyLastTag.feedback.lastNumber": "Le dernier nombre qu'on dit, c'est combien il y en a.",
    "howManyLastTag.feedback.skipped": "Touche chaque objet une seule fois. En as-tu oublié un ou touché un deux fois ?",
    "oneToOne.feedback.offByOne": "Presque ! Un nombre pour un objet. En as-tu sauté un ou touché un deux fois ? Essaie encore.",
    "oneToOne.feedback.lastNumber": "Dis un nombre pour chaque objet. Le dernier nombre que tu dis, c'est combien il y en a.",
    "howManyLeft.feedback.forgotRemove": "C'est le nombre du début. Enlève d'abord ceux qui partent, puis compte ceux qui restent.",
    "howManyLeft.feedback.countedGone": "Ceux-là sont partis. Compte seulement ceux qui sont encore là.",
    "howManyLeft.feedback.offByOne": "Presque ! Touche chaque objet qui reste une seule fois, en disant un nombre.",
    "howManyLeft.feedback.reveal": "Compte ceux qui restent, un par un. Tu y es presque !",
    "anotherWay.hint.same": "C'est la même façon qu'avant. Déplace un objet pour en trouver une nouvelle.",
    "anotherWay.hint.mirror": "Ce sont les mêmes nombres, juste dans l'autre main. Cherche une paire différente.",
    "whichPicture.hint.removed": "Ce sont ceux qui sont partis. Compte ceux qui sont encore là.",
    "whichPicture.hint.start": "C'est le nombre du début. Il y en a qui sont partis !",
    "whichPicture.hint.recount": "Enlève-les encore dans ta tête, puis compte ceux qui restent.",
    "howManyAllTogether.hint.recount": "Touche chaque objet encore, un par un, et dis les nombres.",
    "howManyAllTogether.hint.lastWord": "Le dernier nombre qu'on dit, c'est combien il y en a en tout.",
    "emptyBasket.hint.zero": "Le panier n'est pas une chose à compter. Il ne reste rien : zéro.",
    "emptyBasket.hint.removed": "Certains sont partis. Compte ceux qui restent.",
    "emptyBasket.hint.recount": "Compte encore, en touchant chacun.",
    "countOn.hintStart": "Ce nombre est déjà sous le tissu. Continue de compter à partir de lui !",
    "countOn.hintNotFromOne": "Pas besoin de commencer à 1. Il y en a déjà sous le tissu.",
    "countOn.hintTooFar": "Un pas à la fois. Dis le nombre suivant pour chaque objet.",
    "count.thirty.feedback.repeat": "On a déjà dit ce nombre. Fais un pas de plus.",
    "count.thirty.feedback.skip": "Celui-là saute un nombre. Compte la pierre suivante.",
    "count.thirty.feedback.decade": "Écoute les dizaines. Dis les nombres lentement, un par un.",
    "count.thirty.feedback.tensAsOnes": "On compte de dix en dix. Saute encore de dix !",
    "count.back.feedback.up": "Le compte à rebours descend. Après la dernière pierre, le nombre est plus petit.",
    "count.back.feedback.repeat": "On l'a déjà dit. Descends d'un pas.",
    "count.back.feedback.skip": "Celui-là saute un nombre. Descends d'un seul pas.",
    "count.back.feedback.teenSlip": "Écoute les dizaines et les unités. Compte à rebours lentement, un par un.",
    "count.back.feedback.stopAtOne": "Encore un ! Décollage à zéro.",
    "makeTen.feedback.same": "Le même nombre ne fait pas toujours dix. Compte les places vides.",
    "makeTen.feedback.offByOne": "Recompte le cadre, un par un : 1, 2, 3, jusqu'à 10.",
    "tenFrame.feedback.fullRow": "Une rangée pleine, c'est 5, puis encore.",
    "tenFrame.feedback.countEmpty": "Compte les places vides.",
    "estimate.feedback.compare": "Regarde les deux piles. Laquelle a l'air plus grande ?",
    "estimate.feedback.anchorHint": "Compare avec le groupe de 5 que tu connais.",
    "estimate.feedback.wasClose": "C'était proche ! À 2 près, c'est proche.",
    "estimate.feedback.wasFar": "Recompte. C'était plus loin que 2. Maintenant tu sais à quoi ça ressemble !",
    "flashDots.feedback.regroup": "Cherche de petits groupes, comme 2 et 1.",
    "flashDots.feedback.offByOne": "Presque ! Regarde encore, un de plus ou un de moins.",
    "tenFrame.feedback.count": "Regarde encore et compte les jetons un par un : 1, 2, 3.",
    "tenFrame.feedback.n6": "Regarde encore : 5 et 1 de plus, ça fait 6.",
    "tenFrame.feedback.n7": "Regarde encore : 5 et 2 de plus, ça fait 7.",
    "tenFrame.feedback.n8": "Regarde encore : 5 et 3 de plus, ça fait 8.",
    "tenFrame.feedback.n9": "Regarde encore : 5 et 4 de plus, ça fait 9.",
    "tenFrame.feedback.n10": "Regarde encore : 5 et 5 de plus, ça fait 10.",
    "fillTheFrame.feedback.addMissing": "Compte combien d'animaux il faut encore pour atteindre le nombre.",
    "tenPairs.feedback.same": "C'est ce qu'il y avait déjà. Compte les cases vides.",
    "tenPairs.feedback.tooFew": "Pas encore plein. Il reste des cases vides. Ajoutes-en quelques-unes.",
    "tenPairs.feedback.tooMany": "C'est trop. Le cadre contient 10. Compte les cases vides.",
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
    "alg.missing.fb.inverse": "Trop grand ! Reviens en arrière : combien de groupes faut-il pour faire le total ? Utilise la multiplication qui va avec.",
    "alg.missing.fb.copied": "Ce nombre est déjà dans l'équation. Cherche le nombre qui manque.",
    "alg.missing.fb.offByOne": "Presque ! Mets ton nombre dans la case et vérifie : l'équation est-elle vraie ?",
    "alg.missing.fb.wrongOp": "Ajouter ou enlever ne le trouve pas. Utilise la multiplication qui va avec pour revenir en arrière.",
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
    "ordinalOrCount.start": "Départ",
    "ordinalOrCount.hint.front": "Commence par l’avant. Le premier est le 1er. Compte : 1er, 2e, 3e.",
    "ordinalOrCount.hint.howManyVsWhich": "Le dernier dit combien il y en a. Une place comme le 3e dit lequel. Compte depuis l’avant.",
    "ordinalOrCount.hint.neighbour": "Presque ! Recompte depuis l’avant, un par un.",
    "ordinalOrCount.hint.fromEnd": "Commence par l’avant, là où c’est écrit Départ. Celui-là est le 1er.",
    "ordinalOrCount.hint.ends": "Le premier est à l’avant. Le dernier est tout au bout.",
    "ordinalOrCount.count.offByOne": "Touche chacun une seule fois. Le dernier nombre que tu dis, c’est combien.",
    "ordinalOrCount.count.place": "C’est une place dans la file, comme le 2e. Combien, c’est le dernier nombre que tu dis.",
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
    "traceNumeral.feedback.firstStroke": "Regarde où le crayon part et dans quel sens il va d’abord. Essaie encore.",
    "traceNumeral.feedback.strokeCount": "Compte chaque fois que le crayon se lève de la feuille. Essaie encore.",
    "traceNumeral.feedback.tensFirst": "Écris d’abord les dizaines, comme tu le dis.",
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
    "art.thing.feather": "plume",
    "art.thing.mouse": "souris",
    "art.thing.apple": "pomme",
    "art.thing.cat": "chat",
    "art.thing.bike": "vélo",
    "art.thing.car": "voiture",
    "art.thing.elephant": "éléphant",
    "art.thing.ship": "bateau",
    "art.thing.balloon": "ballon",
    "art.thing.rock": "caillou",
    "art.thing.blink": "clignement des yeux",
    "art.thing.clap": "taper des mains",
    "art.thing.wash": "se laver les mains",
    "art.thing.brush": "se brosser les dents",
    "art.thing.snack": "manger une collation",
    "art.thing.story": "histoire",
    "art.thing.bath": "bain",
    "art.thing.walk": "marcher jusqu’au magasin",
    "art.thing.film": "regarder un film",
    "art.thing.school": "journée d’école",
    "art.thing.sleep": "dormir",
    "howlong.fb.hint.bar": "Regarde la barre : dormir dure longtemps, longtemps.",
    "howlong.fb.hint.replay": "Regarde encore : la barre qui finit en dernier prend plus de temps.",
    "howlong.fb.hint.first": "Regarde la barre qui a fini en premier. Celle-là prend moins de temps.",
    "tools.fb.balanceNotLong": "Une balance dit le lourd, pas le long. Aligne les bouts.",
    "tools.fb.rulerNotHeavy": "Aligner ne dit pas le lourd. Utilise une balance.",
    "tools.fb.pourShows": "Verse l'un dans l'autre et regarde lequel déborde.",
    "tools.fb.alignStart": "Commence à la même ligne. Puis regarde lequel dépasse.",
    "activity.heavy.tip": "Regarde : le côté lourd descend.",
    "activity.heavy.lighterUp": "Le côté léger monte. Touche celui qui monte.",
    "activity.heavy.bigTrap": "Grand ne veut pas dire lourd. Regarde la balance.",
    "activity.heavy.words": "Regarde : le plus lourd descend, le plus léger monte.",
    "art.bar.pencil": "crayon",
    "art.bar.ribbon": "ruban",
    "art.bar.snake": "serpent",
    "art.bar.tower": "tour",
    "activity.longerShorter.hintAlign": "Aligne les bouts.",
    "activity.longerShorter.feedbackOverhang": "Celui-ci dépasse plus.",
    "activity.holdsMore.spills": "Regarde, ça déborde ! Celui-ci est trop petit.",
    "activity.holdsMore.tallTrap": "Plus haut ne veut pas dire plus. Le plus large contient plus.",
    "activity.holdsMore.lessHint": "Moins veut dire une plus petite quantité. Choisis celui qui contient la plus petite quantité.",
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
    "scene.slot-order.cardAria": ({ name }) => `${name}, choix`,
    "scene.slot-order.slotEmpty": ({ n, name }) => (name ? `Place ${n} (${name}), vide` : `Place ${n}, vide`),
    "scene.slot-order.slotFilled": ({ n, name, card }) => (name ? `Place ${n} (${name}) : ${card}` : `Place ${n} : ${card}`),
    "scene.slot-order.placed": ({ card, n }) => `${card} posé à la place ${n}`,
    "scene.slot-order.cleared": ({ n }) => `Place ${n} reprise`,
    "scene.clock-face.time": ({ hour, minute }) =>
      minute === 0
        ? `${hour} ${hour === 1 ? "heure" : "heures"}`
        : minute === 30
          ? `${hour} ${hour === 1 ? "heure" : "heures"} et demie`
          : minute === 15
            ? `${hour} ${hour === 1 ? "heure" : "heures"} et quart`
            : minute === 45
              ? `${hour === 12 ? 1 : hour + 1} ${(hour === 12 ? 1 : hour + 1) === 1 ? "heure" : "heures"} moins le quart`
              : `${hour} h ${String(minute).padStart(2, "0")}`,
    "scene.clock-face.showing": ({ time }) => `Horloge : ${time}`,
    "scene.clock-face.handAt": ({ hand, value }) => `${hand}, sur ${value}`,
    "scene.clock-face.targetHour": ({ n }) => `Heure ${n}`,
    "scene.clock-face.targetMinute": ({ n }) => (n === 1 ? "1 minute" : `${n} minutes`),
    "scene.clock-face.set": ({ time }) => `Horloge réglée sur ${time}`,
    "scene.number-chart.tileAria": ({ n }) => `Nombre ${n}`,
    "scene.number-chart.blankEmpty": ({ row, col }) => `Case vide, ligne ${row}, colonne ${col}`,
    "scene.number-chart.blankFilled": ({ row, col, n }) => `Case ligne ${row}, colonne ${col} : ${n}`,
    "scene.number-chart.tokenAria": ({ n }) => `${n}, le jeton est ici`,
    "scene.number-chart.add": ({ n }) => `Ajouter ${n}`,
    "scene.number-chart.subtract": ({ n }) => `Enlever ${n}`,
    "scene.number-chart.moved": ({ n }) => `Jeton sur ${n}`,
    "scene.number-chart.placed": ({ n }) => `${n} posé`,
    "scene.pick.groupAria": ({ n }) => (n === 0 ? "vide" : n === 1 ? "1 objet" : `${n} objets`),
    "scene.build-set.itemAria": ({ zone }) => `Objet, dans ${zone}`,
    "scene.build-set.zoneAria": ({ name, count }) => `${name} : ${count}`,
    "scene.build-set.count": ({ n }) => `${n}`,
    "scene.tap.objectAria": ({ n, total }) => `Objet ${n} sur ${total}`,
    "scene.tap.said": ({ n }) => `${n}`,
    "scene.tap.cloth": ({ n }) => `${n} sous le tissu`,
    "scene.tap.stoneAria": ({ n }) => `Pierre ${n}`,
    "scene.tapFill.frameAria": ({ filled, empty }) => `${filled} remplis, ${empty} vides`,
    "scene.tapFill.count": ({ n }) => `${n} pour l'instant`,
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
