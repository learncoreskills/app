import { useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { atlasWorld, atlasWorldBySlug } from "../../domain/atlas/atlasContent.js";
import { tierFromSegment } from "../../domain/atlas/atlasContinents.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { GRADE_TIER, activityUrlSlug } from "../../domain/curriculum/subjectSyllabus.js";
import { SEA_SCREENS } from "../../domain/sea/seaRoutes.js";
import { stopsAt } from "../../domain/sea/questLogic.js";
import { SEA_WORLDS, groupOfKey, seaWorld } from "../../domain/sea/seaWorlds.js";
import { useAtlas } from "../../hooks/useAtlas.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import { useQuest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { AtlasCountry } from "../../report/atlasModel.js";
import { CaptainMaker } from "./CaptainMaker.js";
import { Landmark } from "./drawings/Landmark.js";
import { MapPicture } from "./drawings/shapes.js";
import { OwlSays, SeaFrame, type Crumb } from "./SeaFrame.js";
import { SeaCrew } from "./SeaCrew.js";
import { SeaGame } from "./SeaGame.js";
import { SeaIsland } from "./SeaIsland.js";
import { SeaMap } from "./SeaMap.js";
import { SeaReview } from "./SeaReview.js";
import { SeaStage, type SeaScreen } from "./SeaStage.js";
import { CREW_PATH, MAP_PATH, REVIEW_SEGMENT, islandPath, useSail, type Place } from "./seaNav.js";

export interface SeaPageProps {
  /** First path segment after `/mathematics`: an island's slug, `crew` or `captain`; absent on the map. */
  world?: string | undefined;
  /** Second segment: a grade (`"g1"`, `"k"`). */
  grade?: string | undefined;
  /** Third segment: an activity's slug, or `review` on a key island. */
  activity?: string | undefined;
}

type View = SeaScreen &
  (
    | { is: "map" | "crew" | "captain" | "lost" }
    | { is: "island"; world: string; tier: SkillsFrameworkTier }
    | { is: "game"; world: string; tier: SkillsFrameworkTier; at: AtlasCountry }
    | { is: "review"; world: string; tier: SkillsFrameworkTier }
  );

/**
 * The child side of Mathematics: `/:lang/mathematics` (the map), `/mathematics/fractions[/g2]` (an island, at the
 * child's grade unless the address names one), `/mathematics/fractions/g2/<activity>` (a game), plus the challenge,
 * the crew and the captain. The frame is there at once; only the middle waits for data.
 */
export function SeaPage({ world: worldParam, grade: gradeParam, activity: activityParam }: SeaPageProps) {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const sail = useSail();
  const { children, activeChildId } = useProfiles();
  const child = children.find((c) => c.id === activeChildId);
  const childId = child?.id ?? null;
  const { atlas, ready } = useAtlas(childId);
  const { currentGrade } = useChildGrade(childId);
  const { quest, change } = useQuest(childId);
  // Without a birth year the quest starts at the easiest grade; every other grade is one tap away on an island.
  const questTier: SkillsFrameworkTier = currentGrade === null ? "K" : GRADE_TIER[currentGrade];

  const style = SEA_SCREENS.has(worldParam ?? "") ? undefined : atlasWorldBySlug(worldParam);
  const worldId = style?.id;
  useEffect(() => {
    if (worldId !== undefined && childId !== null) change((q) => (q.boat === worldId ? q : { ...q, boat: worldId }));
  }, [worldId, childId]);

  const mapCrumb: Crumb = { label: t("sea.map.short"), icon: <MapPicture />, onBack: () => sail.up("map", MAP_PATH) };

  if (childId === null) {
    return (
      <SeaFrame crumbs={[mapCrumb]} stars={0}>
        <div className="sea-sheet">
          <h1>{t("sea.map.title")}</h1>
          <OwlSays say={t("sea.noChild")} action={{ label: t("sea.chooseChild"), onClick: () => navigate(`/${lang}/#switch-kid`) }} />
        </div>
      </SeaFrame>
    );
  }
  if (quest.captain === null || quest.friends.length === 0) {
    return (
      <SeaFrame crumbs={[{ label: t("sea.captain.short") }]} stars={atlas?.stars ?? 0}>
        <CaptainMaker
          look={quest.captain}
          needsStarter={quest.friends.length === 0}
          onDone={(captain, starter) => change((q) => ({ ...q, captain, ...(starter === null ? {} : { friends: [starter], crew: [starter] }) }))}
        />
      </SeaFrame>
    );
  }
  const captain = quest.captain;
  const crewDoor = { captain, onOpen: () => sail.deeper(CREW_PATH, "map") };

  const places = (worldParam ?? "") === "" || style !== undefined;
  if (places && (atlas === null || !ready || atlas.worlds.length === 0)) {
    return (
      <SeaFrame crumbs={[mapCrumb]} world={worldId} stars={atlas?.stars ?? 0}>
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
    if (worldParam === "crew" || worldParam === "captain") return { is: worldParam, key: worldParam, kind: "other" };
    if (style === undefined || seaWorld(style.id) === undefined) return { is: "lost", key: "lost", kind: "other" };
    const world = style.id;
    const order = SEA_WORLDS.findIndex((w) => w.id === world);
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

  const crumbs: Crumb[] = [mapCrumb];
  if (view.is === "crew") crumbs.push({ label: t("sea.crew.title") });
  if (view.is === "captain") {
    crumbs.push({ label: t("sea.crew.title"), icon: <span aria-hidden="true">⛵</span>, onBack: () => sail.up("crew", CREW_PATH) });
    crumbs.push({ label: t("sea.captain.short") });
  }
  if (view.is === "island" || view.is === "game" || view.is === "review") {
    const { world, tier } = view;
    const place: Place = `island:${world}`;
    crumbs.push({ label: atlasWorld(world)!.name[lang], icon: <Landmark world={world} />, onBack: () => sail.up(place, islandPath(world, tier)) });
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
            world={v.world}
            tier={v.tier}
            questTier={questTier}
            // The live stop: its stars change when the round is recorded.
            stop={stopsAt(atlas!, v.world, v.tier).find((s) => s.key === v.at.key) ?? v.at}
          />
        );
      case "review":
        return <SeaReview atlas={atlas!} quest={quest} captain={captain} childId={childId} group={groupOfKey(v.world)!} tier={v.tier} />;
      case "crew":
        return <SeaCrew childId={childId} captain={captain} />;
      case "captain":
        return (
          <CaptainMaker
            look={captain}
            needsStarter={false}
            onDone={(look) => {
              change((q) => ({ ...q, captain: look }));
              sail.up("crew", CREW_PATH);
            }}
          />
        );
      default:
        return (
          <div className="sea-sheet">
            <OwlSays say={t("sea.lost")} action={{ label: t("sea.backToMap"), onClick: () => sail.up("map", MAP_PATH) }} />
          </div>
        );
    }
  };

  const inPlay = view.is === "game" || view.is === "review";
  return (
    <SeaFrame crumbs={crumbs} world={worldId} stars={atlas?.stars ?? 0} crew={inPlay || view.is === "crew" || view.is === "captain" ? undefined : crewDoor}>
      <SeaStage screen={view}>{render}</SeaStage>
    </SeaFrame>
  );
}

