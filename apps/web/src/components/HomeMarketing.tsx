import { AdSlot } from "../ads/AdSlot.js";
import { loadIntro } from "../content/loadIntro.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { MarkdownContent } from "./docs/MarkdownContent.js";

/** The landing home's original parent-facing text with the (single, policy-gated) ad slot beneath
 *  it. Rendered only while no child is selected: once a child is playing, home is a child screen
 *  and carries no ad. */
export function HomeAdSection() {
  const { lang } = useTranslation();
  const text = loadIntro("home", lang);
  return (
    <>
      <section className="card list-intro">
        <MarkdownContent content={text} />
      </section>
      <AdSlot kind="home" visibleText={text} />
    </>
  );
}
