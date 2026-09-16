import { useEffect, useSyncExternalStore } from "react";

import {
  getLoadedSubjectModule,
  getSubjectLoadState,
  loadSubject,
  subscribeToSubjectLoader,
} from "../domain/session/subjectLoader.js";
import type { SubjectLoadState } from "../domain/session/subjectLoadState.js";
import type { SubjectModule } from "@learncoreskills/subject-contract";

export interface UseSubjectLoadStateResult {
  state: SubjectLoadState;
  module: SubjectModule | undefined;
}

/**
 * Ensures `subjectId` is loading (or reuses the shared in-flight/cached load from
 * useSubjectsIndex's eager startup load) and subscribes to its SubjectLoadState, re-rendering the
 * caller as it transitions loading -> ready | unavailable (FR-002a/FR-009).
 */
export function useSubjectLoadState(subjectId: string): UseSubjectLoadStateResult {
  useEffect(() => {
    void loadSubject(subjectId);
  }, [subjectId]);

  const state = useSyncExternalStore(subscribeToSubjectLoader, () => getSubjectLoadState(subjectId));
  const module = useSyncExternalStore(subscribeToSubjectLoader, () =>
    getLoadedSubjectModule(subjectId),
  );

  return { state, module };
}
