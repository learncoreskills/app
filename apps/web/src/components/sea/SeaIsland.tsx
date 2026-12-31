import { Fragment, useEffect, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { ATLAS_TIERS, GRADE_NAME, tierFromSegment } from "../../domain/atlas/atlasContinents.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { Captain } from "../../domain/sea/captain.js";
import { creatureName, friendOfWorld } from "../../domain/sea/creatures.js";
import { huntStop, keepsakes, starCount } from "../../domain/sea/friendQuest.js";
import { nextStep, stopsAt, stuckGames } from "../../domain/sea/questLogic.js";
import { neighbour, seaWorld } from "../../domain/sea/seaWorlds.js";
import { currentTopic, openStops, topicsOf } from "../../domain/sea/topicPath.js";
import { prepareActivities } from "../../domain/session/exerciseRegistry.js";
import type { Quest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas, AtlasCountry } from "../../report/atlasModel.js";
import { Boat } from "./drawings/Captain.js";
import { Landmark } from "./drawings/Landmark.js";
import { Star } from "./drawings/shapes.js";
import { FriendPanel } from "./FriendPanel.js";
import { OwlSays } from "./SeaFrame.js";
import { islandPath, useSail, worldVars, type Place } from "./seaNav.js";
import { Bridge, Cloud, Gate, RIVER, Treasure, SHORE, Scenery, Terrain, ZONE_KINDS, type ZoneKind } from "./zones.js";

const STOP_HEIGHT = 158;
const TITLE_HEIGHT = 138;
const GATE_HEIGHT = 92;
const TREASURE_HEIGHT = 160;
/** Where the path swings to, in percent of its width. */
const SWING = [50, 27, 50, 73];

interface Spot {
  stop: AtlasCountry;
  x: number;
  top: number;
  open: boolean;
  fresh: boolean;
}

/** One topic of the path: a place of its own, with its games. */
interface Zone {
  title: string;
  kind: ZoneKind;
  open: boolean;
  spots: Spot[];
  height: number;
}

/** Lays the stops out in teaching order, one place per skill. What is not open yet is in the clouds. */
function layOut(stops: readonly AtlasCountry[], world: string): Zone[] {
  const topics = topicsOf(stops);
  const current = currentTopic(topics);
  const open = new Set(openStops(stops).map((s) => s.key));
  // Each island starts its voyage somewhere else.
  const first = [...world].reduce((n, c) => n + c.charCodeAt(0), 0);
  let i = 0;
  return topics.map((topic, index) => {
    // A topic that just opened comes out of the clouds.
    const fresh = index === current && index > 0 && topic.stops.every((s) => s.stars === 0);
    const spots = topic.stops.map((stop, n) => ({ stop, x: SWING[i++ % SWING.length]!, top: TITLE_HEIGHT + n * STOP_HEIGHT, open: open.has(stop.key), fresh }));
    return {
      title: topic.title,
      kind: ZONE_KINDS[(first + index) % ZONE_KINDS.length]!,
      open: topic.stops.some((s) => open.has(s.key)),
      spots,
      height: TITLE_HEIGHT + spots.length * STOP_HEIGHT + (index === topics.length - 1 ? TREASURE_HEIGHT : GATE_HEIGHT),
    };
  });
}

/** The sandy path of one place, from the bridge it is reached by to the bridge it leaves by. y is in pixels. */
function pathThrough({ spots, height }: Zone): string {
  let last = { x: 50, y: 0 };
  let d = "M50 0";
  for (const { x, y } of [...spots.map((s) => ({ x: s.x, y: s.top + 42 })), { x: 50, y: height }]) {
    d += `C${last.x} ${(last.y + y) / 2} ${x} ${(last.y + y) / 2} ${x} ${y}`;
    last = { x, y };
  }
  return d;
}

export function StopStars({ stars }: { stars: number }) {
  const { t } = useTranslation();
  return (
    <span className="sea-stop-stars" role="img" aria-label={t("sea.stop.starsLabel", { stars })}>
      {[1, 2, 3].map((n) => (
        <Star key={n} on={n <= stars} />
      ))}
    </span>
  );
}

export interface SeaIslandProps {
  atlas: Atlas;
  quest: Quest;
  captain: Captain;
  world: string;
  /** The grade shown. */
  tier: SkillsFrameworkTier;
  /** The child's own grade: the quest counts there. */
  questTier: SkillsFrameworkTier;
}

/** One island: its friend and how close it is, then one path of games in teaching order. */
export function SeaIsland({ atlas, quest, captain, world, tier, questTier }: SeaIslandProps) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const scroller = useRef<HTMLDivElement>(null);
  const here: Place = `island:${world}`;
  const name = (id: string) => seaWorld(id)!.name[lang];

  const stops = stopsAt(atlas, world, tier);
  const open = openStops(stops);
  const hunting = stops.length > 0 && stops.every((s) => s.stars > 0);
  const current = open.find((s) => s.stars === 0) ?? huntStop(stops, stuckGames(quest.tries, tier)) ?? stops[0];
  const zones = layOut(stops, world);
  const progress = atlas.worlds.find((w) => w.id === world);
  const friend = friendOfWorld(world);

  useLayoutEffect(() => {
    const el = scroller.current;
    const stop = el?.querySelector<HTMLElement>("[data-state=current]");
    if (!el || !stop) return;
    const top = stop.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
    // The first stops are visible together with the islander: only scroll when the boat is further down.
    const inFirstView = top + STOP_HEIGHT * 0.8 <= el.clientHeight;
    el.scrollTop = inFirstView ? 0 : top - el.clientHeight / 2 + STOP_HEIGHT / 2;
  }, [world, tier]);

  // The open games are on their way while the child chooses one; the game itself deals with a failure.
  useEffect(() => void prepareActivities(openStops(stopsAt(atlas, world, tier)).map((s) => s.key)), [world, tier]);

  const play = (stop: AtlasCountry) => sail.deeper(stop.path, here);
  const sailOn = () => {
    const next = nextStep(atlas, quest, questTier);
    const to = next?.world ?? neighbour(world, 1);
    sail.swap(islandPath(to === world ? neighbour(world, 1) : to));
  };

  function owl(): { say: string; label: string; go: () => void } {
    if (current === undefined) return { say: t("sea.island.empty"), label: t("sea.map.go"), go: sailOn };
    const usual = { say: t("sea.island.next", { game: current.activityLabel }), label: t("sea.island.play"), go: () => play(current) };
    if (tier !== questTier || !hunting) return usual;
    const { won, needed } = starCount(stops);
    if (won === needed) {
      const say = friend === undefined ? t("sea.map.allDone") : t("sea.friend.yours", { name: creatureName(friend.id) });
      return { say, label: t("sea.map.go"), go: sailOn };
    }
    const left = keepsakes(stops).find((k) => k.title === current.skillTitle)!.missing;
    return { say: t("sea.hunt.say", { left }), label: t("sea.hunt.next"), go: () => play(current) };
  }
  const says = owl();
  const before = neighbour(world, -1);
  const after = neighbour(world, 1);

  return (
    <div className="sea-island sea-w" style={worldVars(world)}>
      <div ref={scroller} className="sea-island-scroll">
        <div className="sea-land">
          <header className="sea-island-head">
            <div className="sea-island-name">
              <h1>{name(world)}</h1>
              {progress !== undefined && <p>{progress.topicLabel}</p>}
            </div>
            <Landmark world={world} className="sea-island-landmark" />
            <label className="sea-grade">
              <span className="sea-hidden">{t("sea.island.grade")}</span>
              <select value={tier} onChange={(e) => sail.swap(islandPath(world, tierFromSegment(e.target.value)))}>
                {ATLAS_TIERS.filter((g) => g === tier || stopsAt(atlas, world, g).length > 0).map((g) => (
                  <option key={g} value={g}>
                    {GRADE_NAME[g][lang]}
                  </option>
                ))}
              </select>
            </label>
          </header>
          <FriendPanel atlas={atlas} quest={quest} world={world} tier={tier} here={here} />
          {stops.length === 0 && <p className="sea-empty">{t("sea.island.empty")}</p>}
          {open.length < stops.length && <p className="sea-hidden">{t("sea.island.mist")}</p>}
          <div className="sea-path" style={{ paddingBlock: SHORE }}>
            {zones.length > 0 && (
              <Terrain
                regions={zones}
                height={zones.reduce((sum, zone) => sum + zone.height, SHORE * 2 + RIVER * (zones.length - 1))}
                seed={world.length}
                id={`isle-${world}`}
              />
            )}
            {zones.map((zone, index) => (
              <Fragment key={zone.title}>
                {index > 0 && <Bridge />}
                <div className={zone.open ? "sea-zone" : "sea-zone sea-zone--mist"} data-zone={zone.kind} style={{ height: zone.height }}>
                  <svg className="sea-zone-path" viewBox={`0 0 100 ${zone.height}`} preserveAspectRatio="none" aria-hidden="true">
                    <path d={pathThrough(zone)} fill="none" stroke="#fffaf0" strokeWidth={16} strokeLinecap="round" strokeDasharray={zone.open ? undefined : "2 26"} vectorEffect="non-scaling-stroke" />
                  </svg>
                  <div className="sea-zone-sign">
                    <p>{t(`sea.zone.${zone.kind}`)}</p>
                    {zone.open ? (
                      <h2>
                        <span>{zone.title}</span>
                      </h2>
                    ) : (
                      <div className="sea-mist-title" aria-hidden="true">
                        {t("sea.zone.secret")}
                      </div>
                    )}
                  </div>
                  {zone.spots.map(({ stop, x, top }, n) => (
                    <Fragment key={stop.key}>
                      <span className={`sea-scenery sea-scenery--${x > 50 || (x === 50 && n % 2 === 0) ? "left" : "right"}`} style={{ top: top + 6 + ((n * 37) % 30), width: 66 + ((n * 23) % 34) }}>
                        <Scenery kind={zone.kind} />
                      </span>
                      <span className={`sea-scenery sea-scenery--${x > 50 || (x === 50 && n % 2 === 0) ? "right" : "left"}`} style={{ top: top + 96, width: 38 }}>
                        <Scenery kind={zone.kind} />
                      </span>
                    </Fragment>
                  ))}
                  {zone.spots.map(({ stop, x, top, open: reachable, fresh }) => {
                    if (!reachable) {
                      return (
                        <div key={stop.key} className="sea-stop sea-stop--mist" style={{ top, left: `${x}%` }} aria-hidden="true">
                          <span className="sea-stop-disc">?</span>
                        </div>
                      );
                    }
                    const state = stop.key === current?.key ? "current" : stop.stars > 0 ? "done" : "new";
                    return (
                      <Link
                        key={stop.key}
                        to={sail.to(stop.path)}
                        state={sail.from(here)}
                        className={fresh ? "sea-stop sea-stop--fresh" : "sea-stop"}
                        data-stop={stop.key}
                        data-state={state}
                        data-stars={stop.stars}
                        style={{ top, left: `${x}%` }}
                        aria-label={t("sea.stop.label", {
                          game: stop.activityLabel,
                          state: `${t(`sea.stop.${state}`)}${stop.stars > 0 ? `, ${t("sea.stop.starsLabel", { stars: stop.stars })}` : ""}`,
                        })}
                      >
                        <span className="sea-stop-disc" aria-hidden="true">
                          {stop.icon}
                        </span>
                        {state === "current" && <Boat look={captain} className="sea-stop-boat" />}
                        {stop.stars > 0 && <StopStars stars={stop.stars} />}
                        <span className="sea-stop-name">{stop.activityLabel}</span>
                      </Link>
                    );
                  })}
                  {!zone.open &&
                    [28, 55, 82].map((share, n) => (
                      <span key={share} className="sea-cloud" style={{ top: `${share}%`, left: n % 2 === 0 ? "-2%" : "68%" }}>
                        <Cloud />
                      </span>
                    ))}
                  {index < zones.length - 1 ? (
                    <span className="sea-zone-gate">
                      <Gate open={zones[index + 1]!.open} />
                    </span>
                  ) : (
                    <span className="sea-zone-treasure">
                      <Treasure open={stops.every((s) => s.stars > 0)} />
                    </span>
                  )}
                </div>
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      <nav className="sea-neighbours" aria-label={atlas.sea.name[lang]}>
        <Link replace className="sea-w" style={worldVars(before)} to={sail.to(islandPath(before))} state={sail.state} aria-label={`${t("sea.island.previous")}: ${name(before)}`}>
          <span aria-hidden="true">←</span>
          <Landmark world={before} className="sea-neighbour-picture" />
          <span className="sea-neighbour-name">{name(before)}</span>
        </Link>
        <Link replace className="sea-w" style={worldVars(after)} to={sail.to(islandPath(after))} state={sail.state} aria-label={`${t("sea.island.nextIsland")}: ${name(after)}`}>
          <span className="sea-neighbour-name">{name(after)}</span>
          <Landmark world={after} className="sea-neighbour-picture" />
          <span aria-hidden="true">→</span>
        </Link>
      </nav>
      <OwlSays say={says.say} action={{ label: says.label, onClick: says.go }} />
    </div>
  );
}
