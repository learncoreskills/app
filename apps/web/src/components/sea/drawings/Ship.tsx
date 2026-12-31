/** The one sailing ship of the game, waterline at about y 40. Big in the collection, small everywhere else. */

/** Mast, sails and flag: everything that stands behind the crew. */
export const ShipRig = () => (
  <>
    <path d="M-3 4V-156" stroke="#8a5227" strokeWidth={7} strokeLinecap="round" />
    <path d="M3-156C20-164 30-148 48-154L44-136C30-132 20-144 3-138Z" fill="#ff5d5d" />
    <path d="M8-132C68-118 96-80 100-50 70-62 36-66 8-60Z" fill="#fffaf0" />
    <path d="M8-108C50-100 74-84 88-66L93-59C66-72 34-84 8-84Z" fill="#ff7a59" />
    <path d="M-10-126C-52-108-86-76-98-48-66-60-36-62-10-58Z" fill="#fff3d6" />
    <path d="M-10-96C-40-88-64-74-80-60L-88-54C-60-64-34-72-10-72Z" fill="#ffc62e" />
    <path d="M-3-156L-150-12M3-156L152-18" stroke="#fff" strokeWidth={1.5} opacity={0.7} />
  </>
);

/** A round wooden hull with a rail, planks and portholes: everything that stands in front of the crew. */
export const ShipHull = () => (
  <>
    <path d="M-158-14C-140-6-130-2-112-2H112C136-2 150-12 164-26 160 14 132 44 96 46H-92C-130 44-152 20-158-14Z" fill="#b8692f" />
    <path d="M-149 10C-100 22 100 22 156 4 146 30 124 45 96 46H-92C-120 45-139 31-149 10Z" fill="#8f4a20" />
    <path d="M-154 4C-100 16 100 16 160-4M-144 24C-90 34 90 34 146 20" fill="none" stroke="#6d3514" strokeWidth={2} strokeLinecap="round" />
    <path d="M-158-14C-140-6-130-2-112-2H112C136-2 150-12 164-26" fill="none" stroke="#ffd86b" strokeWidth={7} strokeLinecap="round" />
    {[-88, -44, 0, 44, 88].map((x) => (
      <g key={x}>
        <circle cx={x} cy={16} r={9} fill="#ffd86b" />
        <circle cx={x} cy={16} r={5.5} fill="#8fdcf5" />
        <circle cx={x - 2} cy={14} r={1.8} fill="#fff" />
      </g>
    ))}
  </>
);
