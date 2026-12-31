import { CLOTHES, EYE_COLOURS, HAIR_COLOURS, SKINS, type Captain } from "../../../domain/sea/captain.js";
import { ShipHull, ShipRig } from "./Ship.js";
import { Drawing, Oval, PAPER } from "./shapes.js";

const HEIGHT = [0.84, 1, 1.14];
const SHADE = "#1b1035";

const Shine = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.4} />;

/** Hair behind the head and shoulders, drawn around the head's centre. */
function HairBack({ style, colour }: { style: number; colour: string }) {
  const shaded = (d: string) => (
    <>
      <path d={d} fill={colour} />
      <path d={d} fill={SHADE} opacity={0.22} />
    </>
  );
  switch (style) {
    case 1:
      return shaded("M-18-8C-24 10-22 26-27 34-16 36-11 30-9 22H9C11 30 16 36 27 34 22 26 24 10 18-8Z");
    case 3:
      return shaded("M-19-6C-21 6-19 12-15 15H15C19 12 21 6 19-6Z");
    case 6:
      return shaded("M8-18C30-30 36-6 28 10 26 18 30 24 34 26 20 30 14 18 18 4 20-6 16-12 8-12Z");
    case 7:
      return (
        <>
          {shaded("M-16-12C-32-14-32 6-28 18-27 24-30 29-33 30-20 34-16 22-17 10-18 0-16-4-12-6Z")}
          {shaded("M16-12C32-14 32 6 28 18 27 24 30 29 33 30 20 34 16 22 17 10 18 0 16-4 12-6Z")}
        </>
      );
    default:
      return shaded("M-18-8C-21 2-18 8-14 10H14C18 8 21 2 18-8Z");
  }
}

/** Fringe and top, one per choice: spikes, long, curls, buns, cap, ponytail, twin tails. */
function HairFront({ style, colour }: { style: number; colour: string }) {
  switch (style) {
    case 1:
      return (
        <>
          <path d="M-19 8C-23-30 23-30 19 8L15-2C14-8 12-10 10-12 8-6 2-4-4-4 0-8 1-11 1-13-4-7-10-5-14-4-15 0-16 4-19 8Z" fill={colour} />
          <Shine d="M-11-17Q0-23 10-17" />
        </>
      );
    case 2:
      return (
        <>
          {([[-16, -6, 7], [-13, -15, 8], [-4, -20, 9], [7, -19, 9], [15, -13, 8], [17, -4, 6], [-6, -12, 7], [5, -11, 7]] as const).map(([x, y, r]) => (
            <Oval key={`${x}${y}`} at={[x, y]} r={r} fill={colour} />
          ))}
          <Shine d="M-9-22Q-2-27 6-24" />
        </>
      );
    case 3:
      return (
        <>
          <Oval at={[-15, -18]} r={8.5} fill={colour} />
          <Oval at={[15, -18]} r={8.5} fill={colour} />
          <path d="M-18 0C-22-28 22-28 18 0 15-8 10-9 6-12 4-6-2-5-7-6-10-8-15-6-18 0Z" fill={colour} />
          <Shine d="M-18-22Q-15-25-11-22M11-22Q15-25 18-22" />
        </>
      );
    case 5:
      return (
        <>
          <path d="M-18-6L-22 6-14 0-13 6-9-6ZM18-6L22 6 14 0 13 6 9-6Z" fill={colour} />
          <path d="M-18-8C-20-30 20-30 18-8Z" fill={colour} />
          <path d="M-18-8C-20-30 20-30 18-8Z" fill="#fff" opacity={0.25} />
          <path d="M-18-9C-4-13 16-13 26-6 14-4 0-8-18-6Z" fill={PAPER} />
          <Oval at={[0, -18]} r={3} fill={PAPER} />
        </>
      );
    default:
      return (
        <>
          <path
            d={
              style === 0
                ? "M-18 2L-25-8-18-9-24-20-13-17-14-27-4-21 3-29 7-21 17-26 15-17 25-17 19-10 24-2 17 0 14-9 9-3 7-11 0-4-1-12-9-4-10-10-15-2Z"
                : "M-19 4C-23-30 23-30 19 4 16-6 14-9 9-12 7-6-1-4-8-5-5-7-4-9-4-11-10-9-16-4-19 4Z"
            }
            fill={colour}
          />
          {style === 6 && <Oval at={[11, -18]} r={4} fill="#ff5d73" />}
          {style === 7 && (
            <>
              <Oval at={[-17, -10]} r={3.6} fill="#ff5d73" />
              <Oval at={[17, -10]} r={3.6} fill="#ff5d73" />
            </>
          )}
          <Shine d="M-10-18Q0-23 9-18" />
        </>
      );
  }
}

/** A large anime eye: white, coloured iris, two lights and a heavy upper lid. */
function AnimeEye({ x, colour }: { x: number; colour: string }) {
  return (
    <g transform={`translate(${x} 2)`}>
      <ellipse rx={4.8} ry={5.6} fill="#fff" />
      <ellipse cy={0.6} rx={3.6} ry={4.8} fill={colour} />
      <ellipse cy={0.4} rx={1.9} ry={2.8} fill={SHADE} />
      <circle cx={-1.3} cy={-1.8} r={1.5} fill="#fff" />
      <circle cx={1.4} cy={2.8} r={0.8} fill="#fff" />
      <path d="M-5.4-3Q0-8 5.4-3" fill="none" stroke={SHADE} strokeWidth={1.9} strokeLinecap="round" />
    </g>
  );
}

