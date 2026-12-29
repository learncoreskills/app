export type { ChildProfile, ProfilesState, KeyValueStore, SchoolGrade } from "./types.js";
export {
  createChildProfile,
  listChildProfiles,
  getActiveChildId,
  switchActiveChild,
  upsertChildProfile,
  setChildGrade,
  setChildBirthYear,
  setChildAvatar,
  deriveSchoolGrade,
  isValidBirthYear,
  resolveSchoolGrade,
  deleteChildProfile,
} from "./profiles.js";
export { childStorageKey } from "./namespace.js";
