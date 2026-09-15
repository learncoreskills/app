import { baselineCalendarTimeBasicsPlugin } from "@learncoreskills/baseline-calendar-time-basics";
import { baselineConcreteAdditionSubtractionPlugin } from "@learncoreskills/baseline-concrete-addition-subtraction";
import { baselineCountingQuantitiesPlugin } from "@learncoreskills/baseline-counting-quantities";
import { baselineDirectComparisonPlugin } from "@learncoreskills/baseline-direct-comparison";
import { baselinePositionalLanguagePlugin } from "@learncoreskills/baseline-positional-language";
import { baselineShapeRecognitionPlugin } from "@learncoreskills/baseline-shape-recognition";
import { mentalAdditionPlugin } from "@learncoreskills/mental-addition";
import { mentalDivisionPlugin } from "@learncoreskills/mental-division";
import { mentalMultiplicationPlugin } from "@learncoreskills/mental-multiplication";
import { mentalSubtractionPlugin } from "@learncoreskills/mental-subtraction";
import { createRegistry } from "@learncoreskills/plugin-engine";

import {
  baselineCompareGroupsCompetency,
  baselineConcreteArithmeticCompetency,
  baselineCountingCompetency,
  baselineDayOrderCompetency,
  baselineDaysOfWeekCompetency,
  baselineDigitsCompetency,
  baselineDirectComparisonCompetency,
  baselinePositionCompetency,
  baselineShapesCompetency,
  baselineSubitizingCompetency,
  mentalAdditionCompetency,
  mentalDivisionCompetency,
  mentalMultiplicationCompetency,
  mentalSubtractionCompetency,
} from "./curriculum.js";

export const pluginRegistry = createRegistry(
  [
    mentalAdditionPlugin,
    mentalSubtractionPlugin,
    mentalMultiplicationPlugin,
    mentalDivisionPlugin,
    baselineCountingQuantitiesPlugin,
    baselineConcreteAdditionSubtractionPlugin,
    baselineDirectComparisonPlugin,
    baselineCalendarTimeBasicsPlugin,
    baselineShapeRecognitionPlugin,
    baselinePositionalLanguagePlugin,
  ],
  [
    mentalAdditionCompetency,
    mentalSubtractionCompetency,
    mentalMultiplicationCompetency,
    mentalDivisionCompetency,
    baselineCountingCompetency,
    baselineSubitizingCompetency,
    baselineDigitsCompetency,
    baselineCompareGroupsCompetency,
    baselineConcreteArithmeticCompetency,
    baselineDirectComparisonCompetency,
    baselineDayOrderCompetency,
    baselineDaysOfWeekCompetency,
    baselineShapesCompetency,
    baselinePositionCompetency,
  ],
);
