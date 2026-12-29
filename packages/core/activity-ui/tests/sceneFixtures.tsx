import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

import { gridCellId, type SceneData } from "@learncoreskills/plugin-engine";

/**
 * One fixture per 051 scene (the 5 new scene types and the 3 extended ones), shared by the cross-scene
 * tests (misconception feedback, accessibility, reduced motion). `wrongHint` is the i18n key a wrong
 * answer must earn; `answerWrong` performs that wrong answer through the UI.
 */
export interface SceneFixture {
  name: string;
  scene: SceneData;
  label: string;
  /** True for scenes the child answers inside (they carry the one Done / Go button). */
  answering: boolean;
  /** i18n key of the hint the scripted wrong answer earns (answering scenes only). */
  wrongHint?: string;
  /** Scripted wrong answer, ending with the submit press (answering scenes only). */
  answerWrong?: (user: UserEvent, container: HTMLElement) => Promise<void>;
}

const done = () => screen.getByRole("button", { name: "Done" });

const giveItems = Array.from({ length: 6 }, (_, i) => ({ id: `p${i.toString()}`, glyph: "🍎", zone: "pile" }));

export const NEW_SCENES: SceneFixture[] = [
  {
    name: "build-set",
    label: "Give three apples",
    answering: true,
    scene: {
      type: "build-set",
      variant: "give",
      emoji: "🍎",
      items: giveItems,
      zones: [
        { id: "pile", kind: "pile" },
        { id: "plate", kind: "plate" },
      ],
      target: "3|3",
      showCount: true,
      layoutSeed: 9,
    },
    wrongHint: "scene.build-set.tooFew",
    answerWrong: async (user, container) => {
      await user.click(container.querySelector<HTMLElement>(".bs-item")!);
      await user.click(done());
    },
  },
  {
    name: "slot-order",
    label: "Put the days in order",
    answering: true,
    scene: {
      type: "slot-order",
      variant: "strip",
      background: "week",
      slots: [{ id: "s0" }, { id: "s1" }, { id: "s2" }],
      cards: [
        { id: "d0", glyph: "🏫", label: "slotOrder.day.mon" },
        { id: "d1", glyph: "🏫", label: "slotOrder.day.tue" },
        { id: "d2", glyph: "🏫", label: "slotOrder.day.wed" },
      ],
      solution: ["d0", "d1", "d2"],
      layoutSeed: 5,
    },
    wrongHint: "scene.slot-order.swapped",
    answerWrong: async (user) => {
      const place = async (card: string, slot: number) => {
        await user.click(screen.getByRole("button", { name: `${card}, choice` }));
        await user.click(screen.getByLabelText(new RegExp(`^Place ${slot.toString()}\\b`)));
      };
      await place("Tuesday", 1);
      await place("Monday", 2);
      // The last card left in the tray drops into the last empty place by itself.
      await user.click(screen.getByRole("button", { name: "Wednesday, choice" }));
      await user.click(done());
    },
  },
  {
    name: "shape-board",
    label: "Find the circle",
    answering: true,
    scene: {
      type: "shape-board",
      mode: "tap",
      single: false,
      pieces: [
        { id: "c", art: "shape:circle", tone: 1 },
        { id: "s", art: "shape:square", tone: 3 },
        { id: "t", art: "shape:triangle:r180", tone: 0 },
      ],
      solution: ["c"],
      misses: { s: "shapeBoard.squareVsRect" },
      layoutSeed: 3,
    },
    wrongHint: "shapeBoard.squareVsRect",
    answerWrong: async (user) => {
      await user.click(screen.getByRole("button", { name: "square" }));
      await user.click(done());
    },
  },
  {
    name: "grid-moves",
    label: "Walk the robot to the star",
    answering: true,
    scene: {
      type: "grid-moves",
      mode: "move",
      size: { cols: 3, rows: 3 },
      start: { cell: gridCellId(0, 0) },
      goal: gridCellId(0, 2),
      layoutSeed: 1,
    },
    wrongHint: "scene.grid-moves.short",
    answerWrong: async (user) => {
      await user.click(screen.getByRole("button", { name: /^Right/ }));
      await user.click(done());
    },
  },
  {
    name: "measure-compare",
    label: "Which is longer?",
    answering: true,
    scene: {
      type: "measure-compare",
      kind: "length",
      a: { id: "a", art: "shape:rect:wide", value: 6 },
      b: { id: "b", art: "shape:rect", value: 3 },
      reveal: "align",
      question: "longer",
      correctId: "a",
    },
    wrongHint: "scene.measure-compare.flaw.length",
    answerWrong: async (user) => {
      await user.click(screen.getByRole("button", { name: /^Second/ }));
      await user.click(done());
    },
  },
  {
    name: "clock-face",
    label: "Show three o'clock",
    answering: true,
    scene: { type: "clock-face", hour: 12, minute: 0, mode: "set", layoutSeed: 1 },
    wrongHint: "scene.clock-face.wrong",
    answerWrong: async (user) => {
      await user.click(screen.getByRole("button", { name: "Hour 3" }));
      await user.click(done());
    },
  },
  {
    name: "number-chart",
    label: "Fill the gaps in the chart",
    answering: true,
    scene: {
      type: "number-chart",
      from: 1,
      to: 10,
      columns: 5,
      mode: "patch",
      blanks: [3, 7],
      tiles: [3, 7, 9],
      layoutSeed: 4,
    },
    wrongHint: "scene.number-chart.wrong",
    answerWrong: async (user) => {
      await user.click(screen.getByRole("button", { name: "Number 9" }));
      await user.click(screen.getByRole("button", { name: "Empty square, row 1, column 3" }));
      // One gap left: the next number goes straight into it.
      await user.click(screen.getByRole("button", { name: "Number 3" }));
      await user.click(done());
    },
  },
];

