/**
 * The cards a community player can send (099 US6): `<subject folder>/<friend id>` for every friend of every sea.
 * `extra` adds friends a sea does not declare yet (the maths friends the app carries, 097 T012).
 */
export function cardList(seas, extra = {}) {
  const ids = seas.flatMap(({ folder, sea }) =>
    [...(sea.creatures ?? []), ...(extra[folder] ?? [])].map((creature) => `${folder}/${creature.id}`),
  );
  return [...new Set(ids)].sort();
}
