import { M, X, int, pick, shuffle, type GeneratedQuestion, type Rand, type TechniqueGenerator } from "./shared.js";

/** Multiple-choice question: three shuffled options, the sensible one is `answer`. */
function choice(r: Rand, expression: string, answer: number, wrong: [number, number], steps: string): GeneratedQuestion {
  const texts = shuffle([answer, ...wrong].map(String), r);
  return { expression, answer, answerText: String(answer), choices: texts, steps };
}

/** Stage 6 - estimate and check (sheet 4-6). "Round before calculating" and "Is the size right?" are multiple choice. */
export const stage6: Record<string, TechniqueGenerator> = {
  "order-of-operations": (r) => {
    const a = int(r, 2, 20);
    const b = int(r, 2, 9);
    const c = int(r, 2, 9);
    switch (int(r, 0, 3)) {
      case 0:
        return { expression: `${a} + ${b} x ${c}`, answer: a + b * c, steps: `${b} ${X} ${c} = ${b * c}, ${a} + ${b * c} = ${a + b * c}` };
      case 1:
        return {
          expression: `(${a} + ${b}) x ${c}`,
          answer: (a + b) * c,
          steps: `${a} + ${b} = ${a + b}, ${a + b} ${X} ${c} = ${(a + b) * c}`,
        };
      case 2: {
        const big = a * b + int(r, 1, 20);
        return {
          expression: `${big} - ${a} x ${b}`,
          answer: big - a * b,
          steps: `${a} ${X} ${b} = ${a * b}, ${big} ${M} ${a * b} = ${big - a * b}`,
        };
      }
      default:
        return {
          expression: `${a} x ${b} + ${c}`,
          answer: a * b + c,
          steps: `${a} ${X} ${b} = ${a * b}, ${a * b} + ${c} = ${a * b + c}`,
        };
    }
  },
  "round-before-calculating": (r) => {
    const ta = int(r, 2, 9);
    const tb = int(r, 2, 9);
    const a = ta * 10 + pick(r, [-2, -1, 1, 2]);
    const b = tb * 10 + pick(r, [-2, -1, 1, 2]);
    const e = ta * tb * 100;
    return choice(r, `${a} x ${b} ~`, e, [e * 10, e / 10], `${ta * 10} ${X} ${tb * 10} = ${e}`);
  },
  "check-last-digit": (r) => {
    const a = int(r, 12, 299);
    const b = int(r, 12, 99);
    const p = (a % 10) * (b % 10);
    return {
      expression: `last digit of ${a} x ${b}`,
      answer: p % 10,
      steps: `${a % 10} ${X} ${b % 10} = ${p}, ends in ${p % 10}`,
    };
  },
  "size-check": (r) => {
    const e = pick(r, [10, 100, 1000]);
    const d = int(r, 3, 9);
    const n = e * d + int(r, -d, d);
    return choice(r, `${n} / ${d} ~`, e, [e * 10, e / 10], `${n} ≈ ${e * d}, ${e * d} / ${d} = ${e}`);
  },
};

