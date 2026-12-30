/** Every island has this one shape and size. */
export const LAND = "M-78 4C-84-26-40-40-6-34 34-48 84-26 78 6 72 34 28 36-4 34-44 40-74 30-78 4Z";

const TOP = "translate(0 -4) scale(.86 .8)";

/**
 * The light every drawing shares: `sea-3d` rounds flat shapes and drops a soft shadow, the gradients shade the
 * islands. Mounted once in the frame. The svg has no size but is not hidden, or the references would stop working.
 */
export const DepthDefs = () => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
    <defs>
      <filter id="sea-3d" x="-30%" y="-30%" width="160%" height="170%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="soft" />
        <feSpecularLighting in="soft" surfaceScale="4" specularConstant="0.38" specularExponent="14" lightingColor="#fff" result="shine">
          <feDistantLight azimuth="235" elevation="48" />
        </feSpecularLighting>
        <feComposite in="shine" in2="SourceAlpha" operator="in" result="inside" />
        <feComposite in="SourceGraphic" in2="inside" operator="arithmetic" k2="1" k3="1" result="lit" />
        <feDropShadow in="lit" dx="0" dy="3" stdDeviation="2.5" floodColor="#043e66" floodOpacity="0.35" />
      </filter>
      <linearGradient id="sea-shade" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#043e66" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id="sea-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3fb4f2" />
        <stop offset="1" stopColor="#d4f6ff" />
      </linearGradient>
      <linearGradient id="sea-bay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1583cc" />
        <stop offset="1" stopColor="#4fd8e6" />
      </linearGradient>
      <linearGradient id="sea-beach" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff0c4" />
        <stop offset="1" stopColor="#f4c673" />
      </linearGradient>
      <radialGradient id="sea-shallows">
        <stop offset="0.55" stopColor="#aef6ee" stopOpacity="0.75" />
        <stop offset="1" stopColor="#aef6ee" stopOpacity="0" />
      </radialGradient>
    </defs>
  </svg>
);

/** An island seen a little from above: shallow water, foam, a shaded cliff, the beach and the island's own ground. */
export const IsleShape = () => (
  <>
    <ellipse cx={0} cy={14} rx={112} ry={54} fill="url(#sea-shallows)" />
    <path d={LAND} transform="translate(0 14) scale(1.1 1.08)" fill="#fff" opacity={0.55} />
    <path d={LAND} transform="translate(0 12)" fill="#c98f4e" />
    <path d={LAND} transform="translate(0 12)" fill="url(#sea-shade)" />
    <path className="sea-isle-rim" d={LAND} fill="var(--sand)" />
    <path d={LAND} fill="url(#sea-shade)" pointerEvents="none" />
    <path className="sea-isle-land" d={LAND} transform={TOP} fill="var(--w-land)" />
    <path d={LAND} transform={TOP} fill="url(#sea-shade)" pointerEvents="none" />
  </>
);
