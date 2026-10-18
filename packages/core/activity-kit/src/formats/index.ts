import type { ActivityFormat } from "@learncoreskills/subject-contract";

import type { FormatBase } from "../types.js";
import { choice } from "./choice.js";
import { numeric } from "./numeric.js";
import { scene } from "./scene.js";

export { choice, numeric, scene };
export { sceneCheck } from "./scene.js";

export const FORMATS: Record<ActivityFormat, FormatBase> = { choice, numeric, scene };
