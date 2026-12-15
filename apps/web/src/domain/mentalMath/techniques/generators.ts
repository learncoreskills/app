import { stage1 } from "./stage1.js";
import { stage2 } from "./stage2.js";
import { stage3 } from "./stage3.js";
import { stage4 } from "./stage4.js";
import { stage5 } from "./stage5.js";
import type { TechniqueGenerator } from "./shared.js";

/** One generator per technique id (each technique owns its generator). */
export const GENERATORS: Readonly<Record<string, TechniqueGenerator>> = {
  ...stage1,
  ...stage2,
  ...stage3,
  ...stage4,
  ...stage5,
};
