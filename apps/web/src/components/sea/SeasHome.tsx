import { useState } from "react";
import { Link } from "react-router-dom";

import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { Captain } from "../../domain/sea/captain.js";
import { lookOf } from "../../domain/sea/creatures.js";
import { subjectLabelFor } from "../../domain/curriculum/subjectSyllabus.js";
import { seasInTheMist } from "../../domain/sea/seas.js";
import type { OpenSea } from "../../domain/sea/seaWorlds.js";
import type { SeaProgress } from "../../hooks/useAtlas.js";
import type { Quest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { progressPercent } from "../../report/atlasModel.js";
import { LanguageFlagControl } from "../nav/LanguageFlagControl.js";
import { useLanguagePreference } from "../nav/useLanguagePreference.js";
import { BoatShape, CaptainShape } from "./drawings/Captain.js";
import { CreatureShape } from "./drawings/Creature.js";
import { LandmarkShape } from "./drawings/Landmark.js";
import { IsleShape } from "./drawings/Isle.js";
import { seaScene } from "./drawings/SeaScene.js";
import { Drawing, Oval } from "./drawings/shapes.js";
import { OwlSays } from "./SeaFrame.js";
import { Waves } from "./SeaMap.js";
import { COLLECTION_PATH, useSail, worldVars } from "./seaNav.js";

/** Where four islands lie in the picture of a sea, and which ones, as a share of the suggested order. */
const SHOWN_ISLES = [
  { share: 0, at: [70, 74], size: 0.62 },
  { share: 5 / 16, at: [196, 142], size: 0.7 },
  { share: 11 / 16, at: [330, 66], size: 0.62 },
  { share: 9 / 16, at: [418, 146], size: 0.66 },
] as const;

function shownIsles({ worlds }: OpenSea) {
  const isles = SHOWN_ISLES.map((isle) => ({ ...isle, world: worlds[Math.floor(isle.share * worlds.length)]!.id }));
  return isles.filter((isle, i) => isles.findIndex((other) => other.world === isle.world) === i);
}

/** A sea from far away: its subject's own scene, or a few of its islands, and the child's own boat on its way there. */
const SeaPicture = ({ sea, captain }: { sea: OpenSea; captain: Captain }) => (
  <svg viewBox="0 0 480 196" className="sea-door-picture" aria-hidden="true" focusable="false">
    <Waves width={480} height={190} />
    {seaScene(sea.id) ?? (
      <>
        <path d="M70 74C110 150 150 150 196 142S290 60 330 66 400 90 418 146" fill="none" stroke="#fffaf0" strokeWidth={4} strokeDasharray="1 12" strokeLinecap="round" />
        {shownIsles(sea).map(({ world, at: [x, y], size }) => (
          <g key={world} className="sea-w" style={worldVars(world)} transform={`translate(${x} ${y}) scale(${size})`}>
            <IsleShape />
            <g className="sea-3d" transform="translate(0 8)">
              <LandmarkShape world={world} />
            </g>
          </g>
        ))}
      </>
    )}
    <g transform={seaScene(sea.id) === undefined ? "translate(262 112) scale(1.15)" : "translate(392 146) scale(1.3)"}>
      <BoatShape look={captain} />
    </g>
  </svg>
);

/**
 * A subject nobody can sail to yet: its picture drawn first, then a low band of mist over its lower part, so the
 * top of the icon still shows through the haze.
 */
const MistPicture = ({ icon }: { icon: string }) => (
  <Drawing box="0 0 120 76" className="sea-mist-picture">
    <text x={60} y={44} textAnchor="middle" fontSize={40}>
      {icon}
    </text>
    <g fill="#e6f3fb" opacity={0.82}>
      <Oval at={[60, 56]} r={[46, 14]} fill="#e6f3fb" />
      <Oval at={[34, 50]} r={[18, 12]} fill="#e6f3fb" />
      <Oval at={[84, 48]} r={[20, 15]} fill="#e6f3fb" />
    </g>
  </Drawing>
);

/** A beach under a blue sky, where the collection waits. */
const Beach = () => (
  <>
    <rect x={-120} y={-90} width={240} height={120} fill="url(#sea-sky)" />
    <Oval at={[-34, -52]} r={[20, 8]} fill="#fff" />
    <Oval at={[-18, -56]} r={[16, 10]} fill="#fff" />
    <rect x={-120} y={-14} width={240} height={14} fill="url(#sea-bay)" />
    <path d="M-120 -2Q0 -14 120 -2V40H-120Z" fill="url(#sea-beach)" />
    <path d="M44 0Q52 -26 42 -48" fill="none" stroke="#a96f3a" strokeWidth={5} strokeLinecap="round" />
    <path d="M42 -48q-20 -8 -30 8q16 -6 30 -8q-8 -20 -26 -16q18 2 26 16q10 -18 28 -10q-18 0 -28 10q22 -2 26 16q-12 -14 -26 -16Z" fill="#3fae5a" />
  </>
);

const FRIENDS_SHOWN = 3;

const Gauge = ({ percent, label }: { percent: number; label: string }) => (
  <span className="sea-gauge" role="img" aria-label={label}>
    <span className="sea-gauge-track">
      <span style={{ width: `${percent}%` }} />
    </span>
    <b>{percent} %</b>
  </span>
);

/**
 * The child's main page (spec 096): every subject is a sea. The open ones are doors, the others are in the mist and
 * only make the owl speak, and the collection is one tap away.
 */
export function SeasHome({ quest, captain, seas, name, tier }: { quest: Quest; captain: Captain; seas: readonly SeaProgress[]; name: string | null; tier: SkillsFrameworkTier }) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const { setLanguage } = useLanguagePreference();
  const [says, setSays] = useState<string | null>(null);
  const first = seas[0]!.sea;
  const friends = quest.friends.slice(0, FRIENDS_SHOWN);

  return (
    <div className="sea-home">
      {name !== null && <p className="sea-hello">{t("sea.home.hello", { name })}</p>}
      <Link className="sea-door sea-door--collection" to={sail.to(COLLECTION_PATH)} state={sail.from("home")}>
        <svg viewBox="-60 -70 120 84" preserveAspectRatio="xMidYMid slice" className="sea-door-picture" aria-hidden="true" focusable="false">
          <Beach />
          <g transform="translate(-26 4) scale(.78)">
            <CaptainShape look={captain} />
          </g>
          {friends.map((id, i) => (
            <g key={id} transform={`translate(${24 - (i % 2) * 14} ${i === 0 ? 6 : 6 - i * 18}) scale(${i === 0 ? 0.8 : 0.55})`}>
              <CreatureShape id={id} look={lookOf(quest, id)} />
            </g>
          ))}
        </svg>
        <span className="sea-door-text">
          <strong>{t("sea.collection.title")}</strong>
          <span>{t("sea.collection.friends", { count: quest.friends.length })}</span>
        </span>
      </Link>
      <div className="sea-me">
        <Link to={`/${lang}/#switch-kid`}>{t("sea.crew.changePlayer")}</Link>
        <LanguageFlagControl setLanguage={setLanguage} />
      </div>
      <h1>{t("sea.home.title")}</h1>
      <div className="sea-doors">
        {seas.map(({ sea, atlas }) => {
          const percent = atlas === null ? 0 : progressPercent(atlas.worlds, atlas, tier);
          return (
            <Link key={sea.id} className="sea-door" to={sail.to(sea.path)} state={sail.from("home")} data-sea={sea.id}>
              <SeaPicture sea={sea} captain={captain} />
              <span className="sea-door-text">
                <strong>{sea.name[lang]}</strong>
                {sea.preview && (
                  <span className="sea-preview">
                    <b>{t("sea.preview.badge")}</b> {t("sea.preview.note")}
                  </span>
                )}
                <span>{t("sea.home.islands", { count: sea.worlds.length })}</span>
                <Gauge percent={percent} label={t("sea.home.progress", { percent })} />
              </span>
            </Link>
          );
        })}
      </div>
      <h2>{t("sea.home.mist")}</h2>
      <ul className="sea-mists">
        {seasInTheMist(seas.map((s) => s.sea)).map(({ id, icon }) => {
          const subject = subjectLabelFor(id, lang);
          return (
            <li key={id}>
              <button type="button" className="sea-mist" aria-label={t("sea.home.mistLabel", { subject })} onClick={() => setSays(t("sea.home.mistSays", { subject }))}>
                <MistPicture icon={icon} />
                <span>{subject}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="sea-links">
        <Link to={`/${lang}/parent`}>{t("sea.grownUps")}</Link>
      </p>
      <OwlSays say={says ?? t("sea.home.say", { sea: first.name[lang] })} action={{ label: t("sea.map.go"), onClick: () => sail.deeper(first.path, "home") }} />
    </div>
  );
}
