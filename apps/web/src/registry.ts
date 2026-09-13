import { mentalAdditionPlugin } from "@learncoreskills/mental-addition";
import { createRegistry } from "@learncoreskills/plugin-engine";

import { mentalAdditionCompetency } from "./curriculum.js";

export const pluginRegistry = createRegistry([mentalAdditionPlugin], [mentalAdditionCompetency]);
