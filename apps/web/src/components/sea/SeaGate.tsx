import { useQuest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainMaker } from "./CaptainMaker.js";
import { SeaFrame } from "./SeaFrame.js";

/** Before any screen of the game: the child makes a captain. The page itself follows. */
export function FirstCaptain({ childId, stars }: { childId: string; stars: number }) {
  const { t } = useTranslation();
  const { quest, change } = useQuest(childId);
  return (
    <SeaFrame crumbs={[{ label: t("sea.captain.short") }]} stars={stars}>
      <CaptainMaker
        look={quest.captain}
        onDone={(captain) => change((q) => ({ ...q, captain }))}
      />
    </SeaFrame>
  );
}
