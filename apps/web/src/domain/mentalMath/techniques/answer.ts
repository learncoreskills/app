import type { GeneratedQuestion } from "./shared.js";

interface Rational {
  num: number;
  den: number;
}

/** Parses "12", "-3", "0.35", "0,35" or "3/4" (spaces and the unicode minus tolerated); null when not a number. */
export function parseTypedAnswer(text: string): Rational | null {
  const t = text.trim().replace(/\s+/g, "").replace("−", "-").replace(",", ".");
  const frac = /^(-?\d+)\/(\d+)$/.exec(t);
  if (frac) {
    const den = Number(frac[2]);
    return den === 0 ? null : { num: Number(frac[1]), den };
  }
  const dec = /^(-?)(\d+)(?:\.(\d+))?$/.exec(t);
  if (!dec) return null;
  const digits = dec[3] ?? "";
  const num = Number(`${dec[2]}${digits}`) * (dec[1] ? -1 : 1);
  return { num, den: 10 ** digits.length };
}

function expected(q: GeneratedQuestion): Rational | null {
  if (q.fraction) return q.fraction;
  return parseTypedAnswer(q.answerText ?? String(q.answer));
}

/** True when the typed answer has the same value as the question's answer (2/4 = 1/2, 0.50 = 0.5). */
export function answerMatches(q: GeneratedQuestion, typed: string): boolean {
  const want = expected(q);
  const got = parseTypedAnswer(typed);
  if (!want || !got) return false;
  return want.num * got.den === got.num * want.den;
}

/** Answer as shown to the child (reduced fraction, decimal, choice text or integer). */
export function displayAnswer(q: GeneratedQuestion): string {
  return q.answerText ?? String(q.answer);
}
