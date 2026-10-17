import type { ReactNode } from "react";

/** Decorative banner per Mathematics topic id (topics.ts), in the flat style of the Mathematics
 *  card's illustration. aria-hidden — the tile's own text carries the meaning. */
const TEXT_PROPS = {
  fill: "#fff",
  fontFamily: "Baloo 2, Nunito, system-ui, sans-serif",
  fontWeight: 800,
  textAnchor: "middle" as const,
};

function Tile({ x, y, color, children, size = 22 }: { x: number; y: number; color: string; children: ReactNode; size?: number }) {
  return (
    <g>
      <rect x={x} y={y} width="40" height="40" rx="10" fill={color} />
      <text x={x + 20} y={y + 28} fontSize={size} {...TEXT_PROPS}>
        {children}
      </text>
    </g>
  );
}

interface Art {
  bg: string;
  dark: string;
  light: string;
  glyphs: ReactNode;
}

const RULER_TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const ART: Record<string, Art> = {
  ns: {
    bg: "#7c4dff", dark: "#5e35d8", light: "#8e66ff",
    glyphs: (
      <>
        <Tile x={80} y={28} color="#ff5d6c">1</Tile>
        <Tile x={140} y={28} color="#3fa9f5">2</Tile>
        <Tile x={200} y={28} color="#3ecf6e">3</Tile>
      </>
    ),
  },
  pv: {
    bg: "#3fa9f5", dark: "#2b87cc", light: "#62bcf8",
    glyphs: (
      <>
        <Tile x={80} y={20} color="#ffc93c">4</Tile>
        <Tile x={140} y={20} color="#ff8a3d">0</Tile>
        <Tile x={200} y={20} color="#ff5d6c">7</Tile>
        <rect x="80" y="70" width="40" height="5" rx="2" fill="#fff" />
        <rect x="140" y="70" width="40" height="5" rx="2" fill="#fff" opacity="0.7" />
        <rect x="200" y="70" width="40" height="5" rx="2" fill="#fff" opacity="0.5" />
      </>
    ),
  },
  op: {
    bg: "#3ecf6e", dark: "#2ba857", light: "#5fe08a",
    glyphs: (
      <>
        <Tile x={70} y={28} color="#7c4dff">+</Tile>
        <Tile x={120} y={28} color="#ff8a3d">−</Tile>
        <Tile x={170} y={28} color="#3fa9f5">×</Tile>
        <Tile x={220} y={28} color="#ff5d6c">÷</Tile>
      </>
    ),
  },
  fl: {
    bg: "#ff6f9c", dark: "#d94f7b", light: "#ff8fb3",
    glyphs: (
      <>
        <circle cx="110" cy="48" r="30" fill="#fff" />
        <text x="110" y="60" fontSize="36" {...TEXT_PROPS} fill="#ff6f9c">?</text>
        <text x="215" y="60" fontSize="32" {...TEXT_PROPS}>7 + 8</text>
      </>
    ),
  },
  fr: {
    bg: "#00c2a8", dark: "#009c87", light: "#33d4bd",
    glyphs: (
      <>
        <circle cx="120" cy="48" r="30" fill="#fff" />
        <path d="M120 48V18a30 30 0 0 1 30 30z" fill="#ffc93c" />
        <rect x="180" y="26" width="70" height="44" rx="8" fill="#fff" />
        <rect x="180" y="26" width="35" height="44" rx="8" fill="#ff5d6c" />
      </>
    ),
  },
  rp: {
    bg: "#5e35d8", dark: "#4a27b3", light: "#7a55e8",
    glyphs: (
      <>
        <Tile x={85} y={28} color="#ffc93c">3</Tile>
        <circle cx="143" cy="62" r="6" fill="#fff" />
        <Tile x={158} y={28} color="#3ecf6e">1</Tile>
        <Tile x={208} y={28} color="#ff5d6c">%</Tile>
      </>
    ),
  },
  alg: {
    bg: "#ff5d6c", dark: "#d94453", light: "#ff7f8b",
    glyphs: (
      <>
        <circle cx="85" cy="48" r="16" fill="#ffc93c" />
        <rect x="115" y="32" width="32" height="32" rx="6" fill="#fff" />
        <circle cx="175" cy="48" r="16" fill="#ffc93c" />
        <rect x="205" y="32" width="32" height="32" rx="6" fill="#fff" />
        <text x="268" y="60" fontSize="34" {...TEXT_PROPS}>?</text>
      </>
    ),
  },
  mea: {
    bg: "#ffb02e", dark: "#d98f12", light: "#ffc459",
    glyphs: (
      <>
        <rect x="50" y="34" width="220" height="32" rx="6" fill="#fff" />
        {RULER_TICKS.map((i) => (
          <rect key={i} x={62 + i * 19.5} y="34" width="3" height={i % 5 === 0 ? 18 : 11} fill="#ff8a3d" />
        ))}
      </>
    ),
  },
  tim: {
    bg: "#5c6bc0", dark: "#44519b", light: "#7f8cd6",
    glyphs: (
      <>
        <circle cx="160" cy="48" r="34" fill="#fff" />
        <circle cx="160" cy="48" r="29" fill="none" stroke="#5c6bc0" strokeWidth="3" />
        <path className="art-hand" d="M160 48V28M160 48l14 8" stroke="#ff5d6c" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="160" cy="48" r="4" fill="#5e35d8" />
      </>
    ),
  },
  mon: {
    bg: "#2ba857", dark: "#1f8a45", light: "#4ac374",
    glyphs: (
      <>
        <circle cx="120" cy="48" r="28" fill="#ffc93c" />
        <circle cx="120" cy="48" r="21" fill="none" stroke="#fff" strokeWidth="3" />
        <text x="120" y="58" fontSize="28" {...TEXT_PROPS}>$</text>
        <circle cx="190" cy="56" r="22" fill="#ffd95c" />
        <circle cx="190" cy="56" r="16" fill="none" stroke="#fff" strokeWidth="3" />
        <circle cx="228" cy="62" r="16" fill="#ff8a3d" />
      </>
    ),
  },
  geo: {
    bg: "#e84393", dark: "#c0307a", light: "#f06aae",
    glyphs: (
      <>
        <circle cx="95" cy="52" r="24" fill="#ff8a3d" />
        <path d="M140 76l28-52 28 52z" fill="#3ecf6e" />
        <rect x="212" y="28" width="46" height="46" rx="6" fill="#ffc93c" />
      </>
    ),
  },
  dat: {
    bg: "#00a3c4", dark: "#007f99", light: "#33bad6",
    glyphs: (
      <>
        <rect x="95" y="50" width="30" height="26" rx="4" fill="#ffc93c" />
        <rect x="135" y="30" width="30" height="46" rx="4" fill="#ff5d6c" />
        <rect x="175" y="42" width="30" height="34" rx="4" fill="#3ecf6e" />
        <rect x="215" y="20" width="30" height="56" rx="4" fill="#fff" />
      </>
    ),
  },
  nt: {
    bg: "#8d6e63", dark: "#6d4f45", light: "#a98a7f",
    glyphs: (
      <>
        <Tile x={65} y={28} color="#ffc93c">2</Tile>
        <Tile x={115} y={28} color="#3ecf6e">3</Tile>
        <Tile x={165} y={28} color="#3fa9f5">5</Tile>
        <Tile x={215} y={28} color="#ff5d6c">7</Tile>
      </>
    ),
  },
  pos: {
    bg: "#43a047", dark: "#2e7d32", light: "#66bb6a",
    glyphs: (
      <>
        <path d="M110 20v56M80 48h120" stroke="#fff" strokeWidth="3" opacity="0.6" />
        <circle cx="140" cy="30" r="9" fill="#ffc93c" />
        <path d="M170 56h60m0 0l-12-10m12 10l-12 10" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    ),
  },
  prb: {
    bg: "#ab47bc", dark: "#8a2f9b", light: "#c26ad1",
    glyphs: (
      <>
        <rect x="95" y="24" width="48" height="48" rx="10" fill="#fff" />
        <circle cx="108" cy="37" r="5" fill="#ab47bc" />
        <circle cx="119" cy="48" r="5" fill="#ab47bc" />
        <circle cx="130" cy="59" r="5" fill="#ab47bc" />
        <circle cx="205" cy="48" r="28" fill="#ffc93c" />
        <circle cx="205" cy="48" r="20" fill="none" stroke="#fff" strokeWidth="3" />
      </>
    ),
  },
  psr: {
    bg: "#26a69a", dark: "#1a8077", light: "#4dbdb2",
    glyphs: (
      <>
        <circle cx="120" cy="40" r="22" fill="#ffc93c" />
        <rect x="110" y="60" width="20" height="14" rx="4" fill="#fff" />
        <path d="M180 70l16-16 14 14 34-34" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    ),
  },
};

const FALLBACK = ART["numbers"] as Art;

export function TopicIllustration({ topicId }: { topicId: string }) {
  const art = ART[topicId] ?? FALLBACK;
  return (
    <svg
      className="topic-tile-illustration"
      viewBox="0 0 320 96"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="320" height="96" fill={art.bg} />
      <circle className="art-drift" cx="295" cy="10" r="52" fill={art.dark} />
      <circle className="art-drift art-drift-alt" cx="15" cy="92" r="42" fill={art.light} />
      <g className="art-glyphs">{art.glyphs}</g>
    </svg>
  );
}
