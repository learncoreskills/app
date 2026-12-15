import { M, coin, int, pick, type TechniqueGenerator } from "./shared.js";

/** Stage 1 - within 20 (sheet K). */
export const stage1: Record<string, TechniqueGenerator> = {
  "count-on": (r) => {
    const small = int(r, 2, 5);
    const big = int(r, 6, 15);
    const sum = small + big;
    const list = Array.from({ length: small }, (_, i) => big + i + 1).join(", ");
    return { expression: coin(r) ? `${small} + ${big}` : `${big} + ${small}`, answer: sum, steps: `${big} → ${list} = ${sum}` };
  },
  doubles: (r) => {
    const a = int(r, 1, 10);
    return coin(r)
      ? { expression: `${a} + ${a}`, answer: 2 * a, steps: `${a} + ${a} = ${2 * a}` }
      : { expression: `${2 * a} - ${a}`, answer: a, steps: `${a} + ${a} = ${2 * a}, ${2 * a} ${M} ${a} = ${a}` };
  },
  "near-doubles": (r) => {
    const a = int(r, 1, 9);
    const [x, y] = coin(r) ? [a, a + 1] : [a + 1, a];
    return { expression: `${x} + ${y}`, answer: 2 * a + 1, steps: `${a} + ${a} = ${2 * a}, ${2 * a} + 1 = ${2 * a + 1}` };
  },
  "make-10": (r) => {
    const a = int(r, 1, 9);
    const c = int(r, 1, 9);
    return {
      expression: `${a} + ${c} + ${10 - a}`,
      answer: 10 + c,
      steps: `${a} + ${10 - a} = 10, 10 + ${c} = ${10 + c}`,
    };
  },
  "add-9": (r) => {
    const a = int(r, 1, 11);
    return {
      expression: coin(r) ? `${a} + 9` : `9 + ${a}`,
      answer: a + 9,
      steps: `${a} + 10 = ${a + 10}, ${a + 10} ${M} 1 = ${a + 9}`,
    };
  },
  "add-8": (r) => {
    const a = int(r, 2, 12);
    return {
      expression: coin(r) ? `${a} + 8` : `8 + ${a}`,
      answer: a + 8,
      steps: `${a} + 10 = ${a + 10}, ${a + 10} ${M} 2 = ${a + 8}`,
    };
  },
  "bridge-10": (r) => {
    let a = int(r, 2, 9);
    let b = int(r, 2, 9);
    while (a + b <= 10) {
      a = int(r, 2, 9);
      b = int(r, 2, 9);
    }
    const toTen = 10 - a;
    return { expression: `${a} + ${b}`, answer: a + b, steps: `${a} + ${toTen} = 10, 10 + ${b - toTen} = ${a + b}` };
  },
  "subtract-by-adding-up": (r) => {
    const a = int(r, 11, 18);
    const b = int(r, 6, 9);
    const first = 10 - b;
    const second = a - 10;
    return {
      expression: `${a} - ${b}`,
      answer: a - b,
      steps: `${b} + ${first} = 10, 10 + ${second} = ${a}, ${first} + ${second} = ${a - b}`,
    };
  },
  "subtract-9-8": (r) => {
    const k = pick(r, [9, 8]);
    const a = int(r, 10, 20);
    return {
      expression: `${a} - ${k}`,
      answer: a - k,
      steps: `${a} ${M} 10 = ${a - 10}, ${a - 10} + ${10 - k} = ${a - k}`,
    };
  },
  "subtract-through-10": (r) => {
    const a = int(r, 12, 18);
    const b = int(r, a - 10 + 1, 9);
    const down = a - 10;
    return { expression: `${a} - ${b}`, answer: a - b, steps: `${a} ${M} ${down} = 10, 10 ${M} ${b - down} = ${a - b}` };
  },
};
