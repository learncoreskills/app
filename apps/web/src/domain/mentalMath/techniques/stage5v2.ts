import {
  X,
  coin,
  dec,
  decValue,
  fractionAnswer,
  fractionSteps,
  int,
  pick,
  type TechniqueGenerator,
} from "./shared.js";

/** Stage 5 additions (spec 091): percent, fractions, decimals (sheet 5-6). Denominators <= 12, answers reduced. */
export const stage5v2: Record<string, TechniqueGenerator> = {
  "percent-5-20": (r) => {
    if (coin(r)) {
      const k = int(r, 2, 20);
      const base = 20 * k;
      return { expression: `5% of ${base}`, answer: k, steps: `${base} / 10 = ${2 * k}, ${2 * k} / 2 = ${k}` };
    }
    const k = int(r, 3, 40);
    const base = 10 * k;
    return { expression: `20% of ${base}`, answer: 2 * k, steps: `${base} / 10 = ${k}, ${k} ${X} 2 = ${2 * k}` };
  },
  "decimal-percent": (r) => {
    const p = int(r, 2, 98);
    if (coin(r)) {
      return { expression: `${dec(p, 2)} as %`, answer: p, steps: `${dec(p, 2)} → ${p} %` };
    }
    return { expression: `${p}% as decimal`, answer: decValue(p, 2), steps: `${p} % → ${dec(p, 2)}` };
  },
  "fraction-add-same": (r) => {
    const d = int(r, 3, 12);
    const a = int(r, 1, d - 2);
    const b = int(r, 1, d - a);
    return {
      expression: `${a}/${d} + ${b}/${d}`,
      ...fractionAnswer(a + b, d),
      steps: `${a} + ${b} = ${a + b}, ${fractionSteps(a + b, d)}`,
    };
  },
  "fraction-of-number": (r) => {
    const d = int(r, 2, 10);
    const n = int(r, 1, d - 1);
    const k = int(r, 2, 12);
    return {
      expression: `${n}/${d} of ${d * k}`,
      answer: n * k,
      steps: `${d * k} / ${d} = ${k}, ${k} ${X} ${n} = ${n * k}`,
    };
  },
  "fraction-multiply": (r) => {
    const b = int(r, 2, 12);
    const d = int(r, 2, 12);
    const a = int(r, 1, b - 1);
    const c = int(r, 1, d - 1);
    return {
      expression: `${a}/${b} x ${c}/${d}`,
      ...fractionAnswer(a * c, b * d),
      steps: `${a} ${X} ${c} = ${a * c}, ${b} ${X} ${d} = ${b * d}, ${fractionSteps(a * c, b * d)}`,
    };
  },
  "fraction-divide": (r) => {
    if (coin(r)) {
      const [a, b] = pick(r, [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [1, 5], [3, 5]] as const);
      const k = int(r, 2, 12);
      return {
        expression: `${k} / (${a}/${b})`,
        ...fractionAnswer(k * b, a),
        steps: `${k} ${X} ${b}/${a} = ${fractionSteps(k * b, a)}`,
      };
    }
    const b = int(r, 2, 10);
    const d = int(r, 2, 10);
    const a = int(r, 1, b - 1);
    const c = int(r, 1, d - 1);
    return {
      expression: `${a}/${b} / (${c}/${d})`,
      ...fractionAnswer(a * d, b * c),
      steps: `${a}/${b} ${X} ${d}/${c} = ${fractionSteps(a * d, b * c)}`,
    };
  },
  "divide-decimals": (r) => {
    const dp = coin(r) ? 1 : 2;
    const bu = int(r, 2, 9);
    const q = int(r, 2, 20);
    const au = bu * q;
    return {
      expression: `${dec(au, dp)} / ${dec(bu, dp)}`,
      answer: q,
      steps: `${dec(au, dp)} / ${dec(bu, dp)} → ${au} / ${bu} = ${q}`,
    };
  },
};

