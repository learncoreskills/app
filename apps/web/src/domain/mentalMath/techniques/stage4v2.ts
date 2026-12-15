import { X, int, pick, type TechniqueGenerator } from "./shared.js";

/** Stage 4 additions (spec 091): division shortcuts and checks (sheet 3-5). */
export const stage4v2: Record<string, TechniqueGenerator> = {
  "div-8": (r) => {
    const q = int(r, 3, 40);
    return {
      expression: `${q * 8} / 8`,
      answer: q,
      steps: `${q * 8} / 2 = ${q * 4}, ${q * 4} / 2 = ${q * 2}, ${q * 2} / 2 = ${q}`,
    };
  },
  "div-20": (r) => {
    const q = int(r, 3, 49);
    return { expression: `${q * 20} / 20`, answer: q, steps: `${q * 20} / 2 = ${q * 10}, ${q * 10} / 10 = ${q}` };
  },
  "div-25": (r) => {
    const q = int(r, 2, 40);
    return { expression: `${q * 25} / 25`, answer: q, steps: `${q * 25} ${X} 4 = ${q * 100}, ${q * 100} / 100 = ${q}` };
  },
  "div-50": (r) => {
    const q = int(r, 2, 60);
    return { expression: `${q * 50} / 50`, answer: q, steps: `${q * 50} ${X} 2 = ${q * 100}, ${q * 100} / 100 = ${q}` };
  },
  "cancel-common-factors": (r) => {
    const g = pick(r, [2, 3, 4, 5, 6, 10]);
    const d = int(r, 2, 9);
    const q = int(r, 2, 15);
    const a = q * d * g;
    const b = d * g;
    return {
      expression: `${a} / ${b}`,
      answer: q,
      steps: `${a} / ${g} = ${a / g}, ${b} / ${g} = ${d}, ${a / g} / ${d} = ${q}`,
    };
  },
  "partial-quotients": (r) => {
    const d = pick(r, [12, 15, 25]);
    const tens = int(r, 1, 5) * 10;
    const ones = int(r, 2, 9);
    const q = tens + ones;
    return {
      expression: `${d * q} / ${d}`,
      answer: q,
      steps: `${d * tens} / ${d} = ${tens}, ${d * ones} / ${d} = ${ones}, ${tens} + ${ones} = ${q}`,
    };
  },
  "check-division": (r) => {
    const d = int(r, 6, 25);
    const q = int(r, 6, 15);
    return {
      expression: `${d * q} / ${d}`,
      answer: q,
      steps: `${q} ${X} ${d} = ${d * q}, so ${d * q} / ${d} = ${q}`,
    };
  },
};
