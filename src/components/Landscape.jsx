export function Landscape({ className = '' }) {
  return (
    <svg
      viewBox="0 0 800 560"
      className={className}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F2117" />
          <stop offset="55%" stopColor="#1B3A28" />
          <stop offset="100%" stopColor="#2E5C40" />
        </linearGradient>
        <linearGradient id="mountainFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3C7350" />
          <stop offset="100%" stopColor="#234A33" />
        </linearGradient>
        <linearGradient id="mountainNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#234A33" />
          <stop offset="100%" stopColor="#12261B" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#E2B968" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#E2B968" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="800" height="560" fill="url(#sky)" />
      <circle cx="640" cy="110" r="150" fill="url(#glow)" />
      <circle cx="640" cy="110" r="46" fill="#E2B968" />
      <circle cx="626" cy="96" r="10" fill="#D3A24A" opacity="0.6" />
      <circle cx="654" cy="124" r="7" fill="#D3A24A" opacity="0.5" />

      {[
        [90, 70, 1.4],
        [180, 120, 1],
        [260, 60, 1.2],
        [350, 150, 0.8],
        [470, 80, 1],
        [560, 170, 0.7],
        [740, 190, 0.9],
        [720, 60, 1.1],
        [40, 200, 0.8],
      ].map(([x, y, s], index) => (
        <circle key={index} cx={x} cy={y} r={2 * s} fill="#F6F3E8" opacity={0.5 + (index % 3) * 0.12} />
      ))}

      <path
        d="M0 330 L120 210 L210 300 L320 160 L430 300 L530 210 L640 320 L730 240 L800 310 L800 560 L0 560 Z"
        fill="url(#mountainFar)"
        opacity="0.9"
      />
      <path
        d="M0 400 L110 300 L200 370 L300 260 L410 380 L500 310 L610 400 L710 320 L800 390 L800 560 L0 560 Z"
        fill="url(#mountainNear)"
      />

      <g fill="#0F2117">
        <path d="M120 560 L150 440 L180 560 Z" />
        <path d="M165 560 L190 470 L215 560 Z" />
        <path d="M690 560 L720 450 L750 560 Z" />
        <path d="M735 560 L758 490 L781 560 Z" />
      </g>

      <g>
        <path d="M330 470 L440 470 L410 400 Z" fill="#D3A24A" opacity="0.25" />
        <path d="M350 474 L420 474 L405 410 Z" fill="#F6F3E8" opacity="0.12" />
        <path
          d="M300 480 L430 480 L365 380 Z"
          fill="#12261B"
          stroke="#E2B968"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M365 380 L400 480 L365 480 Z" fill="#1B3A28" />
        <path d="M365 404 L382 480 L348 480 Z" fill="#D3A24A" opacity="0.8" />
        <rect x="292" y="480" width="146" height="6" rx="3" fill="#0F2117" />
      </g>

      <path d="M0 520 Q200 470 400 505 T800 495 L800 560 L0 560 Z" fill="#12261B" />
      <g stroke="#2E5C40" strokeWidth="2" opacity="0.5">
        <path d="M0 545 Q200 505 400 535 T800 525" fill="none" />
      </g>
    </svg>
  )
}
