/**
 * Custom ESLint rule: flags a `strings.ts` `StringKey` entry whose `fr` value is an empty string
 * for a plain key, or whose `en`/`fr` string values are byte-for-byte identical for the same key
 * (a placeholder/forgotten translation left as a copy of the English text) —
 * contracts/missing-translation-lint.contract.md behavioral rules 2-3.
 *
 * Scope: only inspects `apps/web/src/i18n/strings.ts` (wired via `files` in eslint.config.js).
 * Does NOT evaluate function-valued (parameterized-key) entries at all — a function's AST node is
 * simply skipped, per rule 3; a parameterized key's translation quality is a human-review/SC-004
 * concern, not this rule's.
 * Does NOT flag a wholly-missing key — that is a `tsc` compile error by construction (rule 4).
 * Reports as an error (this rule is always registered with severity "error" in eslint.config.js;
 * the rule itself has no `warn` path — rule 5).
 *
 * Exemption: a fixed set of keys (BRAND_NAME_KEYS below) are proper nouns that are intentionally
 * identical across locales (e.g. the product brand name is not translated into French). These are
 * still checked for the empty-string case, just not for the identical-to-English case.
 */

/** StringKeys whose EN/FR values are allowed to be byte-for-byte identical because the value is a
 *  proper noun (brand name) that is not translated, rather than a forgotten translation. */
