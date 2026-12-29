import { setUiTranslation, type UiTranslation } from "@learncoreskills/activity-ui";

import { useTranslation } from "../i18n/useTranslation.js";

// The scenes (packages/core/activity-ui) take their chrome text from this app's translation table.
setUiTranslation(useTranslation as unknown as () => UiTranslation);
