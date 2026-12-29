import { CLOTHES, HAIR_COLOURS, SKINS, type Captain } from "../../../domain/sea/captain.js";
import { Drawing, Eye, INK, Line, Oval, PAPER, Shape, Smile } from "./shapes.js";

const HEIGHT = [0.84, 1, 1.14];

/** Hair in front of the head, one drawing per choice: short, long, curly, buns, scarf, cap. */
function Hair({ style, colour }: { style: number; colour: string }) {
  switch (style) {
    case 1:
      return <Shape d="M-20 4C-22-27 22-27 20 4 14-2 12-8 2-12-6-8-14-4-20 4Z" fill={colour} />;
    case 2:
      return (
        <>
          {[-15, -8, 1, 10, 16].map((x, i) => (
            <Oval key={x} at={[x, -11 - (2 - Math.abs(i - 2)) * 3]} r={8} fill={colour} />
          ))}
        </>
      );
    case 3:
      return (
        <>
          <Oval at={[-15, -17]} r={8} fill={colour} />
          <Oval at={[15, -17]} r={8} fill={colour} />
          <Shape d="M-18-3C-18-24 18-24 18-3 8-12-8-12-18-3Z" fill={colour} />
        </>
      );
    case 4:
      return <Shape d="M-20 4C-22-27 22-27 20 4 12-12-12-12-20 4Z" fill={colour} />;
    case 5:
      return (
        <>
          <Shape d="M-18-6C-18-27 18-27 18-6Z" fill={colour} />
          <Shape d="M-18-7H25C24-2 10-3-18-3Z" fill={PAPER} />
        </>
      );
    default:
      return <Shape d="M-19-1C-20-26 20-26 19-1 12-4 8-10 4-12-4-6-12-5-19-1Z" fill={colour} />;
  }
}

/** The captain inside another SVG, feet at 0,8: a stack of layers, so a few drawings give many looks. */
export function CaptainShape({ look }: { look: Captain }) {
  const k = HEIGHT[look.size] ?? 1;
  const hair = HAIR_COLOURS[look.hairColour] ?? HAIR_COLOURS[0];
  const skin = SKINS[look.skin] ?? SKINS[0];
  return (
    <g transform={`scale(1 ${k})`}>
      {look.hair === 1 && <Shape d="M-20-46C-22-20-18-18-12-18H12C18-18 22-20 20-46Z" fill={hair} />}
      {look.hair === 4 && <Shape d="M-20-46C-22-26-16-22-10-22H10C16-22 22-26 20-46Z" fill={hair} />}
      <Line d="M-8-4V8M8-4V8" width={8} />
      <Shape d="M-17 0V-14C-17-32 17-32 17-14V0Z" fill={CLOTHES[look.clothes] ?? CLOTHES[0]} />
      <Shape d="M6-27C14-25 17-20 17-14V0H6Z" fill={INK} opacity={0.2} />
      <Line d="M-16-14L-23-3M16-14L23-3" colour={skin} width={7} />
      <g transform={`translate(0 -44) scale(1 ${1 / k})`}>
        <Oval at={[0, 0]} r={[18, 17]} fill={skin} />
        <Hair style={look.hair} colour={hair} />
        <Eye x={-6} y={1} size={3} />
        <Eye x={6} y={1} size={3} />
        <Smile x={0} y={7} w={4} />
        {look.glasses === 1 && (
          <g fill="none" stroke={INK} strokeWidth={2}>
            <circle cx={-7} cy={1} r={6} />
            <circle cx={7} cy={1} r={6} />
            <path d="M-1 1h2" />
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

/** The captain's boat, waterline at 0,18. */
export function BoatShape({ look }: { look: Captain }) {
  return (
    <g className="sea-boat">
      <g transform="translate(0 4) scale(.62)">
        <CaptainShape look={look} />
      </g>
      <Shape d="M-24 2H24L16 18H-16Z" fill={PAPER} stroke={INK} strokeWidth={1.5} />
      <Shape d="M4 2H24L16 18H0Z" fill="#e3d3ae" />
    </g>
  );
}

export const Boat = ({ look, className }: { look: Captain; className?: string }) => (
  <Drawing box="-28 -42 56 64" className={className}>
    <BoatShape look={look} />
  </Drawing>
);

/** The islanders are drawn with the same layers as the captain. */
export const ISLANDER_LOOKS: Record<"ana" | "bilal" | "mina", Captain> = {
  ana: { size: 2, skin: 1, hair: 1, hairColour: 1, clothes: 2, glasses: 0 },
  bilal: { size: 1, skin: 3, hair: 5, hairColour: 0, clothes: 5, glasses: 1 },
  mina: { size: 0, skin: 4, hair: 3, hairColour: 0, clothes: 3, glasses: 0 },
};
