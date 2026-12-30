interface Creature {
  id: string;
}
export declare function cardList(
  seas: { folder: string; sea: { creatures?: readonly Creature[] } }[],
  extra?: Record<string, readonly Creature[]>,
): string[];
