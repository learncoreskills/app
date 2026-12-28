import { useEffect, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { ATLAS_TIERS, GRADE_NAME, tierFromSegment } from "../../domain/atlas/atlasContinents.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { Captain } from "../../domain/sea/captain.js";
import { hornProgress, nextStep, pieceProgress, recommendedStop, stopsAt } from "../../domain/sea/questLogic.js";
import { groupOfHelper, groupOfKey, islanderOf, neighbour, seaWorld } from "../../domain/sea/seaWorlds.js";
import { prepareActivities } from "../../domain/session/exerciseRegistry.js";
import type { Quest } from "../../hooks/useQuest.js";
import { CREATURE_NAMES, ISLANDER_NAMES } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas, AtlasCountry } from "../../report/atlasModel.js";
import { Boat, CaptainPicture, ISLANDER_LOOKS } from "./drawings/Captain.js";
import { Creature } from "./drawings/Creature.js";
import { Landmark } from "./drawings/Landmark.js";
import { Shell, Star } from "./drawings/shapes.js";
import { OwlSays } from "./SeaFrame.js";
import { islandPath, reviewPath, useSail, worldVars, type Place } from "./seaNav.js";

const STOP_HEIGHT = 158;
const TITLE_HEIGHT = 62;
/** Where the path swings to, in percent of its width. */
const SWING = [50, 27, 50, 73];

type Row = { kind: "title"; title: string; top: number } | { kind: "stop"; stop: AtlasCountry; x: number; top: number };

/** Lays the stops out in teaching order, each skill under its own heading. */
function layOut(stops: readonly AtlasCountry[]): { rows: Row[]; height: number } {
  const groups: { title: string; stops: AtlasCountry[] }[] = [];
  for (const stop of stops) {
    let group = groups.find((g) => g.title === stop.skillTitle);
    if (group === undefined) groups.push((group = { title: stop.skillTitle, stops: [] }));
    group.stops.push(stop);
  }
  const rows: Row[] = [];
  let top = 0;
  let i = 0;
  for (const group of groups) {
    rows.push({ kind: "title", title: group.title, top });
    top += TITLE_HEIGHT;
    for (const stop of group.stops) {
      rows.push({ kind: "stop", stop, x: SWING[i % SWING.length]!, top });
      top += STOP_HEIGHT;
      i += 1;
    }
  }
  return { rows, height: top };
}

