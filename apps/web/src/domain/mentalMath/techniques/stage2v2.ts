import { M, coin, int, type Rand, type TechniqueGenerator } from "./shared.js";

/** Splits a 3-digit number into hundreds, tens and ones values. */
function parts(n: number): [number, number, number] {
  return [n - (n % 100), (n % 100) - (n % 10), n % 10];
}

/** 3-digit number with non-zero tens and ones digits, hundreds in [lo, hi]. */
function threeDigit(r: Rand, lo: number, hi: number): number {
  return int(r, lo, hi) * 100 + int(r, 1, 9) * 10 + int(r, 1, 9);
}

/** Stage 2 additions (spec 091): within 100 to 1 000 (sheet 1-2). */
export const stage2v2: Record<string, TechniqueGenerator> = {
  "make-100": (r) => {
    const a = int(r, 11, 89);
    const p = 100 - a;
    if (coin(r)) {
      return { expression: `100 - ${a}`, answer: p, steps: `${a} + ${p} = 100, so 100 ${M} ${a} = ${p}` };
    }
    const t = int(r, 5, 9);
    return { expression: `${a} + ${p + t}`, answer: 100 + t, steps: `${a} + ${p} = 100, 100 + ${t} = ${100 + t}` };
  },
  "reorder-make-tens": (r) => {
    const c = int(r, 11, 89);
    if (coin(r)) {
      const a = int(r, 11, 89);
      return {
        expression: `${a} + ${c} + ${100 - a}`,
        answer: 100 + c,
        steps: `${a} + ${100 - a} = 100, 100 + ${c} = ${100 + c}`,
      };
    }
    const a = int(r, 2, 8);
    return {
      expression: `${a} + ${c} + ${10 - a}`,
      answer: 10 + c,
      steps: `${a} + ${10 - a} = 10, 10 + ${c} = ${10 + c}`,
    };
  },
  "add-99-101": (r) => {
    const a = int(r, 120, 899);
    const k = coin(r) ? 99 : 101;
    const expression = coin(r) ? `${a} + ${k}` : `${k} + ${a}`;
    const op = k === 99 ? M : "+";
    return {
      expression,
      answer: a + k,
      steps: `${a} + 100 = ${a + 100}, ${a + 100} ${op} 1 = ${a + k}`,
    };
  },
  "add-in-parts-3": (r) => {
    const a = threeDigit(r, 1, 5);
    const b = threeDigit(r, 1, 3);
    const [bh, bt, bo] = parts(b);
    return {
      expression: `${a} + ${b}`,
      answer: a + b,
      steps: `${a} + ${bh} = ${a + bh}, ${a + bh} + ${bt} = ${a + bh + bt}, ${a + bh + bt} + ${bo} = ${a + b}`,
    };
  },
  "add-left-to-right": (r) => {
    const a = threeDigit(r, 2, 6);
    const b = threeDigit(r, 1, 2);
    const [bh, bt] = parts(b);
    return {
      expression: `${a} + ${b}`,
      answer: a + b,
      steps: `${a} → ${a + bh} → ${a + bh + bt} → ${a + b}`,
    };
  },
  "compensate-add-3": (r) => {
    const round = int(r, 2, 9) * 100;
    const gap = int(r, 1, 3);
    const b = round - gap;
    const a = int(r, 11, 399);
    return {
      expression: coin(r) ? `${b} + ${a}` : `${a} + ${b}`,
      answer: a + b,
      steps: `${round} + ${a} = ${round + a}, ${round + a} ${M} ${gap} = ${a + b}`,
    };
  },
  "subtract-99-101": (r) => {
    const a = int(r, 200, 999);
    const k = coin(r) ? 99 : 101;
    const op = k === 99 ? "+" : M;
    return {
      expression: `${a} - ${k}`,
      answer: a - k,
      steps: `${a} ${M} 100 = ${a - 100}, ${a - 100} ${op} 1 = ${a - k}`,
    };
  },
  "subtract-in-parts-3": (r) => {
    const a = threeDigit(r, 5, 9);
    const b = threeDigit(r, 1, 4);
    const [bh, bt, bo] = parts(b);
    return {
      expression: `${a} - ${b}`,
      answer: a - b,
      steps: `${a} ${M} ${bh} = ${a - bh}, ${a - bh} ${M} ${bt} = ${a - bh - bt}, ${a - bh - bt} ${M} ${bo} = ${a - b}`,
    };
  },
  "compensate-subtract-3": (r) => {
    const round = int(r, 2, 8) * 100;
    const gap = int(r, 1, 3);
    const b = round - gap;
    const a = int(r, round + 10, 999);
    return {
      expression: `${a} - ${b}`,
      answer: a - b,
      steps: `${a} ${M} ${round} = ${a - round}, ${a - round} + ${gap} = ${a - b}`,
    };
  },
  "subtract-from-round": (r) => {
    if (coin(r)) {
      let n = int(r, 11, 99);
      while (n % 10 === 0) n = int(r, 11, 99);
      const d1 = Math.floor(n / 10);
      const d2 = n % 10;
      return { expression: `100 - ${n}`, answer: 100 - n, steps: `9 ${M} ${d1} = ${9 - d1}, 10 ${M} ${d2} = ${10 - d2} → ${100 - n}` };
    }
    let n = int(r, 101, 999);
    while (n % 10 === 0) n = int(r, 101, 999);
    const [d1, d2, d3] = String(n).split("").map(Number) as [number, number, number];
    return {
      expression: `1000 - ${n}`,
      answer: 1000 - n,
      steps: `9 ${M} ${d1} = ${9 - d1}, 9 ${M} ${d2} = ${9 - d2}, 10 ${M} ${d3} = ${10 - d3} → ${1000 - n}`,
    };
  },
  "check-subtraction-adding": (r) => {
    const b = int(r, 101, 499);
    const a = int(r, b + 101, 999);
    return {
      expression: `${a} - ${b}`,
      answer: a - b,
      steps: `${a - b} + ${b} = ${a}, so ${a} ${M} ${b} = ${a - b}`,
    };
  },
};
