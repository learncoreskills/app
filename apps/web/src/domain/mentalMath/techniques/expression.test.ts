import { describe, expect, it } from "vitest";

import { GENERATORS } from "./generators.js";
import { expressionTemplate, localizeExpression } from "./expression.js";
import { mulberry32 } from "./shared.js";
import { TECHNIQUE_IDS } from "./catalogue.js";

describe("expressionTemplate", () => {
  it.each([
    ["35% of 80", "pctOf", ["35", "80"]],
    ["3/4 of 20", "fracOf", ["3", "4", "20"]],
    ["35% as decimal", "pctAsDecimal", ["35"]],
    ["0.35 as %", "asPct", ["0.35"]],
    ["last digit of 47 x 36", "lastDigit", ["47", "36"]],
  ])("%s", (expr, key, params) => {
    expect(expressionTemplate(expr)).toEqual({ key, params });
  });

  it("leaves numeric expressions alone", () => {
    expect(expressionTemplate("12 x 7")).toBeNull();
    expect(localizeExpression("12 x 7", () => "never")).toBe("12 x 7");
  });

  it("fills the localized template", () => {
    expect(localizeExpression("35% of 80", () => "{0} % de {1}")).toBe("35 % de 80");
  });

  it("no generated expression keeps English words unless it has a template", () => {
    for (const id of TECHNIQUE_IDS) {
      const r = mulberry32(11);
      for (let i = 0; i < 100; i++) {
        const e = GENERATORS[id]!(r).expression;
        if (/[a-z]{2,}/.test(e)) expect(expressionTemplate(e), `${id}: ${e}`).not.toBeNull();
      }
    }
  });
});
