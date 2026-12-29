import { useTranslation } from "./translation.js";

/** Largest number that has a word key (`numberWord.0` .. `numberWord.100`, en + fr). */
export const MAX_NUMBER_WORD = 100;

/** The word for a whole number 0-100 in the page language; beyond that, the numeral itself. */
export function useNumberWord(): (n: number) => string {
  const { t } = useTranslation();
  return (n) => (Number.isInteger(n) && n >= 0 && n <= MAX_NUMBER_WORD ? t(`numberWord.${n.toString()}`) : n.toString());
}