const BRAND_NAME_KEYS = new Set([
  "appNav.brandName",
  // 088: fictive atlas names (world, land, country) are one or two words and the same in both languages.
  "atlas.galaxies",
  // 073: the printable sheet's title is the brand name (LearnCoreSkills.com), same in both languages.
  "mentalMath.heading",
  "mentalMath.site",
  // 051: true English/French cognates (same spelling in both languages), not forgotten translations.
  "art.shape.rect",
  "art.shape.triangle",
  "art.solid.cube",
  "art.char.robot",
  // 071: cognates in new K activities.
  "tiltedShapes.bin.rect",
  "teen-train.zone.train",
  // 071 G1-NS: cognate (six is six in French).
  "word-number-snap.word.6",
  // 079 F2: number word cognate (six is six in French).
  "numberWord.6",
  // 071 shape/time activities: cognates (triangle, rectangle, cube, total, minutes).
  "tilted-shape-sort.triangle",
  "tilted-shape-sort.rect",
  "mystery-solid-bag.cube",
  "purse-total-puzzle.slotTotal",
  "seconds-minutes-hours-sort.zoneMinutes",
  "how-long-does-it-take.unitMinutes",
  "cube-bar-story.zonePile",
  // 071 G6: cognates and symbols in new activities.
  "scatter-builder.x",
  "scatter-builder.y",
  "correlation-sort.p-p1",
  "correlation-sort.p-p2",
  "correlation-sort.p-p3",
  "correlation-sort.p-p4",
  "correlation-sort.p-p5",
  "correlation-sort.p-p6",
  "correlation-sort.p-n1",
  "correlation-sort.p-n2",
  "correlation-sort.p-n3",
  "correlation-sort.p-n4",
  "correlation-sort.p-n5",
  "correlation-sort.p-n6",
  "correlation-sort.p-z1",
  "correlation-sort.p-z2",
  "correlation-sort.p-z3",
  "correlation-sort.p-z4",
  "correlation-sort.p-z5",
  "correlation-sort.p-z6",
  "correlation-sort.p-o1",
  "correlation-sort.p-o2",
  "correlation-sort.p-o3",
  "correlation-sort.p-o4",
  "correlation-sort.positive",
  "story-to-scatter.positive",
  "stick-triangle-lab.base",
  "prism-or-not-sort.rect",
  "prism-or-not-sort.tri",
  "check-your-x.yes",
  "five-faces-of-a-fraction.f1_2",
  "five-faces-of-a-fraction.f1_3",
  "five-faces-of-a-fraction.f2_3",
  "five-faces-of-a-fraction.f1_4",
  "five-faces-of-a-fraction.f3_4",
  "five-faces-of-a-fraction.f1_6",
  "five-faces-of-a-fraction.f5_6",
  "five-faces-of-a-fraction.f3_8",
  "five-faces-of-a-fraction.f5_8",
  "five-faces-of-a-fraction.f3_5",
  "five-faces-of-a-fraction.f2_5",
  "five-faces-of-a-fraction.f7_8",
  "which-first-sort.plus",
  // 071 G5: cognates and symbols (units, fractions, shape names) in new activities.
  "place-value-billion-reader.millions",
  "which-average-best.mode",
  "shape-family-tree-builder.rect",
  "circle-label-and-measure.centre",
  "net-fold-tester.cube",
  "which-unit-matchmaker.mm",
  "which-unit-matchmaker.cm",
  "which-unit-matchmaker.m",
  "which-unit-matchmaker.km",
  "which-unit-matchmaker.g",
  "which-unit-matchmaker.kg",
  "which-unit-matchmaker.t",
  "base-and-height-hunt.base",
  "fraction-wall-find-the-match.half",
  "fraction-wall-find-the-match.third",
  "fraction-wall-find-the-match.twoThirds",
  "fraction-wall-find-the-match.threeQuarters",
  "fraction-wall-find-the-match.quarter",
  "fraction-wall-find-the-match.twoFifths",
  "fraction-wall-find-the-match.fiveSixths",
  // 058: cognates in the site footer / blog section headings.
  "site.footer.contact",
  "site.footer.facebook",
  "blog.section.articles",
]);

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Flag an empty or English-identical French translation for a plain StringKey in strings.ts",
    },
    schema: [],
    messages: {
      emptyFrench: 'The French translation for "{{key}}" is empty.',
      identicalToEnglish:
        'The French translation for "{{key}}" is identical to the English text — it looks untranslated.',
    },
  },

  create(context) {
    /** Finds the `strings` object literal's `en`/`fr` ObjectExpression properties, if present. */
    function findLanguageObjects(node) {
      let enObject = null;
      let frObject = null;
      for (const property of node.properties) {
        if (property.type !== "Property") continue;
        const key = property.key;
        const name = key.type === "Identifier" ? key.name : key.type === "Literal" ? key.value : null;
        if (name === "en" && property.value.type === "ObjectExpression") {
          enObject = property.value;
        }
        if (name === "fr" && property.value.type === "ObjectExpression") {
          frObject = property.value;
        }
      }
      return { enObject, frObject };
    }

    /** Maps each plain-string-valued key to its Property node and literal value; skips
     *  function-valued (parameterized) entries entirely (contract rule 3). */
    function collectPlainStringEntries(objectExpression) {
      const entries = new Map();
      for (const property of objectExpression.properties) {
        if (property.type !== "Property") continue;
        const key = property.key;
        const name =
          key.type === "Identifier" ? key.name : key.type === "Literal" ? String(key.value) : null;
        if (name === null) continue;

        const value = property.value;
        if (value.type === "Literal" && typeof value.value === "string") {
          entries.set(name, { property, text: value.value });
        } else if (
          value.type === "TemplateLiteral" &&
          value.expressions.length === 0 &&
          value.quasis.length === 1
        ) {
          // A plain template literal with no interpolation (e.g. `` `Home` ``) is still a plain
          // string for this rule's purposes.
          entries.set(name, { property, text: value.quasis[0].value.cooked ?? "" });
        }
        // Function-valued (parameterized key) entries: not collected, not evaluated (rule 3).
      }
      return entries;
    }

    return {
      // `strings` is declared as `export const strings: {...} = { en: {...}, fr: {...} };` — find
      // the top-level VariableDeclarator named "strings" whose init is an ObjectExpression.
      VariableDeclarator(node) {
        if (node.id.type !== "Identifier" || node.id.name !== "strings") return;
        if (node.init === null || node.init.type !== "ObjectExpression") return;

        const { enObject, frObject } = findLanguageObjects(node.init);
        if (enObject === null || frObject === null) return;

        const englishEntries = collectPlainStringEntries(enObject);
        const frenchEntries = collectPlainStringEntries(frObject);

        for (const [key, englishEntry] of englishEntries) {
          const frenchEntry = frenchEntries.get(key);
          if (frenchEntry === undefined) continue; // Wholly-missing key: tsc's job, not this rule's.

          if (frenchEntry.text === "") {
            context.report({
              node: frenchEntry.property,
              messageId: "emptyFrench",
              data: { key },
            });
            continue;
          }

          if (frenchEntry.text === englishEntry.text && !BRAND_NAME_KEYS.has(key)) {
            context.report({
              node: frenchEntry.property,
              messageId: "identicalToEnglish",
              data: { key },
            });
          }
        }
      },
    };
  },
};
