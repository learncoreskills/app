import { stage1 } from "./stage1.js";
import { stage2 } from "./stage2.js";
import { stage2v2 } from "./stage2v2.js";
import { stage3 } from "./stage3.js";
import { stage3v2 } from "./stage3v2.js";
import { stage4 } from "./stage4.js";
import { stage4v2 } from "./stage4v2.js";
import { stage5 } from "./stage5.js";
import { stage5v2 } from "./stage5v2.js";
import { stage6 } from "./stage6.js";
import type { TechniqueGenerator } from "./shared.js";

/** One generator per technique id (each technique owns its generator). */
export const GENERATORS: Readonly<Record<string, TechniqueGenerator>> = {
  ...stage1,
  ...stage2,
  ...stage2v2,
  ...stage3,
  ...stage3v2,
  ...stage4,
  ...stage4v2,
  ...stage5,
  ...stage5v2,
  ...stage6,
};
