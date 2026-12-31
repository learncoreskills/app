import type { ReactNode } from "react";

import { creature, creatureName, homeOf, shelves, type CreatureId } from "../../domain/sea/creatures.js";
import type { Look } from "../../domain/sea/growth.js";
import type { CREATURE_NAMES } from "../../i18n/seaNames.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CreatureShape } from "./drawings/Creature.js";
import { LandmarkShape } from "./drawings/Landmark.js";
import { worldVars } from "./seaNav.js";

const STAR = "M0-30L8.8-9.8 30.9-8.3 14 6 19.1 27.5 0 16-19.1 27.5-14 6-30.9-8.3-8.8-9.8Z";

const ELEMENT_SIGNS: Record<string, string> = {
  tizon: "🔥", plouf: "💧", mossu: "🍃", zwip: "⚡", krista: "💎", miettou: "🍞", loupiot: "🍲", trilli: "🎵",
  metro: "📏", tictac: "⏰", piecette: "🪙", kubo: "📄", bousso: "🧭", barbu: "🖋️", dede: "🎲", nouk: "🧩",
};
const POWER_SIGNS = { burn: "✂️", rinse: "🔄", sprout: "💡", boost: "⏱️" } as const;

/** The same friend always gets the same sky, and no two friends quite the same one. */
const seedOf = (id: string): number => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);

/** One moment of the day or of the voyage for each growth step. */
const SKIES: Record<Look, { sky: string; horizon: string; sea: string; wave: string; cloud: string }> = {
  1: { sky: "#ffb7a8", horizon: "#ffe0b5", sea: "#4aa8c4", wave: "#ffe9d0", cloud: "#fff1ea" },
  2: { sky: "#59c3f2", horizon: "#a9e3fa", sea: "#1596c9", wave: "#bfeeff", cloud: "#fff" },
  3: { sky: "#3fd0d8", horizon: "#c4f5e6", sea: "#0fa3a3", wave: "#d8fff4", cloud: "#fff" },
  4: { sky: "#f2704f", horizon: "#ffc466", sea: "#7a4e8e", wave: "#ffd59a", cloud: "#ffd9c2" },
  5: { sky: "#14224f", horizon: "#34508f", sea: "#123c66", wave: "#7fb4e8", cloud: "#5d74ad" },
  6: { sky: "#e99b1f", horizon: "#ffe58a", sea: "#1d7f8c", wave: "#fff0a8", cloud: "#fff4cf" },
  7: { sky: "#241452", horizon: "#6a3fa8", sea: "#1b2f6b", wave: "#b9a4ff", cloud: "#8d6fd0" },
};
const STARS = [[24, 22], [66, 74], [108, 16], [178, 58], [206, 18], [262, 30], [296, 90], [132, 96], [34, 118], [284, 138]] as const;

/** What the sky of this step holds, behind the clouds. */
function SkySights({ look }: { look: Look }) {
  if (look === 1) return <circle cx={160} cy={176} r={46} fill="#fff3b0" />;
  if (look === 2) return <circle cx={278} cy={38} r={22} fill="#ffe14d" />;
  if (look === 3)
    return (
      <g fill="none" strokeLinecap="round">
        <path d="M70 74q10-10 20 0 10-10 20 0M196 106q8-8 16 0 8-8 16 0" stroke="#12506e" strokeWidth={3} />
        <circle cx={40} cy={36} r={18} fill="#ffe14d" />
      </g>
    );
  if (look === 4) return <circle cx={160} cy={150} r={52} fill="#ffe07a" />;
  const rainbow = look === 6 && (
    <g fill="none" strokeWidth={9} opacity={0.85}>
      {["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#9775fa"].map((colour, i) => (
        <path key={colour} d={`M${20 + i * 9} 178A${140 - i * 9} ${140 - i * 9} 0 0 1 ${300 - i * 9} 178`} stroke={colour} />
      ))}
    </g>
  );
  if (look === 6) return <>{rainbow}</>;
  return (
    <>
      {look === 7 && (
        <g fill="none" strokeLinecap="round" opacity={0.6}>
          <path d="M-10 66C60 20 120 110 190 56S290 40 334 74" stroke="#5cf2c2" strokeWidth={18} />
          <path d="M-10 100C70 60 130 138 200 92S280 80 334 108" stroke="#ff8fd8" strokeWidth={12} />
        </g>
      )}
      {STARS.map(([x, y], i) => (
        <path key={x} d="M0-7L2-2 7 0 2 2 0 7-2 2-7 0-2-2Z" transform={`translate(${x} ${y}) scale(${i % 3 === 0 ? 1.2 : 0.7})`} fill="#fff6c2" />
      ))}
      <path d="M264 24a24 24 0 1 0 24 34 20 20 0 0 1-24-34Z" fill="#fff3b0" />
    </>
  );
}

