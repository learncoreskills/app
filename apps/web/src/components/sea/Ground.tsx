import { LandmarkShape } from "./drawings/Landmark.js";
import { Waves } from "./SeaMap.js";

/** Behind a game: the island's sea, its beach and ground, and its landmark. */
export function Ground({ world }: { world: string | undefined }) {
  return (
    <svg className="sea-ground" viewBox="0 0 400 650" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <Waves width={400} height={200} />
      <path d="M-200 130C-60 90 60 88 200 100S470 90 600 136V700H-200Z" fill="var(--sand)" />
      <path d="M-200 156C-60 112 60 112 200 124S470 116 600 160V700H-200Z" fill="var(--w-land)" />
      <path d="M-200 520C0 470 120 560 260 520S480 470 600 500V700H-200Z" fill="var(--w-hill)" />
      {world !== undefined && (
        // Beside the card on a wide screen, below it on a phone.
        <>
          {(["wide", "phone"] as const).map((where) => (
            <g key={where} className={`sea-ground-${where}`} transform={where === "wide" ? "translate(62 142) scale(1.1)" : "translate(318 604) scale(1.5)"}>
              <ellipse cx={6} cy={2} rx={40} ry={8} fill="var(--ink)" opacity={0.18} />
              <LandmarkShape world={world} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
