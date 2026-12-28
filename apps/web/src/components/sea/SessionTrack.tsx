import type { Captain } from "../../domain/sea/captain.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { Boat } from "./drawings/Captain.js";

/** The one progress indicator of a game: the boat moves one buoy on after every answer, right or wrong. */
export function SessionTrack({ index, answered, total, captain }: { index: number; answered: boolean; total: number; captain?: Captain | undefined }) {
  const { t } = useTranslation();
  const done = index + (answered ? 1 : 0);
  const share = total <= 0 ? 0 : (done / total) * 100;
  return (
    <div className="sea-track">
      <p className="sea-track-count">{t("practiceSession.progressLabel", { current: index + 1, total })}</p>
      <div className="sea-track-line" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < done ? "is-done" : undefined} />
        ))}
        <span className="sea-track-boat" style={{ transform: `translateX(${share}%)` }}>
          {captain === undefined ? <b /> : <Boat look={captain} />}
        </span>
      </div>
    </div>
  );
}
