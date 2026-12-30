/** The back of every friend's card: what a child sees before the friend is theirs. Drawn here, like the front. */
const TURNS = [0, 45, 90, 135, 180, 225, 270, 315];

export function CardBack() {
  return (
    <svg viewBox="0 0 240 336" className="card-back" aria-hidden="true" focusable="false">
      <rect width={240} height={336} rx={20} fill="#e9a91c" />
      <rect x={7} y={7} width={226} height={322} rx={15} fill="#0d3b66" />
      <rect x={14} y={14} width={212} height={308} rx={11} fill="#12588f" stroke="#ffd86b" strokeWidth={3} />
      {([[28, 28], [212, 28], [28, 308], [212, 308]] as const).map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={6} fill="#ffd86b" />
      ))}
      <g transform="translate(120 164)">
        <circle r={82} fill="#0d3b66" stroke="#ffd86b" strokeWidth={4} />
        <circle r={68} fill="none" stroke="#7fd0ee" strokeWidth={2} strokeDasharray="3 8" />
        {TURNS.map((turn) => (
          <path key={turn} d={turn % 90 === 0 ? "M0-76L11-14 0 0-11-14Z" : "M0-52L8-10 0 0-8-10Z"} fill={turn % 90 === 0 ? "#ffd86b" : "#7fd0ee"} transform={`rotate(${turn})`} />
        ))}
        <circle r={38} fill="#8fdcf5" stroke="#fff3c4" strokeWidth={4} />
        <path d="M-2-28V8H-24Z" fill="#fff" />
        <path d="M4-20V8H22Z" fill="#ff7a59" />
        <path d="M-27 12H27L19 24H-19Z" fill="#8a4b25" />
        <path d="M-30 28q8-6 15 0t15 0 15 0 15 0" fill="none" stroke="#12588f" strokeWidth={4} strokeLinecap="round" />
      </g>
      <g textAnchor="middle" fontFamily="'Baloo 2', Nunito, sans-serif" fontWeight={800}>
        <text x={120} y={56} fontSize={34} fill="#fff">
          Learn
        </text>
        <text x={120} y={296} fontSize={32} fill="#ffd86b">
          Core Skills
        </text>
      </g>
      <path d="M52 310q8.5-6 17 0t17 0 17 0 17 0 17 0 17 0 17 0 17 0" fill="none" stroke="#7fd0ee" strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  );
}
