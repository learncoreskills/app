import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { tierFromSegment } from "../../domain/atlas/atlasContinents.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { GRADE_TIER, activityUrlSlug } from "../../domain/curriculum/subjectSyllabus.js";
import { MOVED_SEA_SCREENS } from "../../domain/sea/seaRoutes.js";
import { stopsAt } from "../../domain/sea/questLogic.js";
import { groupOfKey, seaWorld, worldBySlug, type OpenSea } from "../../domain/sea/seaWorlds.js";
import { useAtlas } from "../../hooks/useAtlas.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { useGrowth } from "../../hooks/useGrowth.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import { useQuest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { AtlasCountry } from "../../report/atlasModel.js";
import { Landmark } from "./drawings/Landmark.js";
import { HomePicture, MapPicture } from "./drawings/shapes.js";
import { OwlSays, SeaFrame, type Crumb } from "./SeaFrame.js";
import { SeaGame } from "./SeaGame.js";
import { FirstCaptain, NoPlayer } from "./SeaGate.js";
import { SeaIsland } from "./SeaIsland.js";
import { SeaMap } from "./SeaMap.js";
import { SeaReview } from "./SeaReview.js";
import { SeaStage, type SeaScreen } from "./SeaStage.js";
import { CAPTAIN_PATH, COLLECTION_PATH, HOME_PATH, REVIEW_SEGMENT, islandPath, mapPlace, useSail, type Place } from "./seaNav.js";

export interface SeaPageProps {
  sea: OpenSea;
  /** First path segment after the sea's own: an island's slug; absent on the map. */
  world?: string | undefined;
  /** Second segment: a grade (`"g1"`, `"k"`). */
  grade?: string | undefined;
  /** Third segment: an activity's slug, or `review` on a key island. */
  activity?: string | undefined;
}

type View = SeaScreen &
  (
    | { is: "map" | "lost" }
    | { is: "island"; world: string; tier: SkillsFrameworkTier }
    | { is: "game"; world: string; tier: SkillsFrameworkTier; at: AtlasCountry }
    | { is: "review"; world: string; tier: SkillsFrameworkTier }
  );

/**
 * The child side of a subject, mathematics for one: `/:lang/mathematics` (the map), `/mathematics/fractions[/g2]` (an island, at the
 * child's grade unless the address names one), `/mathematics/fractions/g2/<activity>` (a game), plus the challenge.
 * The crew and the captain moved to the collection (096). The frame is there at once; only the middle waits for data.
 */
export function SeaPage({ sea, world: worldParam, grade: gradeParam, activity: activityParam }: SeaPageProps) {
  const { t, lang } = useTranslation();
  const { state } = useLocation();
  const sail = useSail();
  const { children, activeChildId } = useProfiles();
  const child = children.find((c) => c.id === activeChildId);
  const childId = child?.id ?? null;
  const { atlas, ready } = useAtlas(childId, sea);
  const { currentGrade } = useChildGrade(childId);
  const { quest, change } = useQuest(childId);
  useGrowth(ready && atlas !== null ? [atlas] : [], change);
  // Without a birth year the quest starts at the easiest grade; every other grade is one tap away on an island.
  const questTier: SkillsFrameworkTier = currentGrade === null ? "K" : GRADE_TIER[currentGrade];

  const style = worldBySlug(sea, worldParam);
  const worldId = style?.id;
  useEffect(() => {
    if (worldId !== undefined && childId !== null) change((q) => (q.boat === worldId ? q : { ...q, boat: worldId }));
  }, [worldId, childId]);

  if (worldParam !== undefined && MOVED_SEA_SCREENS.has(worldParam)) {
    return <Navigate replace to={sail.to(worldParam === "captain" ? CAPTAIN_PATH : COLLECTION_PATH)} state={state} />;
  }
  const homeCrumb: Crumb = { label: t("sea.home.short"), icon: <HomePicture />, onBack: () => sail.up("home", HOME_PATH) };
  const mapCrumb: Crumb = { label: t("sea.map.short"), icon: <MapPicture />, onBack: () => sail.up(mapPlace(sea), sea.path) };

  if (childId === null) return <NoPlayer crumbs={[homeCrumb, mapCrumb]} title={sea.name[lang]} />;
  if (quest.captain === null || quest.friends.length === 0) return <FirstCaptain childId={childId} stars={atlas?.stars ?? 0} />;
  const captain = quest.captain;

  const places = (worldParam ?? "") === "" || style !== undefined;
  if (places && (atlas === null || !ready || atlas.worlds.length === 0)) {
    return (
      <SeaFrame crumbs={[homeCrumb, mapCrumb]} world={worldId} stars={atlas?.stars ?? 0}>
        <div className="sea-sheet" aria-busy="true">
          <p>{t("sea.loading")}</p>
        </div>
      </SeaFrame>
    );
  }
  if (style !== undefined && worldParam !== style.slug) {
    // A topic-id address (`/mathematics/fr`) moves to the readable one (`/mathematics/fractions`).
    const rest = [gradeParam, activityParam].filter((s): s is string => s !== undefined).map((s) => `/${s}`).join("");
    return <Navigate replace to={`/${lang}${islandPath(style.id)}${rest}`} />;
  }

  const view = ((): View => {
    if (worldParam === undefined) return { is: "map", key: "map", kind: "map" };
    if (style === undefined) return { is: "lost", key: "lost", kind: "other" };
    const world = style.id;
    const order = sea.worlds.findIndex((w) => w.id === world);
    const named = tierFromSegment(gradeParam);
    if (gradeParam !== undefined && named === undefined) return { is: "lost", key: "lost", kind: "other" };
    const tier = named ?? questTier;
    if (activityParam === undefined) return { is: "island", key: `island:${world}`, kind: "island", world, tier, order };
    const inGame = { kind: "game" as const, world, tier, order };
    if (activityParam === REVIEW_SEGMENT && groupOfKey(world) !== undefined) return { ...inGame, is: "review", key: `review:${world}:${tier}`, stop: "review" };
    const at = stopsAt(atlas!, world, tier).findIndex((s) => activityUrlSlug(s.key) === activityParam || s.key === activityParam);
    const stop = stopsAt(atlas!, world, tier)[at];
    if (stop === undefined) return { is: "lost", key: "lost", kind: "other" };
    return { ...inGame, is: "game", key: `game:${world}:${tier}:${stop.key}`, stop: stop.key, at: stop, order: order + at / 1000 };
  })();

  const crumbs: Crumb[] = [homeCrumb, mapCrumb];
  if (view.is === "island" || view.is === "game" || view.is === "review") {
    const { world, tier } = view;
    const place: Place = `island:${world}`;
    crumbs.push({ label: seaWorld(world)!.name[lang], icon: <Landmark world={world} />, onBack: () => sail.up(place, islandPath(world, tier)) });
    if (view.is === "game") crumbs.push({ label: view.at.activityLabel });
    if (view.is === "review") crumbs.push({ label: t("sea.review.title") });
  }

  const render = (v: View) => {
    switch (v.is) {
      case "map":
        return <SeaMap atlas={atlas!} quest={quest} captain={captain} tier={questTier} />;
      case "island":
        return <SeaIsland atlas={atlas!} quest={quest} captain={captain} world={v.world} tier={v.tier} questTier={questTier} />;
      case "game":
        return (
          <SeaGame
            atlas={atlas!}
            quest={quest}
            captain={captain}
            childId={childId}
            change={change}
            world={v.world}
            tier={v.tier}
            questTier={questTier}
            // The live stop: its stars change when the round is recorded.
            stop={stopsAt(atlas!, v.world, v.tier).find((s) => s.key === v.at.key) ?? v.at}
          />
        );
      case "review":
        return <SeaReview atlas={atlas!} quest={quest} captain={captain} childId={childId} group={groupOfKey(v.world)!} tier={v.tier} />;
      default:
        return (
          <div className="sea-sheet">
            <OwlSays say={t("sea.lost")} action={{ label: t("sea.backToMap"), onClick: () => sail.up(mapPlace(sea), sea.path) }} />
          </div>
        );
    }
  };

  const inPlay = view.is === "game" || view.is === "review";
  const here: Place = view.is === "island" ? `island:${view.world}` : mapPlace(sea);
  const collectionDoor = { captain, onOpen: () => sail.deeper(COLLECTION_PATH, here) };
  return (
    <SeaFrame crumbs={crumbs} world={worldId} stars={atlas?.stars ?? 0} crew={inPlay ? undefined : collectionDoor}>
      <SeaStage screen={view}>{render}</SeaStage>
    </SeaFrame>
  );
}

