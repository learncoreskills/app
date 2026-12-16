import { useState } from "react";

import { useTranslation } from "../../i18n/useTranslation.js";
import { exportPracticeSummary } from "../../io/exportPracticeSummary.js";
import { disableSignals, enableSignals, loadSignals } from "../../storage/practiceSignals.js";
import { AdultCheck } from "./AdultCheck.js";

/**
 * The parent's switch for the opt-in practice notes (spec 093 US9), off by default. Turning it on
 * takes the adult check (consent is the parent's, Quebec Law 25); turning it off deletes the notes.
 */
export function PracticeSignalsCard({ childId }: { childId: string }) {
  const { t } = useTranslation();
  const [signals, setSignals] = useState(() => loadSignals(childId));
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  function turnOn(): void {
    setFailed(!enableSignals(childId));
    setSignals(loadSignals(childId));
    setAsking(false);
  }

  function turnOff(): void {
    disableSignals(childId);
    setSignals(null);
  }

  if (asking) return <AdultCheck onPass={turnOn} headingKey="signals.heading" introKey="signals.gateIntro" />;

  return (
    <div className="card">
      <h2>{t("signals.heading")}</h2>
      <p>{t("signals.intro")}</p>
      {signals === null ? (
        <button type="button" className="btn btn-teal" onClick={() => setAsking(true)}>
          {t("signals.turnOn")}
        </button>
      ) : (
        <>
          <p role="status">{t("signals.counts", { confusing: signals.confusing.length, abandoned: signals.abandoned.length })}</p>
          <p>{t("signals.exportHelp")}</p>
          <button type="button" className="btn btn-teal" onClick={() => void exportPracticeSummary(childId)}>
            {t("signals.export")}
          </button>{" "}
          <button type="button" className="btn btn-ghost" onClick={turnOff}>
            {t("signals.turnOff")}
          </button>
        </>
      )}
      {failed && <p role="alert">{t("signals.failed")}</p>}
    </div>
  );
}
