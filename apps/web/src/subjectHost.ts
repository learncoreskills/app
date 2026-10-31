import * as React from "react";
import * as jsx from "react/jsx-runtime";

import * as activityUi from "@learncoreskills/activity-ui";

// A runtime-loaded subject bundle does not carry its own React or scene registry (a second copy could
// neither run hooks in this tree nor be seen by SceneView); it reads these from the global instead.
(globalThis as { __lcsHost?: unknown }).__lcsHost = { react: React, jsx, activityUi };
