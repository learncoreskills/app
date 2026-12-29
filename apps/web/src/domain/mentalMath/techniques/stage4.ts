import { X, coin, int, pick, type TechniqueGenerator } from "./shared.js";

/** Stage 4 - division (sheet 3-4). */
export const stage4: Record<string, TechniqueGenerator> = {
  "div-10-100": (r) => {
    const q = int(r, 2, 99);
    const d = pick(r, [10, 100, 1000]);
    return { expression: `${q * d} / ${d}`, answer: q, steps: `${q * d} → ${q}` };
  },
  "div-2-4": (r) => {
    const q = int(r, 5, 45);
    return coin(r)
      ? { expression: `${q * 2} / 2`, answer: q, steps: `${q * 2} / 2 = ${q}` }
      : { expression: `${q * 4} / 4`, answer: q, steps: `${q * 4} / 2 = ${q * 2}, ${q * 2} / 2 = ${q}` };
  },
  "missing-factor": (r) => {
    const d = int(r, 3, 9);
    const q = int(r, 3, 9);
    return { expression: `${d * q} / ${d}`, answer: q, steps: `${d} ${X} ? = ${d * q}, ${d} ${X} ${q} = ${d * q} → ${q}` };
  },
  "divisibility-rules": (r) => {
    const d = pick(r, [2, 3, 5, 9, 10]);
    const q =
      d === 2 ? int(r, 6, 49) : d === 3 ? int(r, 4, 33) : d === 5 ? int(r, 3, 19) : d === 9 ? int(r, 2, 11) : int(r, 2, 9);
    const n = d * q;
    const digits = String(n).split("").map(Number);
    const sum = digits.reduce((a, b) => a + b, 0);
    const test = d === 3 || d === 9 ? `${digits.join(" + ")} = ${sum}` : `${n % 10}`;
    return { expression: `${n} / ${d}`, answer: q, steps: `${test} → ${d}, ${n} / ${d} = ${q}` };
  },
  "div-5": (r) => {
    const q = int(r, 4, 40);
    return { expression: `${q * 5} / 5`, answer: q, steps: `${q * 5} ${X} 2 = ${q * 10}, ${q * 10} / 10 = ${q}` };
  },
  "break-apart-division": (r) => {
    const d = pick(r, [2, 3, 4, 5]);
    const parts = [20, 30, 40, 50, 60, 70, 80, 90].filter((p) => p % d === 0);
    const big = pick(r, parts);
    const j = int(r, 1, 3);
    const small = d * j;
    return {
      expression: `${big + small} / ${d}`,
      answer: big / d + j,
      steps: `${big} / ${d} = ${big / d}, ${small} / ${d} = ${j}, ${big / d} + ${j} = ${big / d + j}`,
    };
  },
};
