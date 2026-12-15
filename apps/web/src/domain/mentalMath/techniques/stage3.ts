import { M, X, coin, int, pick, type GeneratedQuestion, type Rand, type TechniqueGenerator } from "./shared.js";

/** Writes `m x a` or `a x m` at random (the trick is the same). */
function times(r: Rand, m: number, a: number, answer: number, steps: string): GeneratedQuestion {
  return { expression: coin(r) ? `${m} x ${a}` : `${a} x ${m}`, answer, steps };
}

/** Stage 3 - multiplication (sheet 2-3). */
export const stage3: Record<string, TechniqueGenerator> = {
  "times-10-100": (r) => {
    const a = int(r, 2, 99);
    const m = pick(r, [10, 100, 1000]);
    return { expression: `${a} x ${m}`, answer: a * m, steps: `${a} → ${a * m}` };
  },
  "times-2-4": (r) => {
    if (coin(r)) {
      const a = int(r, 12, 99);
      return times(r, 2, a, 2 * a, `${a} + ${a} = ${2 * a}`);
    }
    const a = int(r, 12, 49);
    return times(r, 4, a, 4 * a, `${a} ${X} 2 = ${2 * a}, ${2 * a} ${X} 2 = ${4 * a}`);
  },
  "times-5": (r) => {
    const a = int(r, 6, 49);
    return times(r, 5, a, 5 * a, `${a} ${X} 10 = ${10 * a}, ${10 * a} / 2 = ${5 * a}`);
  },
  "times-9": (r) => {
    const a = int(r, 2, 15);
    return times(r, 9, a, 9 * a, `10 ${X} ${a} = ${10 * a}, ${10 * a} ${M} ${a} = ${9 * a}`);
  },
  "times-3-6": (r) => {
    const a = int(r, 3, 12);
    return coin(r)
      ? times(r, 3, a, 3 * a, `2 ${X} ${a} = ${2 * a}, ${2 * a} + ${a} = ${3 * a}`)
      : times(r, 6, a, 6 * a, `3 ${X} ${a} = ${3 * a}, ${3 * a} ${X} 2 = ${6 * a}`);
  },
  "times-7-8": (r) => {
    const a = int(r, 3, 12);
    return coin(r)
      ? times(r, 7, a, 7 * a, `5 ${X} ${a} = ${5 * a}, 2 ${X} ${a} = ${2 * a}, ${5 * a} + ${2 * a} = ${7 * a}`)
      : times(r, 8, a, 8 * a, `4 ${X} ${a} = ${4 * a}, ${4 * a} ${X} 2 = ${8 * a}`);
  },
  "times-11": (r) => {
    let n = int(r, 12, 98);
    while (Math.floor(n / 10) + (n % 10) > 9) n = int(r, 12, 98);
    const d1 = Math.floor(n / 10);
    const d2 = n % 10;
    return times(r, 11, n, 11 * n, `${d1}, ${d1} + ${d2} = ${d1 + d2}, ${d2} → ${11 * n}`);
  },
  "times-12-15": (r) => {
    const a = int(r, 3, 12);
    return coin(r)
      ? times(r, 12, a, 12 * a, `10 ${X} ${a} = ${10 * a}, 2 ${X} ${a} = ${2 * a}, ${10 * a} + ${2 * a} = ${12 * a}`)
      : times(r, 15, a, 15 * a, `10 ${X} ${a} = ${10 * a}, ${10 * a} / 2 = ${5 * a}, ${10 * a} + ${5 * a} = ${15 * a}`);
  },
  "multiples-of-ten": (r) => {
    const t = int(r, 2, 9);
    const d = int(r, 2, 9);
    return { expression: `${t * 10} x ${d}`, answer: t * d * 10, steps: `${t} ${X} ${d} = ${t * d}, ${t * d} ${X} 10 = ${t * d * 10}` };
  },
  "break-apart": (r) => {
    let a = int(r, 11, 29);
    while (a % 10 === 0) a = int(r, 11, 29);
    const b = int(r, 3, 9);
    const tens = a - (a % 10);
    const ones = a % 10;
    return {
      expression: `${a} x ${b}`,
      answer: a * b,
      steps: `${tens} ${X} ${b} = ${tens * b}, ${ones} ${X} ${b} = ${ones * b}, ${tens * b} + ${ones * b} = ${a * b}`,
    };
  },
  "halve-double": (r) => {
    const a = int(r, 3, 20) * 2;
    const b = pick(r, [5, 15, 25]);
    return {
      expression: `${a} x ${b}`,
      answer: a * b,
      steps: `${a} / 2 = ${a / 2}, ${b} ${X} 2 = ${b * 2}, ${a / 2} ${X} ${b * 2} = ${a * b}`,
    };
  },
  "times-25": (r) => {
    const a = int(r, 2, 24);
    return times(r, 25, a, 25 * a, `100 ${X} ${a} = ${100 * a}, ${100 * a} / 4 = ${25 * a}`);
  },
};
