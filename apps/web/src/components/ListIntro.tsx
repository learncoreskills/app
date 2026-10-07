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
  return (
    <>
      <section className="card list-intro">
        <MarkdownContent content={text} />
      </section>
      <AdSlot kind="syllabusList" visibleText={text} />
    </>
  );
}
