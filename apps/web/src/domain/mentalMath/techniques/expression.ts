/**
 * Some generated expressions are verbal ("35% of 80", "last digit of 47 x 36"). The generators keep
 * them as plain ASCII (they are the uniqueness key), and the UI localizes them through a template
 * key + params so French never shows English words.
 */
export type ExpressionTemplateKey = "pctOf" | "fracOf" | "pctAsDecimal" | "asPct" | "lastDigit";

export interface ExpressionTemplate {
  key: ExpressionTemplateKey;
  /** Numbers, in order, to put into the `{0}`, `{1}`... slots of the localized template. */
  params: string[];
}

const NUM = String.raw`(\d+(?:\.\d+)?)`;
const PATTERNS: ReadonlyArray<readonly [ExpressionTemplateKey, RegExp]> = [
  ["pctOf", new RegExp(`^${NUM}% of ${NUM}$`)],
  ["fracOf", new RegExp(String.raw`^(\d+)/(\d+) of ${NUM}$`)],
  ["pctAsDecimal", new RegExp(`^${NUM}% as decimal$`)],
  ["asPct", new RegExp(`^${NUM} as %$`)],
  ["lastDigit", new RegExp(`^last digit of ${NUM} x ${NUM}$`)],
];

/** Template key + params for a verbal expression, or null for a purely numeric one. */
export function expressionTemplate(expression: string): ExpressionTemplate | null {
  for (const [key, pattern] of PATTERNS) {
    const m = pattern.exec(expression);
    if (m) return { key, params: m.slice(1) };
  }
  return null;
}

/** Fills `{0}`, `{1}`... of a localized template. */
export function fillTemplate(template: string, params: readonly string[]): string {
  return template.replace(/\{(\d+)\}/g, (_, i: string) => params[Number(i)] ?? "");
}

/** Expression as shown to the child: verbal ones through `translate(key)`, numeric ones. */
export function localizeExpression(expression: string, translate: (key: ExpressionTemplateKey) => string): string {
  const tpl = expressionTemplate(expression);
  if (tpl) return fillTemplate(translate(tpl.key), tpl.params);
  return expression;
}
