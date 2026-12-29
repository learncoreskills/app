import { useEffect, useState } from "react";

import {
  fetchSubjectsIndex,
  type SubjectsIndexState,
} from "../domain/session/subjectsIndex.js";
import { loadAllSubjects } from "../domain/session/subjectLoader.js";

/**
 * Fetches the SubjectsIndex once on mount, non-blocking (FR-002: the shell around this hook's
 * caller renders immediately regardless of this state) and, once it resolves, kicks off loading
 * every listed subject in the background (subjectLoader.ts's loadAllSubjects) so subject data is
 * available wherever the framework needs it (home subjects list, parent-area mastery/radar,
 * practice route) without every consumer re-fetching the index itself.
 */
export function useSubjectsIndex(): SubjectsIndexState {
  const [state, setState] = useState<SubjectsIndexState>({ status: "not-yet-fetched" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    void fetchSubjectsIndex().then((result) => {
      if (cancelled) return;
      setState(result);
      if (result.status === "loaded") {
        loadAllSubjects(result.index);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
