import { M, X, coin, dec, decValue, int, pick, signed, type TechniqueGenerator } from "./shared.js";

/** Stage 5 - signed numbers, percent, decimals (sheet 5-6). */
export const stage5: Record<string, TechniqueGenerator> = {
  "add-negative": (r) => {
    const a = int(r, 3, 15);
    const b = int(r, 2, 12);
    return {
      expression: `${a} + (-${b})`,
      answer: a - b,
      steps: `${a} + (${M}${b}) = ${a} ${M} ${b} = ${signed(a - b)}`,
    };
  },
  "subtract-negative": (r) => {
    const a = int(r, 3, 15);
    const b = int(r, 2, 12);
    return {
      expression: `${a} - (-${b})`,
      answer: a + b,
      steps: `${a} ${M} (${M}${b}) = ${a} + ${b} = ${a + b}`,
    };
  },
  "signs-mul-div": (r) => {
    const a = int(r, 2, 9);
    const b = int(r, 2, 9);
    const negA = coin(r);
    const negB = coin(r);
    const negative = negA !== negB;
    const sa = negA ? `(-${a})` : `${a}`;
    const sb = negB ? `(-${b})` : `${b}`;
    const sign = negative ? M : "+";
    const answer = negative ? -(a * b) : a * b;
    if (coin(r)) {
      return { expression: `${sa} x ${sb}`, answer, steps: `${sign}, ${a} ${X} ${b} = ${a * b} → ${signed(answer)}` };
    }
    const prod = a * b;
    const sp = negA ? `(-${prod})` : `${prod}`;
    const quotient = negative ? -a : a;
    return {
      expression: `${sp} / ${sb}`,
      answer: quotient,
      steps: `${sign}, ${prod} / ${b} = ${a} → ${signed(quotient)}`,
    };
  },
  "percent-10-50-1": (r) => {
    const p = pick(r, [10, 50, 1]);
    const base = p === 10 ? int(r, 2, 20) * 10 : p === 50 ? int(r, 5, 100) * 2 : int(r, 1, 9) * 100;
    const div = p === 10 ? 10 : p === 50 ? 2 : 100;
    return { expression: `${p}% of ${base}`, answer: base / div, steps: `${base} / ${div} = ${base / div}` };
  },
  "percent-25-75": (r) => {
    const base = int(r, 2, 25) * 4;
    const half = base / 2;
    const quarter = half / 2;
    return coin(r)
      ? { expression: `25% of ${base}`, answer: quarter, steps: `${base} / 2 = ${half}, ${half} / 2 = ${quarter}` }
      : {
          expression: `75% of ${base}`,
          answer: quarter * 3,
          steps: `${base} / 2 = ${half}, ${half} / 2 = ${quarter}, ${quarter} ${X} 3 = ${quarter * 3}`,
        };
  },
  "decimal-tenths": (r) => {
    const a = int(r, 1, 99);
    const b = int(r, 1, 99);
    if (coin(r)) {
      return {
        expression: `${dec(a, 1)} + ${dec(b, 1)}`,
        answer: decValue(a + b, 1),
        steps: `${a} + ${b} = ${a + b} → ${dec(a + b, 1)}`,
      };
    }
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    return {
      expression: `${dec(hi, 1)} - ${dec(lo, 1)}`,
      answer: decValue(hi - lo, 1),
      steps: `${hi} ${M} ${lo} = ${hi - lo} → ${dec(hi - lo, 1)}`,
    };
  },
  "decimal-shift": (r) => {
    const mode = int(r, 0, 3);
    let n = int(r, 11, 999);
    while (n % 10 === 0) n = int(r, 11, 999);
    if (mode === 0) return { expression: `${dec(n, 1)} x 10`, answer: n, steps: `${dec(n, 1)} → ${n}` };
    if (mode === 1) return { expression: `${dec(n, 2)} x 100`, answer: n, steps: `${dec(n, 2)} → ${n}` };
    if (mode === 2) return { expression: `${n} / 10`, answer: decValue(n, 1), steps: `${n} → ${dec(n, 1)}` };
    return { expression: `${n} / 100`, answer: decValue(n, 2), steps: `${n} → ${dec(n, 2)}` };
  },
  "square-ending-5": (r) => {
    const t = int(r, 1, 19);
    const prod = t * (t + 1);
    return {
      expression: `${t * 10 + 5}^2`,
      answer: (t * 10 + 5) ** 2,
      steps: `${t} ${X} ${t + 1} = ${prod}, ${prod}25 → ${(t * 10 + 5) ** 2}`,
    };
  },
  "times-99-big": (r) => {
    if (coin(r)) {
      const a = int(r, 12, 99);
      return {
        expression: coin(r) ? `9 x ${a}` : `${a} x 9`,
        answer: 9 * a,
        steps: `10 ${X} ${a} = ${10 * a}, ${10 * a} ${M} ${a} = ${9 * a}`,
      };
    }
    const a = int(r, 3, 12);
    return {
      expression: coin(r) ? `99 x ${a}` : `${a} x 99`,
      answer: 99 * a,
      steps: `100 ${X} ${a} = ${100 * a}, ${100 * a} ${M} ${a} = ${99 * a}`,
    };
  },
  "near-100-products": (r) => {
    const m = pick(r, [96, 97, 98, 102, 103, 104]);
    const a = int(r, 3, 9);
    const gap = Math.abs(100 - m);
    const op = m < 100 ? M : "+";
    return {
      expression: coin(r) ? `${m} x ${a}` : `${a} x ${m}`,
      answer: m * a,
      steps: `100 ${X} ${a} = ${100 * a}, ${gap} ${X} ${a} = ${gap * a}, ${100 * a} ${op} ${gap * a} = ${m * a}`,
    };
  },
};
