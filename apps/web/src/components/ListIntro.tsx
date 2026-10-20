import { AdSlot } from "../ads/AdSlot.js";
import { loadIntro, type IntroKind } from "../content/loadIntro.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { MarkdownContent } from "./docs/MarkdownContent.js";

/** 058-adsense-compliance: original explanatory text for a syllabus or activity-list screen, with
 *  the (single, policy-gated) ad slot beneath it. The ad appears only when the screen is a list
 *  (never inside a practice session) and the text clears the readable-word threshold. */
export function ListIntro({ kind, topic }: { kind: IntroKind; topic?: string | undefined }) {
  const { lang } = useTranslation();
  const text = loadIntro(kind, lang, topic);
  // Only the grade's main syllabus is a main page; topic and activity lists are deep screens.
  const adKind = kind === "syllabus" && topic === undefined ? "syllabusList" : "syllabusDeep";
  return (
    <>
      <section className="card list-intro">
        <MarkdownContent content={text} />
      </section>
      <AdSlot kind={adKind} visibleText={text} />
    </>
  );
}
