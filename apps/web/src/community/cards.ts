import type { CreatureId } from "../domain/sea/creatures.js";
import type { OpenSea } from "../domain/sea/seaWorlds.js";

/** `<subject folder>/<friend id>`, the same id the site assembly publishes. */
export const cardId = (seaFolder: string, creature: CreatureId): string => `${seaFolder}/${creature.slice(creature.indexOf(":") + 1)}`;

/** The cards a child has unlocked: the friends of the open seas. */
export const earnedCards = (friends: readonly CreatureId[], seas: readonly OpenSea[]): string[] =>
  seas.flatMap((sea) => sea.creatures.filter((c) => friends.includes(c.id)).map((c) => cardId(sea.id, c.id)));
