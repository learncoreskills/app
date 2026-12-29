import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import noMissingFrenchTranslation from "./no-missing-french-translation.js";

// contracts/missing-translation-lint.contract.md behavioral rule 6 / Constitution Principle VI:
// unit-tested with ESLint's RuleTester, covering a valid case, an empty-fr invalid case, and an
// fr-identical-to-en invalid case.
const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
  },
});

describe("no-missing-french-translation", () => {
  it("runs the RuleTester valid/invalid cases", () => {
    ruleTester.run("no-missing-french-translation", noMissingFrenchTranslation, {
      valid: [
        {
          code: `
            export const strings = {
              en: { "nav.home": "Home" },
              fr: { "nav.home": "Accueil" },
            };
          `,
        },
        {
          // Function-valued (parameterized) entries are never evaluated by this rule (rule 3),
          // even when both language bodies happen to look textually similar.
          code: `
            export const strings = {
              en: { "practiceSession.progressLabel": ({ current, total }) => \`Question \${current} of \${total}\` },
              fr: { "practiceSession.progressLabel": ({ current, total }) => \`Question \${current} of \${total}\` },
            };
          `,
        },
        {
          // A wholly-missing key (present in en, absent from fr) is a tsc concern, not this
          // rule's (rule 4) — must not be flagged.
          code: `
            export const strings = {
              en: { "nav.home": "Home", "nav.blog": "Blog" },
              fr: { "nav.home": "Accueil" },
            };
          `,
        },
        {
          // "appNav.brandName" is an allowlisted proper noun: identical EN/FR is intentional, not
          // a forgotten translation.
          code: `
            export const strings = {
              en: { "appNav.brandName": "Learn Core Skills" },
              fr: { "appNav.brandName": "Learn Core Skills" },
            };
          `,
        },
      ],
      invalid: [
        {
          code: `
            export const strings = {
              en: { "nav.home": "Home" },
              fr: { "nav.home": "" },
            };
          `,
          errors: [{ messageId: "emptyFrench" }],
        },
        {
          code: `
            export const strings = {
              en: { "nav.home": "Home" },
              fr: { "nav.home": "Home" },
            };
          `,
          errors: [{ messageId: "identicalToEnglish" }],
        },
        {
          code: `
            export const strings = {
              en: { "nav.home": "Home", "nav.blog": "Blog" },
              fr: { "nav.home": "Accueil", "nav.blog": "Blog" },
            };
          `,
          errors: [{ messageId: "identicalToEnglish" }],
        },
        {
          // The brand-name allowlist only exempts the identical-to-English check; an empty
          // French value for the same key is still flagged.
          code: `
            export const strings = {
              en: { "appNav.brandName": "Learn Core Skills" },
              fr: { "appNav.brandName": "" },
            };
          `,
          errors: [{ messageId: "emptyFrench" }],
        },
      ],
    });
  });
});
