import { useNavigate } from "react-router-dom";

import { useQuest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainMaker } from "./CaptainMaker.js";
import { OwlSays, SeaFrame, type Crumb } from "./SeaFrame.js";

/** Before any screen of the game: nobody is playing yet. */
export function NoPlayer({ crumbs, title }: { crumbs: Crumb[]; title: string }) {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  return (
    <SeaFrame crumbs={crumbs} stars={0}>
      <div className="sea-sheet">
        <h1>{title}</h1>
        <OwlSays say={t("sea.noChild")} action={{ label: t("sea.chooseChild"), onClick: () => navigate(`/${lang}/#switch-kid`) }} />
      </div>
    </SeaFrame>
  );
}

/** Before any screen of the game: the child makes a captain and picks a first friend. The page itself follows. */
export function FirstCaptain({ childId, stars }: { childId: string; stars: number }) {
  const { t } = useTranslation();
  const { quest, change } = useQuest(childId);
  return (
    <SeaFrame crumbs={[{ label: t("sea.captain.short") }]} stars={stars}>
      <CaptainMaker
        look={quest.captain}
        needsStarter={quest.friends.length === 0}
        onDone={(captain, starter) => change((q) => ({ ...q, captain, ...(starter === null ? {} : { friends: [starter], crew: [starter] }) }))}
      />
    </SeaFrame>
  );
}
