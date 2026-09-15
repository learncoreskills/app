import { mentalAdditionPlugin } from "@learncoreskills/mental-addition";
import { mentalDivisionPlugin } from "@learncoreskills/mental-division";
import { mentalMultiplicationPlugin } from "@learncoreskills/mental-multiplication";
import { mentalSubtractionPlugin } from "@learncoreskills/mental-subtraction";
import { createRegistry } from "@learncoreskills/plugin-engine";

import {
  mentalAdditionCompetency,
  mentalDivisionCompetency,
  mentalMultiplicationCompetency,
  mentalSubtractionCompetency,
} from "./curriculum.js";

export const pluginRegistry = createRegistry(
  [mentalAdditionPlugin, mentalSubtractionPlugin, mentalMultiplicationPlugin, mentalDivisionPlugin],
  [
    mentalAdditionCompetency,
    mentalSubtractionCompetency,
    mentalMultiplicationCompetency,
    mentalDivisionCompetency,
  ],
);
