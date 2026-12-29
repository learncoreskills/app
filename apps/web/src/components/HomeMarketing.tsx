import { loadIntro } from "../content/loadIntro.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { MarkdownContent } from "./docs/MarkdownContent.js";

/** The landing home's original parent-facing text, shown only while no child is selected. */
export function HomeMarketing() {
  const { lang } = useTranslation();
  const text = loadIntro("home", lang);
  return (
    <section className="card list-intro">
      <MarkdownContent content={text} />
    </section>
  );
}
