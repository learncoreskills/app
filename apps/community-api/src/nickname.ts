/**
 * Generated nicknames (099 US6): never typed. Every word reads the same and is harmless in English and in French.
 */
export const FIRST_WORDS = [
  "Astro", "Cosmo", "Nova", "Luna", "Solar", "Aqua", "Polar", "Turbo", "Mega", "Super",
  "Ultra", "Mini", "Zen", "Disco", "Mango", "Cactus", "Safari", "Tango", "Bravo", "Magic",
] as const;

export const SECOND_WORDS = [
  "Panda", "Koala", "Lynx", "Puma", "Orca", "Gecko", "Toucan", "Condor", "Bison", "Iguana",
  "Jaguar", "Gibbon", "Cobra", "Koi", "Phoenix", "Dragon", "Kiwi", "Colibri", "Yak", "Lion",
] as const;

/** A whole number from 0 to `below - 1`. */
export type Draw = (below: number) => number;

const draw: Draw = (below) => crypto.getRandomValues(new Uint32Array(1))[0]! % below;

export function newNickname(random: Draw = draw): string {
  return `${FIRST_WORDS[random(FIRST_WORDS.length)]} ${SECOND_WORDS[random(SECOND_WORDS.length)]} ${10 + random(90)}`;
}