/** The sandy path through the middle of every stop. x is a percentage, y is in pixels. */
function pathThrough(rows: readonly Row[]): string {
  let d = "";
  let last: { x: number; y: number } | undefined;
  for (const row of rows) {
    if (row.kind !== "stop") continue;
    const y = row.top + 42;
    d += last === undefined ? `M${row.x} ${y}` : `C${last.x} ${(last.y + y) / 2} ${row.x} ${(last.y + y) / 2} ${row.x} ${y}`;
    last = { x: row.x, y };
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

/** One island: who lives there and what they need, then one path of games in teaching order. */
export function SeaIsland({ atlas, quest, captain, world, tier, questTier }: SeaIslandProps) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const scroller = useRef<HTMLDivElement>(null);
  const here: Place = `island:${world}`;
  const name = (id: string) => seaWorld(id)!.name[lang];

  const stops = stopsAt(atlas, world, tier);
  const current = recommendedStop(stops);
  const { rows, height } = layOut(stops);
  const progress = atlas.worlds.find((w) => w.id === world);
  const islander = islanderOf(world);
  const helperGroup = groupOfHelper(world);
  const keyGroup = groupOfKey(world);
  const piece = pieceProgress(atlas, world, questTier);
  const horn = helperGroup !== undefined || keyGroup !== undefined ? hornProgress(atlas, (keyGroup ?? helperGroup)!, questTier) : undefined;
  const friend = keyGroup !== undefined && quest.friends.includes(keyGroup.creature);

  useLayoutEffect(() => {
    const el = scroller.current;
    const stop = el?.querySelector<HTMLElement>("[data-state=current]");
    if (!el || !stop) return;
    const top = stop.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
    // The first stops are visible together with the islander: only scroll when the boat is further down.
    const inFirstView = top + STOP_HEIGHT * 0.8 <= el.clientHeight;
    el.scrollTop = inFirstView ? 0 : top - el.clientHeight / 2 + STOP_HEIGHT / 2;
  }, [world, tier]);

  // The island's games are on their way while the child chooses one; the game itself deals with a failure.
  useEffect(() => void prepareActivities(stopsAt(atlas, world, tier).map((s) => s.key)), [world, tier]);

  const play = (stop: AtlasCountry) => sail.deeper(stop.path, here);
  const sailOn = () => {
    const next = nextStep(atlas, quest, questTier);
    const to = next === null ? neighbour(world, 1) : next.kind === "review" ? next.group.keyWorld : next.world;
    sail.swap(islandPath(to === world ? neighbour(world, 1) : to));
  };

  function owl(): { say: string; label: string; go: () => void } {
    if (current === undefined) return { say: t("sea.island.empty"), label: t("sea.map.go"), go: sailOn };
    const usual = { say: t("sea.island.next", { game: current.activityLabel }), label: t("sea.island.play"), go: () => play(current) };
    if (tier !== questTier) return usual;
    if (keyGroup !== undefined && horn !== undefined) {
      if (friend) return { ...usual, say: t("sea.island.keyFriend", { name: CREATURE_NAMES[keyGroup.creature] }) };
      if (horn.ready) return { say: t("sea.island.hornReady"), label: t("sea.island.blow"), go: () => sail.deeper(reviewPath(world, questTier), here) };
      const missing = horn.missing!;
      return { say: t("sea.island.keyMissing", { missing: horn.needed - horn.won }), label: t("sea.island.search"), go: () => sail.swap(islandPath(missing)) };
    }
    if (islander !== undefined) {
      if (piece.won) return { say: t("sea.island.thanks", { name: ISLANDER_NAMES[islander] }), label: t("sea.map.go"), go: sailOn };
      return { say: t(`sea.islander.${islander}.ask`), label: t("sea.island.help"), go: () => play(current) };
    }
    return usual;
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
                {ATLAS_TIERS.map((g) => (
                  <option key={g} value={g}>
                    {GRADE_NAME[g][lang]}
                  </option>
                ))}
              </select>
            </label>
          </header>
          {islander !== undefined && piece.needed > 0 && (
            <section className="sea-islander" aria-label={ISLANDER_NAMES[islander]}>
              <CaptainPicture look={ISLANDER_LOOKS[islander]} className="sea-islander-picture" />
              <div className="sea-bubble">
                <p>
                  <strong>{ISLANDER_NAMES[islander]}</strong>
                </p>
                <p>{t(piece.won ? `sea.islander.${islander}.thanks` : `sea.islander.${islander}.ask`)}</p>
                <p className="sea-piece">
                  <Shell won={piece.won ? 3 : 0} />
                  {t("sea.island.helped", { done: piece.done, needed: piece.needed })}
                </p>
              </div>
            </section>
          )}
          {keyGroup !== undefined && horn !== undefined && horn.needed > 0 && (
            <section className="sea-islander">
              <Link
                to={sail.to(reviewPath(world, questTier))}
                state={sail.from(here)}
                className="sea-creature-stop"
                data-stop="review"
                aria-label={friend ? `${CREATURE_NAMES[keyGroup.creature]}, ${t("sea.review.title")}` : t("sea.island.whoIsThere")}
              >
                <Creature id={keyGroup.creature} look={quest.look} shadow={!friend} />
              </Link>
              <div className="sea-bubble">
                <p>
                  <strong>{friend ? CREATURE_NAMES[keyGroup.creature] : t("sea.island.whoIsThere")}</strong>
                </p>
                <p className="sea-piece">
                  <Shell won={horn.ready ? 3 : horn.won} />
                  {t("sea.island.pieces", { won: horn.won, needed: horn.needed })}
                </p>
              </div>
            </section>
          )}
          {stops.length === 0 && <p className="sea-empty">{t("sea.island.empty")}</p>}
          <div className="sea-path" style={{ height }}>
            <svg viewBox={`0 0 100 ${Math.max(1, height)}`} preserveAspectRatio="none" aria-hidden="true">
              <path d={pathThrough(rows)} fill="none" stroke="#fffaf0" strokeWidth={16} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            {rows.map((row) => {
              if (row.kind === "title") {
                return (
                  <h2 key={`t-${row.title}`} style={{ top: row.top }}>
                    <span>{row.title}</span>
                  </h2>
                );
              }
              const { stop } = row;
              const state = stop.key === current?.key ? "current" : stop.stars > 0 ? "done" : "new";
              return (
                <Link
                  key={stop.key}
                  to={sail.to(stop.path)}
                  state={sail.from(here)}
                  className="sea-stop"
                  data-stop={stop.key}
                  data-state={state}
                  style={{ top: row.top, left: `${row.x}%` }}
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
