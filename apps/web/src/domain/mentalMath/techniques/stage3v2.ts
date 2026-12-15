import { X, coin, int, type GeneratedQuestion, type Rand, type TechniqueGenerator } from "./shared.js";

function times(r: Rand, m: number, a: number, answer: number, steps: string): GeneratedQuestion {
  return { expression: coin(r) ? `${m} x ${a}` : `${a} x ${m}`, answer, steps };
}

/** Stage 3 additions (spec 091): multiplication shortcuts (sheet 2-4). */
export const stage3v2: Record<string, TechniqueGenerator> = {
  "times-0-1": (r) => {
    const a = int(r, 2, 999);
    return coin(r)
      ? times(r, 0, a, 0, `${a} ${X} 0 = 0`)
      : times(r, 1, a, a, `${a} ${X} 1 = ${a}`);
  },
  "times-20": (r) => {
    const a = int(r, 12, 99);
    return times(r, 20, a, 20 * a, `${a} ${X} 2 = ${2 * a}, ${2 * a} ${X} 10 = ${20 * a}`);
  },
  "times-8-double": (r) => {
    const a = int(r, 12, 49);
    return times(
      r,
      8,
      a,
      8 * a,
      `${a} ${X} 2 = ${2 * a}, ${2 * a} ${X} 2 = ${4 * a}, ${4 * a} ${X} 2 = ${8 * a}`,
    );
  },
  "times-50": (r) => {
    const a = int(r, 4, 60);
    return times(r, 50, a, 50 * a, `${a} ${X} 100 = ${100 * a}, ${100 * a} / 2 = ${50 * a}`);
  },
  "times-75": (r) => {
    const a = int(r, 2, 24);
    return times(
      r,
      75,
      a,
      75 * a,
      `${a} ${X} 100 = ${100 * a}, ${100 * a} / 4 = ${25 * a}, ${25 * a} ${X} 3 = ${75 * a}`,
    );
  },
};