const MOUTHS = [
  <path d="M-3.5 11Q0 14.5 3.5 11" fill="none" stroke={SHADE} strokeWidth={1.4} strokeLinecap="round" />,
  <>
    <path d="M-4.5 10H4.5Q3.5 16 0 16T-4.5 10Z" fill="#8c2f45" />
    <path d="M-2 14.6Q0 13 2 14.6 0 16.4-2 14.6Z" fill="#ff8d9a" />
  </>,
  <path d="M-3.5 12.5Q1 13.5 4.5 10" fill="none" stroke={SHADE} strokeWidth={1.4} strokeLinecap="round" />,
];

/** The captain inside another SVG, feet at 0,8: a stack of layers, so a few drawings give many looks. */
export function CaptainShape({ look }: { look: Captain }) {
  const k = HEIGHT[look.size] ?? 1;
  const hair = HAIR_COLOURS[look.hairColour] ?? HAIR_COLOURS[0];
  const skin = SKINS[look.skin] ?? SKINS[0];
  const clothes = CLOTHES[look.clothes] ?? CLOTHES[0];
  const eyes = EYE_COLOURS[look.eyes] ?? EYE_COLOURS[0];
  const head = `translate(0 -44) scale(1 ${1 / k})`;
  return (
    <g transform={`scale(1 ${k})`}>
      <g transform={head}>
        <HairBack style={look.hair} colour={hair} />
      </g>
      <path d="M-9-10H-1L-2 5H-9ZM9-10H1L2 5H9Z" fill="#2b3a63" />
      <path d="M-10 3H-2Q0 8-3 8H-11Q-13 6-10 3ZM10 3H2Q0 8 3 8H11Q13 6 10 3Z" fill={SHADE} />
      <path d="M-11 7.4H-3M3 7.4H11" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M-11-27Q-19-22-21-9L-16-7-11-18ZM11-27Q19-22 21-9L16-7 11-18Z" fill={clothes} />
      <circle cx={-19} cy={-6} r={3.2} fill={skin} />
      <circle cx={19} cy={-6} r={3.2} fill={skin} />
      <path d="M-11-27Q0-31 11-27L12-8Q0-5-12-8Z" fill={clothes} />
      <path d="M4-29Q9-29 11-27L12-8Q8-7 4-7Z" fill={SHADE} opacity={0.22} />
      <path d="M-7-29L0-18 7-29Z" fill="#fff" />
      <path d="M-2-25H2L1.4-22 3-17 0-14-3-17-1.4-22Z" fill="#ffc62e" />
      <path d="M-12-11Q0-8 12-11V-8Q0-5-12-8Z" fill={SHADE} opacity={0.55} />
      <g transform={head}>
        <Oval at={[-16.5, 3]} r={[3, 4]} fill={skin} />
        <Oval at={[16.5, 3]} r={[3, 4]} fill={skin} />
        <path d="M-17-4C-17-22 17-22 17-4 17 7 8 15 0 18-8 15-17 7-17-4Z" fill={skin} />
        <Oval at={[-11, 9]} r={[3.4, 2]} fill="#ff6f7d" opacity={0.38} />
        <Oval at={[11, 9]} r={[3.4, 2]} fill="#ff6f7d" opacity={0.38} />
        <AnimeEye x={-7.5} colour={eyes} />
        <AnimeEye x={7.5} colour={eyes} />
        <path d="M-11.5-7Q-8-9.5-4-7.5M11.5-7Q8-9.5 4-7.5" fill="none" stroke={SHADE} strokeWidth={1.3} strokeLinecap="round" opacity={0.75} />
        <path d="M0 7.5l1 1" stroke={SHADE} strokeWidth={1} strokeLinecap="round" opacity={0.5} />
        {MOUTHS[look.mouth] ?? MOUTHS[0]}
        <HairFront style={look.hair} colour={hair} />
        {look.glasses === 1 && (
          <g fill="none" stroke="#e0503f" strokeWidth={1.6}>
            <rect x={-13.6} y={-4.5} width={12} height={13} rx={5} />
            <rect x={1.6} y={-4.5} width={12} height={13} rx={5} />
            <path d="M-1.6 0h3.2" />
          </g>
        )}
      </g>
    </g>
  );
}

export const CaptainPicture = ({ look, className }: { look: Captain; className?: string }) => (
  <Drawing box="-46 -78 92 92" className={className}>
    <CaptainShape look={look} />
  </Drawing>
);

/** Head and shoulders, for the crew button. Everyone is drawn at the same size here. */
export const CaptainFace = ({ look }: { look: Captain }) => (
  <Drawing box="-24 -68 48 48">
    <CaptainShape look={{ ...look, size: 1 }} />
  </Drawing>
);

/** The captain on the sailing ship, waterline at 0,18. */
export function BoatShape({ look }: { look: Captain }) {
  return (
    <g className="sea-boat">
      <g transform="translate(0 2) scale(.2 .34)">
        <ShipRig />
      </g>
      <g transform="translate(0 -4) scale(.62)">
        <CaptainShape look={look} />
      </g>
      <g transform="translate(0 2) scale(.2 .34)">
        <ShipHull />
      </g>
    </g>
  );
}

export const Boat = ({ look, className }: { look: Captain; className?: string }) => (
  <Drawing box="-34 -52 68 72" className={className}>
    <BoatShape look={look} />
  </Drawing>
);

/** The islanders are drawn with the same layers as the captain. */
export const ISLANDER_LOOKS: Record<"ana" | "bilal" | "mina", Captain> = {
  ana: { size: 2, skin: 1, hair: 1, hairColour: 1, clothes: 2, glasses: 0, eyes: 0, mouth: 0 },
  bilal: { size: 1, skin: 3, hair: 5, hairColour: 0, clothes: 5, glasses: 1, eyes: 0, mouth: 0 },
  mina: { size: 0, skin: 4, hair: 3, hairColour: 0, clothes: 3, glasses: 0, eyes: 0, mouth: 0 },
};