export const EXTENDED_SCENES: SceneFixture[] = [
  {
    // preschool-flash-dots: the group shows for flashMs, then hides; reduced motion keeps it shown.
    name: "counters flash (flash-dots)",
    label: "How many dots?",
    answering: false,
    scene: { type: "counters", groups: [{ emoji: "🔵", count: 3 }], flashMs: 1500 },
  },
  {
    name: "counters tap",
    label: "Count the apples",
    answering: false,
    scene: { type: "counters", groups: [{ emoji: "🍎", count: 4 }], tap: { tags: "numbers", highlightLast: true } },
  },
  {
    name: "ten-frame tapFill",
    label: "Make three",
    answering: true,
    scene: { type: "ten-frame", filled: 0, emoji: "🐞", tapFill: { target: 3 } },
  },
  {
    name: "count-path tap",
    label: "Count the stones",
    answering: false,
    scene: { type: "count-path", paths: [{ optionId: "tap", numbers: [11, 12, 13, 14] }], tap: { tags: "numbers", target: 2 } },
  },
  {
    // preschool-holds-more: the pour reveal; reduced motion jumps to the filled picture.
    name: "measure-compare pour (holds-more)",
    label: "Which holds more?",
    answering: true,
    scene: {
      type: "measure-compare",
      kind: "capacity",
      a: { id: "a", art: "vessel:tall", value: 8 },
      b: { id: "b", art: "vessel:short", value: 3 },
      reveal: "pour",
      question: "more",
      correctId: "a",
    },
  },
  {
    name: "clock-face show",
    label: "What time is it?",
    answering: false,
    scene: { type: "clock-face", hour: 3, minute: 30, mode: "show", layoutSeed: 1 },
  },
  {
    name: "number-chart slide",
    label: "Where does the token land?",
    answering: true,
    scene: { type: "number-chart", from: 1, to: 100, mode: "slide", start: 34, steps: [10], layoutSeed: 1 },
  },
  {
    name: "number-chart paint",
    label: "Paint the tens",
    answering: true,
    scene: { type: "number-chart", from: 1, to: 20, mode: "paint", solution: [10, 20], layoutSeed: 1 },
  },
];

export const ALL_SCENES: SceneFixture[] = [...NEW_SCENES, ...EXTENDED_SCENES];
