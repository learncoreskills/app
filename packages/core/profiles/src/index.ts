export type { ChildProfile, ProfilesState, KeyValueStore } from "./types.js";
export {
  createChildProfile,
  listChildProfiles,
  getActiveChildId,
  switchActiveChild,
  upsertChildProfile,
  setChildGrade,
} from "./profiles.js";
export { childStorageKey } from "./namespace.js";
