import { M, coin, int, pick, type TechniqueGenerator } from "./shared.js";

/** Stage 2 - within 100 (sheet 1). */
export const stage2: Record<string, TechniqueGenerator> = {
  "add-sub-10": (r) => {
    if (coin(r)) {
      const a = int(r, 11, 89);
      return { expression: `${a} + 10`, answer: a + 10, steps: `${a} + 10 = ${a + 10}` };
    }
    const a = int(r, 20, 99);
    return { expression: `${a} - 10`, answer: a - 10, steps: `${a} ${M} 10 = ${a - 10}` };
  },
  "whole-tens": (r) => {
    const t = pick(r, [20, 30, 40, 50, 60]);
    if (coin(r)) {
      const a = int(r, 11, 99 - t);
      return { expression: `${a} + ${t}`, answer: a + t, steps: `${a} + ${t} = ${a + t}` };
    }
    const a = int(r, t + 1, 99);
    return { expression: `${a} - ${t}`, answer: a - t, steps: `${a} ${M} ${t} = ${a - t}` };
  },
  "tens-then-ones": (r) => {
    const a = int(r, 11, 60);
    const b = int(r, 11, 39);
    const tens = b - (b % 10);
    const ones = b % 10 || 1;
    const bb = tens + ones;
    return {
      expression: `${a} + ${bb}`,
      answer: a + bb,
      steps: `${a} + ${tens} = ${a + tens}, ${a + tens} + ${ones} = ${a + bb}`,
    };
  },
  "make-next-ten": (r) => {
    let a = int(r, 18, 88);
    while (a % 10 < 5) a = int(r, 18, 88);
    const toTen = 10 - (a % 10);
    const b = int(r, toTen + 1, 9);
    return { expression: `${a} + ${b}`, answer: a + b, steps: `${a} + ${toTen} = ${a + toTen}, ${a + toTen} + ${b - toTen} = ${a + b}` };
  },
  "add-9-11-19-21": (r) => {
    const k = pick(r, [9, 11, 19, 21]);
    const a = int(r, 12, 70);
    const round = k < 15 ? 10 : 20;
    const gap = k - round;
    const mid = a + round;
    const op = gap < 0 ? M : "+";
    return {
      expression: coin(r) ? `${a} + ${k}` : `${k} + ${a}`,
      answer: a + k,
      steps: `${a} + ${round} = ${mid}, ${mid} ${op} ${Math.abs(gap)} = ${a + k}`,
    };
  },
  "round-adjust-add": (r) => {
    const a = int(r, 11, 50);
    const b = int(r, 1, 4) * 10 + int(r, 6, 9);
    const up = 10 - (b % 10);
    const rounded = b + up;
    return {
      expression: `${a} + ${b}`,
      answer: a + b,
      steps: `${a} + ${rounded} = ${a + rounded}, ${a + rounded} ${M} ${up} = ${a + b}`,
    };
  },
  "round-adjust-subtract": (r) => {
    const b = int(r, 1, 5) * 10 + int(r, 7, 9);
    const a = int(r, b + 10, 99);
    const up = 10 - (b % 10);
    const rounded = b + up;
    return {
      expression: `${a} - ${b}`,
      answer: a - b,
      steps: `${a} ${M} ${rounded} = ${a - rounded}, ${a - rounded} + ${up} = ${a - b}`,
    };
  },
  "count-up-subtract": (r) => {
    const t = int(r, 3, 9) * 10;
    const p = int(r, 1, 4);
    const q = int(r, 1, 5);
    const b = t - p;
    const a = t + q;
    return { expression: `${a} - ${b}`, answer: p + q, steps: `${b} + ${p} = ${t}, ${t} + ${q} = ${a}, ${p} + ${q} = ${p + q}` };
  },
  "equal-change": (r) => {
    const b = int(r, 2, 8) * 10 + int(r, 6, 9);
    const s = 10 - (b % 10);
    const a = int(r, b + 5, 96);
    return {
      expression: `${a} - ${b}`,
      answer: a - b,
      steps: `${a} + ${s} = ${a + s}, ${b} + ${s} = ${b + s}, ${a + s} ${M} ${b + s} = ${a - b}`,
    };
  },
  "doubles-two-digit": (r) => {
    const t = int(r, 1, 4);
    const o = int(r, 1, 9);
    const n = t * 10 + o;
    return {
      expression: coin(r) ? `2 x ${n}` : `${n} x 2`,
      answer: 2 * n,
      steps: `${t * 20} + ${2 * o} = ${2 * n}`,
    };
  },
};
