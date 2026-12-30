import { creatureName, creatures, type CreatureId } from "../../domain/sea/creatures.js";
import { useOpenSeas } from "../../domain/sea/seaWorlds.js";
import { GRADE_TIER } from "../../domain/curriculum/subjectSyllabus.js";
import { useAtlases } from "../../hooks/useAtlas.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { useFriends } from "../../hooks/useFriends.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import { useQuest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainMaker } from "./CaptainMaker.js";
import { HomePicture } from "./drawings/shapes.js";
import { SeaCollection, SeaCreaturePage } from "./SeaCollection.js";
import { OwlSays, SeaFrame, type Crumb } from "./SeaFrame.js";
import { FirstCaptain, NoPlayer } from "./SeaGate.js";
import { SeasHome } from "./SeasHome.js";
import { SeaStage } from "./SeaStage.js";
import { COLLECTION_PATH, HOME_PATH, useSail } from "./seaNav.js";

export interface SeaHomePageProps {
  screen: "home" | "collection";
  /** After `/collection`: a creature's id or `captain`; absent on the collection itself. */
  card?: string | undefined;
}

type View = { key: string; kind: "other"; is: "home" | "collection" | "captain" | "lost" } | { key: string; kind: "other"; is: "creature"; id: CreatureId };

/**
 * The screens every sea shares (spec 096): the main page with all subjects (`/:lang/`, once a child is playing), the
 * collection (`/:lang/collection`), one creature (`/collection/zwip`) and the captain (`/collection/captain`).
 */
export function SeaHomePage({ screen, card }: SeaHomePageProps) {
  const { t } = useTranslation();
  const sail = useSail();
  const { children, activeChildId } = useProfiles();
  const childId = children.find((c) => c.id === activeChildId)?.id ?? null;
  // Also starts loading the open subjects, so their maps are there sooner.
  const seas = useAtlases(childId, useOpenSeas());
  const ready = seas.every((s) => s.ready);
  const loaded = seas.flatMap((s) => (s.ready && s.atlas !== null ? [s.atlas] : []));
  const { quest, change } = useQuest(childId);
  useFriends(loaded, change);
  const { currentGrade } = useChildGrade(childId);
  const tier = currentGrade === null ? "K" : GRADE_TIER[currentGrade];
  const stars = ready ? loaded.reduce((sum, atlas) => sum + atlas.stars, 0) : Object.values(quest.stars).reduce<number>((sum, n) => sum + n, 0);

  const homeCrumb: Crumb = { label: t("sea.home.short"), icon: <HomePicture />, onBack: () => sail.up("home", HOME_PATH) };
  if (childId === null) return <NoPlayer crumbs={[homeCrumb]} title={t(screen === "home" ? "sea.home.title" : "sea.collection.title")} />;
  if (quest.captain === null) return <FirstCaptain childId={childId} stars={stars} />;
  const captain = quest.captain;

  const view = ((): View => {
    if (screen === "home") return { is: "home", key: "home", kind: "other" };
    if (card === undefined) return { is: "collection", key: "collection", kind: "other" };
    if (card === "captain") return { is: "captain", key: "captain", kind: "other" };
    const found = creatures().find((c) => c.id === card);
    return found === undefined ? { is: "lost", key: "lost", kind: "other" } : { is: "creature", key: `creature:${found.id}`, kind: "other", id: found.id };
  })();

  const crumbs: Crumb[] = [homeCrumb];
  if (view.is !== "home") {
    crumbs.push({ label: t("sea.collection.title"), icon: <span aria-hidden="true">⛵</span>, onBack: () => sail.up("collection", COLLECTION_PATH) });
  }
  if (view.is === "captain") crumbs.push({ label: t("sea.captain.short") });
  if (view.is === "creature") crumbs.push({ label: quest.friends.includes(view.id) ? creatureName(view.id) : "?" });

  const render = (v: View) => {
    switch (v.is) {
      case "home":
        return <SeasHome tier={tier} quest={quest} captain={captain} seas={seas} name={children.find((c) => c.id === childId)?.alias ?? null} />;
      case "collection":
        return <SeaCollection quest={quest} captain={captain} atlases={loaded} tier={tier} />;
      case "creature":
        return <SeaCreaturePage id={v.id} quest={quest} atlases={loaded} tier={tier} change={change} />;
      case "captain":
        return (
          <CaptainMaker
            look={captain}
            onDone={(look) => {
              change((q) => ({ ...q, captain: look }));
              sail.up("collection", COLLECTION_PATH);
            }}
          />
        );
      default:
        return (
          <div className="sea-sheet">
            <OwlSays say={t("sea.collection.lost")} action={{ label: t("sea.collection.title"), onClick: () => sail.up("collection", COLLECTION_PATH) }} />
          </div>
        );
    }
  };

  return (
    <SeaFrame crumbs={crumbs} stars={stars}>
      <SeaStage screen={view}>{render}</SeaStage>
    </SeaFrame>
  );
}