/** The island where the friend lives, seen from the rock it stands on. */
function Scene({ id, home, look }: { id: CreatureId; home: string; look: Look }) {
  const seed = seedOf(id);
  const at = (step: number, range: number) => (Math.floor(seed / step) % range) - range / 2;
  const { sky, horizon, sea, wave, cloud } = SKIES[look];
  return (
    <svg viewBox="0 0 320 300" aria-hidden="true" focusable="false">
      <rect width={320} height={300} fill={sky} />
      <rect y={90} width={320} height={90} fill={horizon} />
      <SkySights look={look} />
      {([[52, 44, 1], [236, 68, 0.75], [150, 28, 0.55]] as const).map(([x, y, k], i) => (
        <g key={x} transform={`translate(${x + at(3 + i * 4, 44)} ${y + at(7 + i, 20)}) scale(${k})`} fill={cloud}>
          <ellipse rx={34} ry={13} />
          <ellipse cx={-12} cy={-9} rx={16} ry={13} />
          <ellipse cx={10} cy={-11} rx={19} ry={16} />
        </g>
      ))}
      <rect y={176} width={320} height={124} fill={sea} />
      {([[30, 196], [116, 210], [250, 204], [196, 228], [60, 238], [284, 244]] as const).map(([x, y]) => (
        <path key={x} d={`M${x - 14} ${y}q7-6 14 0t14 0`} fill="none" stroke={wave} strokeWidth={3} strokeLinecap="round" />
      ))}
      <g transform={`translate(${seed % 2 === 0 ? 256 : 64} 182)`}>
        <ellipse rx={56} ry={15} fill="#e8d095" />
        <ellipse cy={-5} rx={44} ry={12} fill="#6cbc52" />
        <g transform="translate(0 -8)">
          <LandmarkShape world={home} />
        </g>
      </g>
      {([[-1, 8], [1, 312]] as const).map(([side, x]) => (
        <g key={x} transform={`translate(${x} 300) scale(${-side} 1)`}>
          {([[-20, "#2f8f4e"], [12, "#45aa55"], [44, "#2f8f4e"], [74, "#6cbc52"]] as const).map(([turn, fill]) => (
            <path key={turn} d="M0 0C10-30 30-58 62-66 52-36 30-10 0 0Z" fill={fill} transform={`rotate(${turn - 20 + at(11, 14)})`} />
          ))}
        </g>
      ))}
      <path d="M52 300C58 262 92 244 160 244S262 262 268 300Z" fill="#b99a6b" />
      <ellipse cx={160} cy={256} rx={82} ry={17} fill="#f0d9a0" />
      <path d="M80 254C92 268 128 270 140 262 96 262 96 250 108 244 92 244 82 248 80 254Z" fill="#6cbc52" />
      <g transform="translate(160 256) scale(2.9)">
        <g className="friend-card-hero">
          <CreatureShape id={id} look={look} />
        </g>
      </g>
    </svg>
  );
}

/** The same card, small, as it sits in the collection: its picture and name, then what the collection says about it. */
export function MiniFriendCard({ id, look, children }: { id: CreatureId; look: Look; children?: ReactNode }) {
  const home = creature(id).home;
  return (
    <span className="friend-mini sea-w" style={worldVars(home)} data-step={look}>
      <span className="friend-mini-face">
        <strong>{creatureName(id)}</strong>
        <span className="sea-portrait">
          <Scene id={id} home={home} look={look} />
        </span>
        {children}
      </span>
    </span>
  );
}

/** A friend's collectible card: everything on it is drawn here, so it needs no picture file and follows the language.
 *  Each growth step has its own colour, and the last three shine. */
export function FriendCard({ id, look }: { id: CreatureId; look: Look }) {
  const { t, lang } = useTranslation();
  const one = creature(id);
  const name = creatureName(id);
  const island = homeOf(one)?.name[lang] ?? "";
  const shelf = shelves().find((s) => s.creatures.some((c) => c.id === id))?.creatures ?? [];
  const own = one.own !== undefined;
  const key = id as keyof typeof CREATURE_NAMES;
  const sign = ELEMENT_SIGNS[id] ?? "✨";
  return (
    <article className="friend-card sea-w" style={worldVars(one.home)} data-step={look}>
      <div className="friend-card-face">
        <header>
          <span className="friend-card-step" role="img" aria-label={t("sea.card.step", { step: look })}>
            <b aria-hidden="true">{look}</b>
          </span>
          <h1>{name}</h1>
          <span className="friend-card-orb" aria-hidden="true">
            {sign}
          </span>
        </header>
        <div className="sea-portrait">
          <Scene id={id} home={one.home} look={look} />
        </div>
        <p className="friend-card-strip">
          {!own && <span>{t(`sea.element.${key}`)}</span>}
          <span>{island}</span>
        </p>
        <div className="friend-card-power">
          <span aria-hidden="true">{POWER_SIGNS[one.power]}</span>
          <p>
            <b>{t(`sea.power.short.${one.power}`)}</b>
            {t(`sea.power.${one.power}`)}
          </p>
        </div>
        {!own && <p className="friend-card-line">{t(`sea.card.line.${key}`)}</p>}
        <footer aria-hidden="true">
          <span className="friend-card-rarity">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <svg key={n} viewBox="-34 -34 68 68" data-won={n <= look ? "" : undefined}>
                <path d={STAR} />
              </svg>
            ))}
          </span>
          {shelf.length > 0 && <span>{`${shelf.findIndex((c) => c.id === id) + 1} / ${shelf.length}`}</span>}
        </footer>
      </div>
    </article>
  );
}
