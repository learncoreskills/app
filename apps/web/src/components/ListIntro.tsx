import { loadIntro, type IntroKind } from "../content/loadIntro.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { MarkdownContent } from "./docs/MarkdownContent.js";

/** Original explanatory text for a syllabus or activity-list screen. */
export function ListIntro({ kind, topic }: { kind: IntroKind; topic?: string | undefined }) {
  const { lang } = useTranslation();
  const text = loadIntro(kind, lang, topic);
  return (
    <section className="card list-intro">
      <MarkdownContent content={text} />
    </section>
  );
}
