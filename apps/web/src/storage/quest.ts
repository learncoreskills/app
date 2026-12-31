/**
 * One child's quest (spec 095): captain, best stars per stop, crew and reviews. Kept in localStorage on this
 * device only. Stops are keyed `"<tier>/<activity key>"`, so activity ids and grades are never renamed here. The key
 * of a subject that came after mathematics starts with that subject (`"G1/science:float-or-sink"`, 096).
 */
import { sanitizeCaptain, type Captain } from "../domain/sea/captain.js";
import { MAX_CREW, isCreatureId, type CreatureId } from "../domain/sea/creatures.js";
import { isLook, type Look } from "../domain/sea/growth.js";
import { starsForRound, stopKey, type Stars } from "../domain/sea/stars.js";
import type { SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";

export const QUEST_KEY_PREFIX = "lcs.quest.";
export const QUEST_VERSION = 1;
const MAX_REVIEWS = 20;

export interface ReviewRecord {
  group: string;
  tier: string;
  /** Epoch milliseconds. */
  at: number;
  passed: boolean;
  /** Right answers per topic id. */
  byWorld: Record<string, { correct: number; total: number }>;
}

export interface Quest {
  version: typeof QUEST_VERSION;
  captain: Captain | null;
  /** Best stars per stop; a value never goes down. */
  stars: Record<string, 1 | 2 | 3>;
  /** True once history saved before the star record was turned into stars. */
  backfilled: boolean;
  /** Creatures that are friends; nobody is ever removed. */
  friends: CreatureId[];
  /** Friends on board, five at most; the others rest. */
  crew: CreatureId[];
  /** Friends this version of the site does not know (a newer site): kept, so they come back. */
  away: string[];
  /** The one look every creature shared before 097: a creature won then never shows less. */
  look: Look;
  /** Each friend's own step (097); never goes down. */
  friendLooks: Partial<Record<CreatureId, Look>>;
  /** Rounds in a row without a new star, per stop. */
  tries: Record<string, number>;
  /** Newest first. */
  reviews: ReviewRecord[];
  /** Topic id of the island where the boat is. */
  boat: string | null;
  /** The parent's choice: a 30-second timer in every game, not only the speed ones. */
  timer: boolean;
}

export function questKey(childId: string): string {
  return `${QUEST_KEY_PREFIX}${childId}`;
}

export function emptyQuest(): Quest {
  return { version: QUEST_VERSION, captain: null, stars: {}, backfilled: false, friends: [], crew: [], away: [], look: 1, friendLooks: {}, tries: {}, reviews: [], boat: null, timer: false };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const MAX_AWAY = 200;
/** Creature ids, known or not, once each. */
const creatureIds = (raw: unknown): string[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((c): c is string => typeof c === "string" && /^([a-z][a-z0-9-]{0,39}:)?[a-z][a-z0-9-]{0,39}$/.test(c)))] : [];
const count = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

function sanitizeReview(raw: unknown): ReviewRecord[] {
  if (!isRecord(raw) || typeof raw.group !== "string" || typeof raw.tier !== "string" || !count(raw.at) || !isRecord(raw.byWorld)) return [];
  const byWorld: ReviewRecord["byWorld"] = {};
  for (const [world, score] of Object.entries(raw.byWorld)) {
    if (isRecord(score) && count(score.correct) && count(score.total)) byWorld[world] = { correct: score.correct, total: score.total };
  }
  return [{ group: raw.group, tier: raw.tier, at: raw.at, passed: raw.passed === true, byWorld }];
}

/** A quest from untrusted data (storage, an imported file): anything malformed is dropped, never thrown. */
export function sanitizeQuest(raw: unknown): Quest {
  if (!isRecord(raw) || raw.version !== QUEST_VERSION) return emptyQuest();
  const stars: Quest["stars"] = {};
  if (isRecord(raw.stars)) {
    for (const [key, value] of Object.entries(raw.stars)) if (value === 1 || value === 2 || value === 3) stars[key] = value;
  }
  const everyone = [...new Set([...creatureIds(raw.friends), ...creatureIds(raw.away)])];
  const friends = everyone.filter(isCreatureId);
  const friendLooks: Quest["friendLooks"] = {};
  if (isRecord(raw.friendLooks)) {
    for (const [id, look] of Object.entries(raw.friendLooks)) if (isCreatureId(id) && isLook(look)) friendLooks[id] = look;
  }
  const tries: Quest["tries"] = {};
  if (isRecord(raw.tries)) {
    for (const [key, n] of Object.entries(raw.tries)) if (count(n) && n > 0) tries[key] = n;
  }
  return {
    version: QUEST_VERSION,
    captain: sanitizeCaptain(raw.captain),
    friendLooks,
    tries,
    stars,
    backfilled: raw.backfilled === true,
    friends,
    crew: creatureIds(raw.crew).filter(isCreatureId).filter((c) => friends.includes(c)).slice(0, MAX_CREW),
    away: everyone.filter((c) => !isCreatureId(c)).slice(0, MAX_AWAY),
    look: isLook(raw.look) ? raw.look : 1,
    reviews: (Array.isArray(raw.reviews) ? raw.reviews : []).flatMap(sanitizeReview).slice(0, MAX_REVIEWS),
    boat: typeof raw.boat === "string" ? raw.boat : null,
    timer: raw.timer === true,
  };
}

// ---- Live store: every screen (map, island, parent area) reads the same value and updates together. ----

const listeners = new Set<() => void>();
/** Parsed value per child, valid while the stored text is unchanged (so another tab or a restore is picked up). */
const parsed = new Map<string, { text: string | null; quest: Quest }>();
/** Quests that could not be written (storage full or blocked): kept for this visit so the game stays playable. */
const unsaved = new Map<string, Quest>();

function readText(childId: string): string | null {
  try {
    return window.localStorage.getItem(questKey(childId));
  } catch {
    return null;
  }
}

/** The child's quest. The same object is returned until it changes. */
export function getQuest(childId: string): Quest {
  const kept = unsaved.get(childId);
  if (kept !== undefined) return kept;
  const text = readText(childId);
  const cached = parsed.get(childId);
  if (cached !== undefined && cached.text === text) return cached.quest;
  let quest = emptyQuest();
  if (text !== null) {
    try {
      quest = sanitizeQuest(JSON.parse(text));
    } catch {
      // Unreadable text: start again from an empty quest rather than block the game.
    }
  }
  parsed.set(childId, { text, quest });
  return quest;
}

export function updateQuest(childId: string, change: (quest: Quest) => Quest): Quest {
  const before = getQuest(childId);
  const next = change(before);
  if (next === before) return before;
  const text = JSON.stringify(next);
  try {
    window.localStorage.setItem(questKey(childId), text);
    unsaved.delete(childId);
    parsed.set(childId, { text, quest: next });
  } catch {
    unsaved.set(childId, next);
  }
  for (const listener of [...listeners]) listener();
  return next;
}

export function deleteQuest(childId: string): void {
  unsaved.delete(childId);
  parsed.delete(childId);
  try {
    window.localStorage.removeItem(questKey(childId));
  } catch {
    // Storage blocked: nothing was saved either.
  }
  for (const listener of [...listeners]) listener();
}

export function subscribeQuest(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Best of both, stop by stop. */
export function mergeStars(a: Quest["stars"], b: Readonly<Record<string, Stars>>): Quest["stars"] {
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) if (value > (out[key] ?? 0)) out[key] = value as 1 | 2 | 3;
  return out;
}

/** Records a finished round and returns the stars it earned; stars already won are kept when the score is lower. */
export function recordRound(
  childId: string,
  tier: SkillsFrameworkTier,
  activityKey: string,
  round: { correct: number; total: number; helped?: boolean },
): 1 | 2 | 3 {
  const earned = starsForRound(round.correct, round.total, round.helped);
  const key = stopKey(tier, activityKey);
  updateQuest(childId, (q) => {
    const best = q.stars[key] ?? 0;
    const { [key]: before = 0, ...tries } = q.tries;
    return { ...q, stars: mergeStars(q.stars, { [key]: earned }), tries: earned <= best && best < 3 ? { ...tries, [key]: before + 1 } : tries };
  });
  return earned;
}

/** A new friend, on board when there is a free seat; or a friend that grew. */
export function befriend(quest: Quest, creature: CreatureId, look: Look = 1): Quest {
  const known = quest.friends.includes(creature);
  const grown = (quest.friendLooks[creature] ?? 1) < look;
  if (known && !grown) return quest;
  return {
    ...quest,
    ...(known ? {} : { friends: [...quest.friends, creature], crew: quest.crew.length < MAX_CREW ? [...quest.crew, creature] : quest.crew }),
    ...(grown ? { friendLooks: { ...quest.friendLooks, [creature]: look } } : {}),
  };
}

export function removeFriend(quest: Quest, creature: CreatureId): Quest {
  const friendLooks = { ...quest.friendLooks };
  delete friendLooks[creature];
  const others = (ids: readonly CreatureId[]) => ids.filter((id) => id !== creature);
  return { ...quest, friends: others(quest.friends), crew: others(quest.crew), friendLooks };
}

/** The quest as plain data for an export or a backup, or null when the child never started one. */
export function questForExport(childId: string): Quest | null {
  const quest = getQuest(childId);
  return readText(childId) === null && !unsaved.has(childId) ? null : quest;
}

/** Puts an exported quest back. Stars and friends won on this device since are kept. */
export function restoreQuest(childId: string, raw: unknown): void {
  if (!isRecord(raw)) return;
  const incoming = sanitizeQuest(raw);
  updateQuest(childId, (q) => ({
    ...incoming,
    captain: incoming.captain ?? q.captain,
    stars: mergeStars(q.stars, incoming.stars),
    friends: [...new Set([...incoming.friends, ...q.friends])],
    crew: incoming.crew.length > 0 ? incoming.crew : q.crew,
    away: [...new Set([...incoming.away, ...q.away])],
    look: incoming.look > q.look ? incoming.look : q.look,
    friendLooks: Object.fromEntries(
      [...Object.entries(q.friendLooks), ...Object.entries(incoming.friendLooks)]
        .sort(([, a], [, b]) => a! - b!),
    ),
  }));
}
